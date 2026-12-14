pub mod alu;
pub mod bus;
pub mod control;
pub mod error;
pub mod logic;
pub mod memory;
pub mod persistence;
pub mod registers;
pub mod stack;

#[cfg(test)]
mod tests;

pub use alu::{Alu, AluOperation, AluResult};
pub use bus::{AddressMux, Bus, BusDriver, BusSource};
pub use control::{Cpu, EstadoSimulacion, InterruptMode, decode_opcode};
pub use error::ErrorNucleo;
pub use logic::{Clock, Signal, gate_and, gate_not, gate_or, gate_xor};
pub use memory::{Memory, MemoryControl};
pub use persistence::{
    ArchivoSimulacion, CircuitoConexion, CircuitoNodo, ErrorPersistencia, EsquemaCircuito,
    EstadoInicial,
};
pub use registers::{Flags, Register12, Register16, Register8, RegisterControl, Registers};
pub use stack::Stack;

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:50:20 -05:00
