use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Signal(pub bool);

pub fn compuerta_and(a: Signal, b: Signal) -> Signal {
    Signal(a.0 && b.0)
}

pub fn compuerta_or(a: Signal, b: Signal) -> Signal {
    Signal(a.0 || b.0)
}

pub fn compuerta_not(a: Signal) -> Signal {
    Signal(!a.0)
}

pub fn compuerta_xor(a: Signal, b: Signal) -> Signal {
    Signal(a.0 ^ b.0)
}

pub fn compuerta_nand(a: Signal, b: Signal) -> Signal {
    Signal(!(a.0 && b.0))
}

pub fn compuerta_nor(a: Signal, b: Signal) -> Signal {
    Signal(!(a.0 || b.0))
}

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct Clock {
    pub level: Signal,
    pub pulses: u64,
}

impl Clock {
    pub fn pulso(&mut self) {
        self.level = Signal(true);
        self.pulses += 1;
        self.level = Signal(false);
    }
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
