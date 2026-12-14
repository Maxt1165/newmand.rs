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

pub fn decodificar_opcode(ir: u16) -> u8 {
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
        Self::new(0x0F00, InterruptMode::Classic).expect("el lÃ­mite predeterminado es vÃ¡lido")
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

    pub fn cargar_entrada(&mut self, byte: u8) -> Result<(), ErrorNucleo> {
        if !self.flags.fgi.0 {
            self.registers.inpr.aplicar(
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

    pub fn confirmar_salida(&mut self) -> u8 {
        self.flags.fgo = Signal(true);
        self.registers.outr.valor()
    }

    pub fn reiniciar(&mut self) {
        self.clock = Clock::default();
        self.registers = Registers::default();
        self.flags = Flags::default();
        self.flags.h = Signal(true);
        self.flags.fgo = Signal(true);
        self.stack.reiniciar();
        self.sc = 0;
        self.bus_sel = 0;
        self.bus_val = 0;
        self.s_sp = false;
        self.mem_read = false;
        self.mem_write = false;
    }

    pub fn cargar_palabras(&mut self, start_addr: u16, words: &[u16]) -> Result<(), ErrorNucleo> {
        for (offset, &word) in words.iter().enumerate() {
            let addr = start_addr
                .checked_add(offset as u16)
                .ok_or(ErrorNucleo::DireccionInvalida { dir: u16::MAX })?;
            self.memory.escribir(addr, word)?;
        }
        Ok(())
    }

    pub fn estado_actual(&self) -> EstadoSimulacion {
        EstadoSimulacion {
            dr: self.registers.dr.valor(),
            ar: self.registers.ar.valor(),
            ac: self.registers.ac.valor(),
            ir: self.registers.ir.valor(),
            pc: self.registers.pc.valor(),
            tr: self.registers.tr.valor(),
            sp: self.stack.sp(),
            inpr: self.registers.inpr.valor(),
            outr: self.registers.outr.valor(),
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
            memoria: self.memory.palabras().to_vec(),
            stack_limit: self.stack.limite_pila(),
            interrupt_mode: self.interrupt_mode,
        }
    }

    pub fn paso_reloj(&mut self) -> Result<EstadoSimulacion, ErrorNucleo> {
        if !self.flags.h.0 {
            return Err(ErrorNucleo::CpuDetenida);
        }

        if let Err(err) = self.ejecutar_pulso() {
            self.flags.h = Signal(false);
            return Err(err);
        }
        Ok(self.estado_actual())
    }

    pub fn paso_instruccion(&mut self) -> Result<EstadoSimulacion, ErrorNucleo> {
        let mut last = self.paso_reloj()?;
        for _ in 0..16 {
            if self.sc == 0 || !self.flags.h.0 {
                break;
            }
            last = self.paso_reloj()?;
        }
        Ok(last)
    }

    fn ejecutar_pulso(&mut self) -> Result<(), ErrorNucleo> {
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
        self.clock.pulso();

        if in_interrupt {
            self.paso_interrupcion(current_sc)?;
        } else {
            self.paso_ciclo(current_sc)?;
            if current_sc >= 3 && ien_before && (fgi_before || fgo_before) {
                self.flags.r = Signal(true);
            }
        }
        Ok(())
    }

    fn leer_bus(&mut self, selector: u8) -> Result<u16, ErrorNucleo> {
        self.bus_sel = selector;
        self.mem_read = selector == 0b111;
        let val = Bus::leer(selector, &self.registers, &self.memory)?;
        self.bus_val = val;
        Ok(val)
    }

    fn escribir_mem_desde_bus(&mut self, selector: u8) -> Result<(), ErrorNucleo> {
        let val = self.leer_bus(selector)?;
        self.mem_write = true;
        self.memory.acceder(
            self.registers.ar.valor(),
            val,
            MemoryControl {
                m_r: Signal(false),
                m_w: Signal(true),
            },
        )?;
        Ok(())
    }

    fn cargar_ar_desde_sp(&mut self) -> Result<(), ErrorNucleo> {
        let mut sp_reg = Register12::default();
        sp_reg.aplicar(
            self.stack.sp(),
            RegisterControl {
                l: true,
                ..Default::default()
            },
        )?;
        self.s_sp = true;
        AddressMux::cargar_ar(&mut self.registers.ar, 0, &sp_reg, Signal(true))
    }

    fn paso_interrupcion(&mut self, sc: u8) -> Result<(), ErrorNucleo> {
        match (self.interrupt_mode, sc) {
            (InterruptMode::Classic, 0) => {
                self.registers.ar.aplicar(
                    0,
                    RegisterControl {
                        c: true,
                        ..Default::default()
                    },
                )?;
                let pc = self.leer_bus(0b010)?;
                self.registers.tr.aplicar(
                    pc,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 1;
            }
            (InterruptMode::Classic, 1) => {
                self.escribir_mem_desde_bus(0b110)?;
                self.registers.pc.aplicar(
                    0,
                    RegisterControl {
                        c: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 2;
            }
            (InterruptMode::Classic, 2) => {
                self.registers.pc.aplicar(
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
                self.stack.decrementar_sp()?;
                self.sc = 1;
            }
            (InterruptMode::Stack, 1) => {
                self.cargar_ar_desde_sp()?;
                self.sc = 2;
            }
            (InterruptMode::Stack, 2) => {
                self.escribir_mem_desde_bus(0b010)?;
                self.sc = 3;
            }
            (InterruptMode::Stack, 3) => {
                self.registers.pc.aplicar(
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

    fn paso_ciclo(&mut self, sc: u8) -> Result<(), ErrorNucleo> {
        match sc {
            0 => {
                let pc = self.leer_bus(0b010)?;
                self.registers.ar.aplicar(
                    pc,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 1;
            }
            1 => {
                let word = self.leer_bus(0b111)?;
                self.registers.ir.aplicar(
                    word,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.registers.pc.aplicar(
                    0,
                    RegisterControl {
                        i: true,
                        ..Default::default()
                    },
                )?;
                self.sc = 2;
            }
            2 => {
                let ir = self.leer_bus(0b101)?;
                self.registers.ar.aplicar(
                    ir,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.flags.i = Signal((ir & 0x8000) != 0);
                self.sc = 3;
            }
            3 => self.ejecutar_t3()?,
            _ => self.ejecutar_t4_mas(sc)?,
        }
        Ok(())
    }

    fn ejecutar_t3(&mut self) -> Result<(), ErrorNucleo> {
        let ir = self.registers.ir.valor();
        let d = decodificar_opcode(ir);

        if d < 7 {
            if self.flags.i.0 {
                let eff = self.leer_bus(0b111)?;
                self.registers.ar.aplicar(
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
            self.ejecutar_irr(ir)?;
            self.sc = 0;
            return Ok(());
        }

        match ir {
            0xF800 | 0xF400 | 0xF200 | 0xF100 | 0xF080 | 0xF040 => {
                self.ejecutar_ies(ir)?;
                self.sc = 0;
            }
            0xF008 => {
                self.stack.decrementar_sp()?;
                self.sc = 4;
            }
            0xF004 | 0xF002 => {
                self.stack.verificar_vacia()?;
                self.cargar_ar_desde_sp()?;
                self.sc = 4;
            }
            0xF001 => {
                self.stack.verificar_desborde()?;
                let pc = self.leer_bus(0b010)?;
                self.registers.ar.aplicar(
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

    fn ejecutar_irr(&mut self, ir: u16) -> Result<(), ErrorNucleo> {
        let load = RegisterControl {
            l: true,
            ..Default::default()
        };
        let inc = RegisterControl {
            i: true,
            ..Default::default()
        };
        match ir {
            0x7800 => self.registers.ac.aplicar(
                0,
                RegisterControl {
                    c: true,
                    ..Default::default()
                },
            )?,
            0x7400 => self.flags.e = Signal(false),
            0x7200 => {
                let res = Alu::ejecutar(
                    AluOperation::Complement,
                    self.registers.ac.valor(),
                    0,
                    0,
                    self.flags.e,
                );
                self.registers.ac.aplicar(res.ac, load)?;
            }
            0x7100 => self.flags.e = Signal(!self.flags.e.0),
            0x7080 => {
                let res = Alu::ejecutar(
                    AluOperation::ShiftRight,
                    self.registers.ac.valor(),
                    0,
                    0,
                    self.flags.e,
                );
                self.registers.ac.aplicar(res.ac, load)?;
                self.flags.e = res.e;
            }
            0x7040 => {
                let res = Alu::ejecutar(
                    AluOperation::ShiftLeft,
                    self.registers.ac.valor(),
                    0,
                    0,
                    self.flags.e,
                );
                self.registers.ac.aplicar(res.ac, load)?;
                self.flags.e = res.e;
            }
            0x7020 => self.registers.ac.aplicar(0, inc)?,
            0x7010 => {
                if (self.registers.ac.valor() & 0x8000) == 0 {
                    self.registers.pc.aplicar(0, inc)?;
                }
            }
            0x7008 => {
                if (self.registers.ac.valor() & 0x8000) != 0 {
                    self.registers.pc.aplicar(0, inc)?;
                }
            }
            0x7004 => {
                if self.registers.ac.valor() == 0 {
                    self.registers.pc.aplicar(0, inc)?;
                }
            }
            0x7002 => {
                if !self.flags.e.0 {
                    self.registers.pc.aplicar(0, inc)?;
                }
            }
            0x7001 => self.flags.h = Signal(false),
            _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
        }
        Ok(())
    }

    fn ejecutar_ies(&mut self, ir: u16) -> Result<(), ErrorNucleo> {
        let inc = RegisterControl {
            i: true,
            ..Default::default()
        };
        match ir {
            0xF800 => {
                let res = Alu::ejecutar(
                    AluOperation::Input,
                    self.registers.ac.valor(),
                    0,
                    self.registers.inpr.valor(),
                    self.flags.e,
                );
                self.registers.ac.aplicar(
                    res.ac,
                    RegisterControl {
                        l: true,
                        ..Default::default()
                    },
                )?;
                self.flags.fgi = Signal(false);
            }
            0xF400 => {
                let low = (self.registers.ac.valor() & 0x00FF) as u8;
                self.registers.outr.aplicar(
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
                    self.registers.pc.aplicar(0, inc)?;
                }
            }
            0xF100 => {
                if self.flags.fgo.0 {
                    self.registers.pc.aplicar(0, inc)?;
                }
            }
            0xF080 => self.flags.ien = Signal(true),
            0xF040 => self.flags.ien = Signal(false),
            _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
        }
        Ok(())
    }

    fn ejecutar_t4_mas(&mut self, sc: u8) -> Result<(), ErrorNucleo> {
        let ir = self.registers.ir.valor();
        let d = decodificar_opcode(ir);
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
                    self.cargar_ar_desde_sp()?;
                    self.sc = 5;
                }
                (0xF008, 5) => {
                    self.escribir_mem_desde_bus(0b100)?;
                    self.sc = 0;
                }
                (0xF004, 4) => {
                    let word = self.leer_bus(0b111)?;
                    self.registers.dr.aplicar(word, load)?;
                    self.sc = 5;
                }
                (0xF004, 5) => {
                    let res = Alu::ejecutar(
                        AluOperation::Lda,
                        self.registers.ac.valor(),
                        self.registers.dr.valor(),
                        0,
                        self.flags.e,
                    );
                    self.registers.ac.aplicar(res.ac, load)?;
                    self.stack.incrementar_sp()?;
                    self.sc = 0;
                }
                (0xF002, 4) => {
                    let ret_addr = self.leer_bus(0b111)?;
                    self.registers.pc.aplicar(ret_addr, load)?;
                    self.stack.incrementar_sp()?;
                    self.sc = 0;
                }
                (0xF001, 4) => {
                    let target = self.leer_bus(0b111)?;
                    self.registers.tr.aplicar(target, load)?;
                    self.registers.pc.aplicar(0, inc)?;
                    self.stack.decrementar_sp()?;
                    self.sc = 5;
                }
                (0xF001, 5) => {
                    self.cargar_ar_desde_sp()?;
                    self.sc = 6;
                }
                (0xF001, 6) => {
                    self.escribir_mem_desde_bus(0b010)?;
                    self.sc = 7;
                }
                (0xF001, 7) => {
                    let target = self.leer_bus(0b110)?;
                    self.registers.pc.aplicar(target, load)?;
                    self.sc = 0;
                }
                _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
            }
            return Ok(());
        }

        match (d, sc) {
            (0 | 1 | 2 | 6, 4) => {
                let word = self.leer_bus(0b111)?;
                self.registers.dr.aplicar(word, load)?;
                self.sc = 5;
            }
            (0, 5) => {
                let res = Alu::ejecutar(
                    AluOperation::And,
                    self.registers.ac.valor(),
                    self.registers.dr.valor(),
                    0,
                    self.flags.e,
                );
                self.registers.ac.aplicar(res.ac, load)?;
                self.sc = 0;
            }
            (1, 5) => {
                let res = Alu::ejecutar(
                    AluOperation::Add,
                    self.registers.ac.valor(),
                    self.registers.dr.valor(),
                    0,
                    self.flags.e,
                );
                self.registers.ac.aplicar(res.ac, load)?;
                self.flags.e = res.e;
                self.sc = 0;
            }
            (2, 5) => {
                let res = Alu::ejecutar(
                    AluOperation::Lda,
                    self.registers.ac.valor(),
                    self.registers.dr.valor(),
                    0,
                    self.flags.e,
                );
                self.registers.ac.aplicar(res.ac, load)?;
                self.sc = 0;
            }
            (3, 4) => {
                self.escribir_mem_desde_bus(0b100)?;
                self.sc = 0;
            }
            (4, 4) => {
                let ar = self.leer_bus(0b001)?;
                self.registers.pc.aplicar(ar, load)?;
                self.sc = 0;
            }
            (5, 4) => {
                self.escribir_mem_desde_bus(0b010)?;
                self.registers.ar.aplicar(0, inc)?;
                self.sc = 5;
            }
            (5, 5) => {
                let ar = self.leer_bus(0b001)?;
                self.registers.pc.aplicar(ar, load)?;
                self.sc = 0;
            }
            (6, 5) => {
                self.registers.dr.aplicar(0, inc)?;
                self.sc = 6;
            }
            (6, 6) => {
                self.escribir_mem_desde_bus(0b011)?;
                if self.registers.dr.valor() == 0 {
                    self.registers.pc.aplicar(0, inc)?;
                }
                self.sc = 0;
            }
            _ => return Err(ErrorNucleo::InstruccionNoReconocida { ir }),
        }
        Ok(())
    }
}

// Responsable: Lesly MuÃ±oz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 02:12:36 -05:00
