use crate::Signal;

#[derive(Debug, Clone, Copy)]
pub enum AluOperation {
    And,
    Add,
    Lda,
    Complement,
    ShiftRight,
    ShiftLeft,
    Input,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AluResult {
    pub ac: u16,
    pub e: Signal,
}

pub struct Alu;

impl Alu {
    pub fn ejecutar(
        operation: AluOperation,
        ac: u16,
        dr: u16,
        inpr: u8,
        old_e: Signal,
    ) -> AluResult {
        match operation {
            AluOperation::And => AluResult { ac: ac & dr, e: old_e },
            AluOperation::Add => {
                let sum = ac as u32 + dr as u32;
                AluResult {
                    ac: sum as u16,
                    e: Signal(sum > 0xFFFF),
                }
            }
            AluOperation::Lda => AluResult { ac: dr, e: old_e },
            AluOperation::Complement => AluResult { ac: !ac, e: old_e },
            AluOperation::ShiftRight => AluResult {
                ac: (ac >> 1) | ((old_e.0 as u16) << 15),
                e: Signal(ac & 1 != 0),
            },
            AluOperation::ShiftLeft => AluResult {
                ac: (ac << 1) | old_e.0 as u16,
                e: Signal(ac & 0x8000 != 0),
            },
            AluOperation::Input => AluResult {
                ac: (ac & 0xFF00) | inpr as u16,
                e: old_e,
            },
        }
    }
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
