pub mod alu;
pub mod bus;
pub mod circuito;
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
pub use circuito::{EstadoCircuito, ResultadoCircuito, evaluar_circuito, evaluar_circuito_con_estado};
pub use control::{Cpu, EstadoSimulacion, InterruptMode, decodificar_opcode};
pub use error::ErrorNucleo;
pub use logic::{
    Clock, Signal, compuerta_and, compuerta_nand, compuerta_nor, compuerta_not, compuerta_or,
    compuerta_xor,
};
pub use memory::{Memory, MemoryControl};
pub use persistence::{
    ArchivoSimulacion, CircuitoConexion, CircuitoNodo, DefinicionCircuito, ErrorPersistencia,
    EsquemaCircuito, EstadoInicial, PuertoCircuito,
};
pub use registers::{Flags, Register12, Register16, Register8, RegisterControl, Registers};
pub use stack::Stack;

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:50:20 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
