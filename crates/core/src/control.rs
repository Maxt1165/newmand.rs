use serde::{Deserialize, Serialize};

use crate::{
    AddressMux, Alu, AluOperation, Bus, Clock, ErrorNucleo, Flags, Memory, MemoryControl,
    Register12, RegisterControl, Registers, Signal, Stack,
};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
pub enum InterruptMode {
    #[default]
    Classic,
    Stack,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EstadoSimulacion {
    pub dr: u16,
    pub ar: u16,
    pub ac: u16,
    pub ir: u16,
    pub pc: u16,
    pub tr: u16,
    pub sp: u16,
    pub inpr: u8,
    pub outr: u8,
    pub i: bool,
    pub e: bool,
    pub ien: bool,
    pub fgi: bool,
    pub fgo: bool,
    pub r: bool,
    pub h: bool,
    pub sc: u8,
    pub bus_sel: u8,
    pub bus_val: u16,
    pub s_sp: bool,
    pub mem_read: bool,
    pub mem_write: bool,
    pub ciclos_totales: u64,
    pub memoria: Vec<u16>,
    pub stack_limit: u16,
    pub interrupt_mode: InterruptMode,
}

pub fn decode_opcode(ir: u16) -> u8 {
    ((ir >> 12) & 0x07) as u8
}

#[derive(Debug, Clone)]
pub struct Cpu {
    pub clock: Clock,
    pub memory: Memory,
    pub registers: Registers,
    pub flags: Flags,
    pub stack: Stack,
    pub sc: u8,
    pub bus_sel: u8,
    pub bus_val: u16,
    pub s_sp: bool,
    pub mem_read: bool,
    pub mem_write: bool,
    pub interrupt_mode: InterruptMode,
}

impl Default for Cpu {
    fn default() -> Self {
        Self::new(0x0F00, InterruptMode::Classic).expect("el límite predeterminado es válido")
    }
}

impl Cpu {
    pub fn new(stack_limit: u16, interrupt_mode: InterruptMode) -> Result<Self, ErrorNucleo> {
        let mut flags = Flags::default();
        flags.h = Signal(true);
        flags.fgo = Signal(true);
        Ok(Self {
            clock: Clock::default(),
            memory: Memory::new(),
            registers: Registers::default(),
            flags,
            stack: Stack::new(stack_limit)?,
            sc: 0,
            bus_sel: 0,
            bus_val: 0,
            s_sp: false,
            mem_read: false,
            mem_write: false,
            interrupt_mode,
        })
    }

    pub fn set_input(&mut self, byte: u8) -> Result<(), ErrorNucleo> {
        if !self.flags.fgi.0 {
            self.registers.inpr.apply(
                byte,
                RegisterControl {
                    l: true,
                    ..Default::default()
                },
            )?;
            self.flags.fgi = Signal(true);
        }
        Ok(())
    }

    pub fn ack_output(&mut self) -> u8 {
        self.flags.fgo = Signal(true);
        self.registers.outr.get()
    }

    pub fn reset(&mut self) {
        self.clock = Clock::default();
        self.registers = Registers::default();
        self.flags = Flags::default();
        self.flags.h = Signal(true);
        self.flags.fgo = Signal(true);
        self.stack.reset();
        self.sc = 0;
        self.bus_sel = 0;
        self.bus_val = 0;
        self.s_sp = false;
        self.mem_read = false;
        self.mem_write = false;
    }

    pub fn load_words(&mut self, start_addr: u16, words: &[u16]) -> Result<(), ErrorNucleo> {
        for (offset, &word) in words.iter().enumerate() {
            let addr = start_addr
                .checked_add(offset as u16)
                .ok_or(ErrorNucleo::DireccionInvalida { dir: u16::MAX })?;
            self.memory.write(addr, word)?;
        }
        Ok(())
    }

    pub fn snapshot(&self) -> EstadoSimulacion {
        EstadoSimulacion {
            dr: self.registers.dr.get(),
            ar: self.registers.ar.get(),
            ac: self.registers.ac.get(),
            ir: self.registers.ir.get(),
            pc: self.registers.pc.get(),
            tr: self.registers.tr.get(),
            sp: self.stack.sp(),
            inpr: self.registers.inpr.get(),
            outr: self.registers.outr.get(),
            i: self.flags.i.0,
            e: self.flags.e.0,
            ien: self.flags.ien.0,
            fgi: self.flags.fgi.0,
            fgo: self.flags.fgo.0,
            r: self.flags.r.0,
            h: self.flags.h.0,
            sc: self.sc,
            bus_sel: self.bus_sel,
            bus_val: self.bus_val,
            s_sp: self.s_sp,
            mem_read: self.mem_read,
            mem_write: self.mem_write,
            ciclos_totales: self.clock.pulses,
            memoria: self.memory.words().to_vec(),
            stack_limit: self.stack.stack_limit(),
            interrupt_mode: self.interrupt_mode,
        }
    }

    pub fn step_clock(&mut self) -> Result<EstadoSimulacion, ErrorNucleo> {
        if !self.flags.h.0 {
            return Err(ErrorNucleo::CpuDetenida);
        }

        if let Err(err) = self.step_inner() {
            self.flags.h = Signal(false);
            return Err(err);
        }
        Ok(self.snapshot())
    }

    pub fn step_instruction(&mut self) -> Result<EstadoSimulacion, ErrorNucleo> {
        let mut last = self.step_clock()?;
        for _ in 0..16 {
            if self.sc == 0 || !self.flags.h.0 {
                break;
            }
            last = self.step_clock()?;
        }
        Ok(last)
    }

    fn step_inner(&mut self) -> Result<(), ErrorNucleo> {
        let current_sc = self.sc;
        let in_interrupt = self.flags.r.0;
        let ien_before = self.flags.ien.0;
        let fgi_before = self.flags.fgi.0;
        let fgo_before = self.flags.fgo.0;

        self.bus_sel = 0;
        self.bus_val = 0;
        self.s_sp = false;
        self.mem_read = false;
        self.mem_write = false;
        self.clock.pulse();

        if in_interrupt {
            self.step_interrupt(current_sc)?;
        } else {
            self.step_cycle(current_sc)?;
            if current_sc >= 3 && ien_before && (fgi_before || fgo_before) {
                self.flags.r = Signal(true);
            }
        }
        Ok(())
    }

    fn read_bus(&mut self, selector: u8) -> Result<u16, ErrorNucleo> {
        self.bus_sel = selector;
        self.mem_read = selector == 0b111;
        let val = Bus::read(selector, &self.registers, &self.memory)?;
        self.bus_val = val;
        Ok(val)
    }

    fn write_mem_from_bus(&mut self, selector: u8) -> Result<(), ErrorNucleo> {
        let val = self.read_bus(selector)?;
        self.mem_write = true;
        self.memory.access(
            self.registers.ar.get(),
            val,
            MemoryControl {
                m_r: Signal(false),
                m_w: Signal(true),
            },
        )?;
        Ok(())
    }

    fn load_ar_from_sp(&mut self) -> Result<(), ErrorNucleo> {
        let mut sp_reg = Register12::default();
        sp_reg.apply(
            self.stack.sp(),
            RegisterControl {
                l: true,
                ..Default::default()
            },
        )?;
        self.s_sp = true;
        AddressMux::load_ar(&mut self.registers.ar, 0, &sp_reg, Signal(true))
    }

    fn step_interrupt(&mut self, sc: u8) -> Result<(), ErrorNucleo> {
        match (self.interrupt_mode, sc) {
            (InterruptMode::Classic, 0) => {
                self.registers.ar.apply(
                    0,
                    RegisterControl {
                        c: true,
                        ..Default::default()
                    },
                )?;
                let pc = self.read_bus(0b010)?;
                self.registers.tr.apply(
                    pc,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 1;
            }
            (InterruptMode::Classic, 1) => {
                self.write_mem_from_bus(0b110)?;
                self.registers.pc.apply(
                    0,
                    RegisterControl {
                        c: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 2;
            }
            (InterruptMode::Classic, 2) => {
                self.registers.pc.apply(
                    0,
                    RegisterControl {
                        i: true,
                        ..Default::default()
                    },
                )?;
                self.flags.ien = Signal(false);
                self.flags.r = Signal(false);
                self.sc = 0;
            }
            (InterruptMode::Stack, 0) => {
                self.stack.dec_sp()?;
                self.sc = 1;
            }
            (InterruptMode::Stack, 1) => {
                self.load_ar_from_sp()?;
                self.sc = 2;
            }
            (InterruptMode::Stack, 2) => {
                self.write_mem_from_bus(0b010)?;
                self.sc = 3;
            }
            (InterruptMode::Stack, 3) => {
                self.registers.pc.apply(
                    1,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.flags.ien = Signal(false);
                self.flags.r = Signal(false);
                self.sc = 0;
            }
            _ => self.sc = 0,
        }
        Ok(())
    }

    fn step_cycle(&mut self, sc: u8) -> Result<(), ErrorNucleo> {
        match sc {
            0 => {
                let pc = self.read_bus(0b010)?;
                self.registers.ar.apply(
                    pc,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 1;
            }
            1 => {
                let word = self.read_bus(0b111)?;
                self.registers.ir.apply(
                    word,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.registers.pc.apply(
                    0,
                    RegisterControl {
                        i: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 2;
            }
            2 => {
                let ir = self.read_bus(0b101)?;
                self.registers.ar.apply(
                    ir,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.flags.i = Signal((ir & 0x8000) != 0);
                self.sc = 3;
            }
            3 => self.execute_t3()?,
            _ => self.execute_t4_plus(sc)?,
        }
        Ok(())
    }

    fn execute_t3(&mut self) -> Result<(), ErrorNucleo> {
        let ir = self.registers.ir.get();
        let d = decode_opcode(ir);

        if d < 7 {
            if self.flags.i.0 {
                let eff = self.read_bus(0b111)?;
                self.registers.ar.apply(
                    eff,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
            }
            self.sc = 4;
            return Ok(());
        }

        if !self.flags.i.0 {
            self.execute_irr(ir)?;
            self.sc = 0;
            return Ok(());
        }

        match ir {
            0xF800 | 0xF400 | 0xF200 | 0xF100 | 0xF080 | 0xF040 => {
                self.execute_ies(ir)?;
                self.sc = 0;
            }
            0xF008 => {
                self.stack.dec_sp()?;
                self.sc = 4;
            }
            0xF004 | 0xF002 => {
                self.stack.check_underflow()?;
                self.load_ar_from_sp()?;
                self.sc = 4;
            }
            0xF001 => {
                self.stack.check_overflow()?;
                let pc = self.read_bus(0b010)?;
                self.registers.ar.apply(
                    pc,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 4;
            }
            _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
        }
        Ok(())
    }

    fn execute_irr(&mut self, ir: u16) -> Result<(), ErrorNucleo> {
        let load = RegisterControl {
            l: true,
            ..Default::default()
        };
        let inc = RegisterControl {
            i: true,
            ..Default::default()
        };
        match ir {
            0x7800 => self.registers.ac.apply(
                0,
                RegisterControl {
                    c: true,
                    ..Default::default()
                },
            )?,
            0x7400 => self.flags.e = Signal(false),
            0x7200 => {
                let res = Alu::execute(
                    AluOperation::Complement,
                    self.registers.ac.get(),
                    0,
                    0,
                    self.flags.e,
                );
                self.registers.ac.apply(res.ac, load)?;
            }
            0x7100 => self.flags.e = Signal(!self.flags.e.0),
            0x7080 => {
                let res = Alu::execute(
                    AluOperation::ShiftRight,
                    self.registers.ac.get(),
                    0,
                    0,
                    self.flags.e,
                );
                self.registers.ac.apply(res.ac, load)?;
                self.flags.e = res.e;
            }
            0x7040 => {
                let res = Alu::execute(
                    AluOperation::ShiftLeft,
                    self.registers.ac.get(),
                    0,
                    0,
                    self.flags.e,
                );
                self.registers.ac.apply(res.ac, load)?;
                self.flags.e = res.e;
            }
            0x7020 => self.registers.ac.apply(0, inc)?,
            0x7010 => {
                if (self.registers.ac.get() & 0x8000) == 0 {
                    self.registers.pc.apply(0, inc)?;
                }
            }
            0x7008 => {
                if (self.registers.ac.get() & 0x8000) != 0 {
                    self.registers.pc.apply(0, inc)?;
                }
            }
            0x7004 => {
                if self.registers.ac.get() == 0 {
                    self.registers.pc.apply(0, inc)?;
                }
            }
            0x7002 => {
                if !self.flags.e.0 {
                    self.registers.pc.apply(0, inc)?;
                }
            }
            0x7001 => self.flags.h = Signal(false),
            _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
        }
        Ok(())
    }

    fn execute_ies(&mut self, ir: u16) -> Result<(), ErrorNucleo> {
        let inc = RegisterControl {
            i: true,
            ..Default::default()
        };
        match ir {
            0xF800 => {
                let res = Alu::execute(
                    AluOperation::Input,
                    self.registers.ac.get(),
                    0,
                    self.registers.inpr.get(),
                    self.flags.e,
                );
                self.registers.ac.apply(
                    res.ac,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.flags.fgi = Signal(false);
            }
            0xF400 => {
                let low = (self.registers.ac.get() & 0x00FF) as u8;
                self.registers.outr.apply(
                    low,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.flags.fgo = Signal(false);
            }
            0xF200 => {
                if self.flags.fgi.0 {
                    self.registers.pc.apply(0, inc)?;
                }
            }
            0xF100 => {
                if self.flags.fgo.0 {
                    self.registers.pc.apply(0, inc)?;
                }
            }
            0xF080 => self.flags.ien = Signal(true),
            0xF040 => self.flags.ien = Signal(false),
            _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
        }
        Ok(())
    }

    fn execute_t4_plus(&mut self, sc: u8) -> Result<(), ErrorNucleo> {
        let ir = self.registers.ir.get();
        let d = decode_opcode(ir);
        let load = RegisterControl {
            l: true,
            ..Default::default()
        };
        let inc = RegisterControl {
            i: true,
            ..Default::default()
        };

        if d == 7 && self.flags.i.0 {
            match (ir, sc) {
                (0xF008, 4) => {
                    self.load_ar_from_sp()?;
                    self.sc = 5;
                }
                (0xF008, 5) => {
                    self.write_mem_from_bus(0b100)?;
                    self.sc = 0;
                }
                (0xF004, 4) => {
                    let word = self.read_bus(0b111)?;
                    self.registers.dr.apply(word, load)?;
                    self.sc = 5;
                }
                (0xF004, 5) => {
                    let res = Alu::execute(
                        AluOperation::Lda,
                        self.registers.ac.get(),
                        self.registers.dr.get(),
                        0,
                        self.flags.e,
                    );
                    self.registers.ac.apply(res.ac, load)?;
                    self.stack.inc_sp()?;
                    self.sc = 0;
                }
                (0xF002, 4) => {
                    let ret_addr = self.read_bus(0b111)?;
                    self.registers.pc.apply(ret_addr, load)?;
                    self.stack.inc_sp()?;
                    self.sc = 0;
                }
                (0xF001, 4) => {
                    let target = self.read_bus(0b111)?;
                    self.registers.tr.apply(target, load)?;
                    self.registers.pc.apply(0, inc)?;
                    self.stack.dec_sp()?;
                    self.sc = 5;
                }
                (0xF001, 5) => {
                    self.load_ar_from_sp()?;
                    self.sc = 6;
                }
                (0xF001, 6) => {
                    self.write_mem_from_bus(0b010)?;
                    self.sc = 7;
                }
                (0xF001, 7) => {
                    let target = self.read_bus(0b110)?;
                    self.registers.pc.apply(target, load)?;
                    self.sc = 0;
                }
                _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
            }
            return Ok(());
        }

        match (d, sc) {
            (0 | 1 | 2 | 6, 4) => {
                let word = self.read_bus(0b111)?;
                self.registers.dr.apply(word, load)?;
                self.sc = 5;
            }
            (0, 5) => {
                let res = Alu::execute(
                    AluOperation::And,
                    self.registers.ac.get(),
                    self.registers.dr.get(),
                    0,
                    self.flags.e,
                );
                self.registers.ac.apply(res.ac, load)?;
                self.sc = 0;
            }
            (1, 5) => {
                let res = Alu::execute(
                    AluOperation::Add,
                    self.registers.ac.get(),
                    self.registers.dr.get(),
                    0,
                    self.flags.e,
                );
                self.registers.ac.apply(res.ac, load)?;
                self.flags.e = res.e;
                self.sc = 0;
            }
            (2, 5) => {
                let res = Alu::execute(
                    AluOperation::Lda,
                    self.registers.ac.get(),
                    self.registers.dr.get(),
                    0,
                    self.flags.e,
                );
                self.registers.ac.apply(res.ac, load)?;
                self.sc = 0;
            }
            (3, 4) => {
                self.write_mem_from_bus(0b100)?;
                self.sc = 0;
            }
            (4, 4) => {
                let ar = self.read_bus(0b001)?;
                self.registers.pc.apply(ar, load)?;
                self.sc = 0;
            }
            (5, 4) => {
                self.write_mem_from_bus(0b010)?;
                self.registers.ar.apply(0, inc)?;
                self.sc = 5;
            }
            (5, 5) => {
                let ar = self.read_bus(0b001)?;
                self.registers.pc.apply(ar, load)?;
                self.sc = 0;
            }
            (6, 5) => {
                self.registers.dr.apply(0, inc)?;
                self.sc = 6;
            }
            (6, 6) => {
                self.write_mem_from_bus(0b011)?;
                if self.registers.dr.get() == 0 {
                    self.registers.pc.apply(0, inc)?;
                }
                self.sc = 0;
            }
            _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
        }
        Ok(())
    }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 02:12:36 -05:00
