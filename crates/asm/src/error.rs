use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Errores de compilación que impiden generar una imagen binaria válida.
#[derive(Debug, Clone, PartialEq, Eq, Error, Serialize, Deserialize)]
#[serde(tag = "tipo", rename_all = "snake_case")]
pub enum ErrorAsm {
    #[error("Línea {linea}: etiqueta no declarada '{etiqueta}'")]
    EtiquetaNoDeclarada { linea: usize, etiqueta: String },

    #[error("Línea {linea}: etiqueta duplicada '{etiqueta}' (declarada previamente en la línea {linea_previa})")]
    EtiquetaDuplicada {
        linea: usize,
        etiqueta: String,
        linea_previa: usize,
    },

    #[error("Línea {linea}: instrucción o directiva no reconocida '{token}'")]
    InstruccionNoReconocida { linea: usize, token: String },

    #[error("Línea {linea}: la instrucción o directiva '{instruccion}' requiere un valor u operando válido")]
    InstruccionRequiereValor { linea: usize, instruccion: String },
}

impl ErrorAsm {
    /// Devuelve el número de línea fuente (base 1) asociado al error.
    pub fn linea(&self) -> usize {
        match self {
            Self::EtiquetaNoDeclarada { linea, .. }
            | Self::EtiquetaDuplicada { linea, .. }
            | Self::InstruccionNoReconocida { linea, .. }
            | Self::InstruccionRequiereValor { linea, .. } => *linea,
        }
    }
}

/// Advertencias no bloqueantes sobre el uso de memoria y estructura del programa.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "tipo", rename_all = "snake_case")]
pub enum AdvertenciaAsm {
    ColisionMemoria {
        linea: usize,
        direccion: u16,
        linea_previa: usize,
    },
    InvasionZonaPila {
        linea: usize,
        direccion: u16,
        stack_limit: u16,
    },
    DesbordamientoMemoria {
        linea: usize,
        direccion: u16,
    },
    ContenidoDespuesDeEnd {
        linea: usize,
    },
}

impl AdvertenciaAsm {
    /// Devuelve el número de línea fuente (base 1) asociado a la advertencia.
    pub fn linea(&self) -> usize {
        match self {
            Self::ColisionMemoria { linea, .. }
            | Self::InvasionZonaPila { linea, .. }
            | Self::DesbordamientoMemoria { linea, .. }
            | Self::ContenidoDespuesDeEnd { linea } => *linea,
        }
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:51:00 -05:00
