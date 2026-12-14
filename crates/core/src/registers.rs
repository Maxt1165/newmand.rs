use serde::{Deserialize, Serialize};

use crate::{ErrorNucleo, Signal};

const MASK_12: u16 = 0x0FFF;

#[derive(Debug, Clone, Copy, Default)]
pub struct RegisterControl {
    pub l: bool,
    pub c: bool,
    pub i: bool,
}

fn siguiente_valor(
    current: u16,
    input: u16,
    mask: u16,
    control: RegisterControl,
) -> Result<u16, ErrorNucleo> {
    let active = control.l as u8 + control.c as u8 + control.i as u8;
    if active > 1 {
        return Err(ErrorNucleo::ControlesRegistroEnConflicto);
    }
    if control.l {
        Ok(input & mask)
    } else if control.c {
        Ok(0)
    } else if control.i {
        Ok(current.wrapping_add(1) & mask)
    } else {
        Ok(current)
    }
}

macro_rules! define_register {
    ($name:ident, $storage:ty, $mask:expr) => {
        #[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
        pub struct $name($storage);

        impl $name {
            pub fn valor(&self) -> $storage {
                self.0
            }

            pub fn aplicar(
                &mut self,
                input: $storage,
                control: RegisterControl,
            ) -> Result<(), ErrorNucleo> {
                self.0 = siguiente_valor(
                    self.0 as u16,
                    input as u16,
                    $mask,
                    control,
                )? as $storage;
                Ok(())
            }
        }
    };
}

define_register!(Register16, u16, 0xFFFF);
define_register!(Register12, u16, MASK_12);
define_register!(Register8, u8, 0x00FF);

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Registers {
    pub dr: Register16,
    pub ar: Register12,
    pub ac: Register16,
    pub ir: Register16,
    pub pc: Register12,
    pub tr: Register16,
    pub inpr: Register8,
    pub outr: Register8,
}

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct Flags {
    pub i: Signal,
    pub e: Signal,
    pub ien: Signal,
    pub fgi: Signal,
    pub fgo: Signal,
    pub r: Signal,
    pub h: Signal,
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
