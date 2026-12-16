use serde::{Deserialize, Serialize};
use thiserror::Error;

use crate::bus::BusSource;

#[derive(Debug, Clone, PartialEq, Eq, Error, Serialize, Deserialize)]
pub enum ErrorNucleo {
    #[error("Dirección de memoria inválida: {dir:#05X}")]
    DireccionInvalida { dir: u16 },

    #[error("Selector de bus inválido: {0}")]
    SelectorBusInvalido(u8),

    #[error("Varias fuentes intentan usar el bus al mismo tiempo")]
    ContencionBus { sources: Vec<BusSource> },

    #[error("No se puede leer y escribir la memoria al mismo tiempo")]
    ConflictoMemoria,

    #[error("Se activó más de un control de registro a la vez")]
    ControlesRegistroEnConflicto,

    #[error("El límite de la pila debe estar entre 0x001 y 0xFFF")]
    LimitePilaInvalido,

    #[error("Stack Overflow: la pila está llena (SP={sp:#05X})")]
    StackOverflow { sp: u16, stack_limit: u16 },

    #[error("Stack Underflow: la pila está vacía (SP={sp:#05X})")]
    StackUnderflow { sp: u16 },

    #[error("Instrucción no reconocida: {ir:#06X}")]
    InstruccionNoReconocida { ir: u16 },

    #[error("La CPU está detenida (H=0)")]
    CpuDetenida,

    #[error("La lectura de memoria no devolvió ningún dato")]
    LecturaSinDato,

    #[error("Ciclo combinacional detectado en el circuito")]
    CicloCombinacional,

    #[error("Circuito inválido: {0}")]
    CircuitoInvalido(String),
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
