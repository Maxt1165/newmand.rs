use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Signal(pub bool);

pub fn gate_and(a: Signal, b: Signal) -> Signal {
    Signal(a.0 && b.0)
}

pub fn gate_or(a: Signal, b: Signal) -> Signal {
    Signal(a.0 || b.0)
}

pub fn gate_not(a: Signal) -> Signal {
    Signal(!a.0)
}

pub fn gate_xor(a: Signal, b: Signal) -> Signal {
    Signal(a.0 ^ b.0)
}

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct Clock {
    pub level: Signal,
    pub pulses: u64,
}

impl Clock {
    pub fn pulse(&mut self) {
        self.level = Signal(true);
        self.pulses += 1;
        self.level = Signal(false);
    }
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
