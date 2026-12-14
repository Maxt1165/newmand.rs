use serde::{Deserialize, Serialize};

use crate::{
    AddressMux, ErrorNucleo, Memory, MemoryControl, Register12, RegisterControl, Signal,
};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Stack {
    sp: Register12,
    stack_limit: u16,
}

impl Default for Stack {
    fn default() -> Self {
        Self::new(0x0F00).expect("el límite predeterminado es válido")
    }
}

impl Stack {
    pub fn new(stack_limit: u16) -> Result<Self, ErrorNucleo> {
        if !(1..=0x0FFF).contains(&stack_limit) {
            return Err(ErrorNucleo::LimitePilaInvalido);
        }
        Ok(Self {
            sp: Register12::default(),
            stack_limit,
        })
    }

    pub fn sp(&self) -> u16 {
        self.sp.get()
    }

    pub fn stack_limit(&self) -> u16 {
        self.stack_limit
    }

    pub fn capacity(&self) -> usize {
        0x1000 - self.stack_limit as usize
    }

    pub fn reset(&mut self) {
        self.sp = Register12::default();
    }

    pub fn check_overflow(&self) -> Result<(), ErrorNucleo> {
        if self.sp() == self.stack_limit {
            return Err(ErrorNucleo::StackOverflow {
                sp: self.sp(),
                stack_limit: self.stack_limit,
            });
        }
        Ok(())
    }

    pub fn check_underflow(&self) -> Result<(), ErrorNucleo> {
        if self.sp() == 0 {
            return Err(ErrorNucleo::StackUnderflow { sp: self.sp() });
        }
        Ok(())
    }

    pub fn dec_sp(&mut self) -> Result<u16, ErrorNucleo> {
        self.check_overflow()?;
        self.sp.apply(
            self.sp().wrapping_sub(1) & 0x0FFF,
            RegisterControl {
                l: true,
                ..Default::default()
            },
        )?;
        Ok(self.sp())
    }

    pub fn inc_sp(&mut self) -> Result<u16, ErrorNucleo> {
        self.check_underflow()?;
        self.sp.apply(
            0,
            RegisterControl {
                i: true,
                ..Default::default()
            },
        )?;
        Ok(self.sp())
    }

    pub fn push(
        &mut self,
        memory: &mut Memory,
        ar: &mut Register12,
        value: u16,
    ) -> Result<(), ErrorNucleo> {
        let prev_sp = self.sp;
        let next_addr = self.dec_sp()?;
        if let Err(err) = AddressMux::load_ar(ar, 0, &self.sp, Signal(true)).and_then(|()| {
            memory.access(
                next_addr,
                value,
                MemoryControl {
                    m_r: Signal(false),
                    m_w: Signal(true),
                },
            )
        }) {
            self.sp = prev_sp;
            return Err(err);
        }
        Ok(())
    }

    pub fn pop(
        &mut self,
        memory: &mut Memory,
        ar: &mut Register12,
    ) -> Result<u16, ErrorNucleo> {
        self.check_underflow()?;
        AddressMux::load_ar(ar, 0, &self.sp, Signal(true))?;
        let value = memory
            .access(
                ar.get(),
                0,
                MemoryControl {
                    m_r: Signal(true),
                    m_w: Signal(false),
                },
            )?
            .ok_or(ErrorNucleo::LecturaSinDato)?;

        self.inc_sp()?;
        Ok(value)
    }
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
