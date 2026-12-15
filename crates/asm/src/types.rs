use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::error::AdvertenciaAsm;

/// Capacidad total de la memoria principal (4096 palabras de 16 bits).
pub const TAMANO_MEMORIA: usize = 4096;

/// Máscara de 12 bits para direcciones de memoria (`0x000..=0xFFF`).
pub const MASCARA_DIRECCION: u16 = 0x0FFF;

/// Límite inferior por defecto de la zona reservada para la pila (`0xF00..=0xFFF`).
pub const STACK_LIMIT_DEFECTO: u16 = 0x0F00;

/// Modo de entrada estricto aceptado por el compilador.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ModoEntrada {
    #[default]
    Asm,
    Hex,
}

/// Estándar de capitalización aplicado al código fuente al ensamblar.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EstandarCaso {
    #[default]
    Mayusculas,
    Minusculas,
}

/// Configuración de compilación proporcionada por el IDE o el usuario.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ConfigEnsamblador {
    pub modo: ModoEntrada,
    pub stack_limit: u16,
    pub estandar_caso: EstandarCaso,
}

impl Default for ConfigEnsamblador {
    fn default() -> Self {
        Self {
            modo: ModoEntrada::Asm,
            stack_limit: STACK_LIMIT_DEFECTO,
            estandar_caso: EstandarCaso::Mayusculas,
        }
    }
}

/// Resultado binario y metadatos generados tras compilar código ASM o HEX.
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct ProgramaCompilado {
    pub pc_inicial: u16,
    pub memoria: Vec<(u16, u16)>,
    pub tabla_simbolos: BTreeMap<String, u16>,
    pub mapa_lineas: BTreeMap<u16, usize>,
    pub advertencias: Vec<AdvertenciaAsm>,
    pub codigo_normalizado: Option<String>,
}

impl ProgramaCompilado {
    /// Materializa los pares `(direccion, valor)` sobre un arreglo completo de 4096 palabras.
    /// Todas las entradas se sobrescriben de forma uniforme, incluyendo valores `0`.
    pub fn a_ram(&self) -> [u16; TAMANO_MEMORIA] {
        let mut ram = [0u16; TAMANO_MEMORIA];
        for &(dir, valor) in &self.memoria {
            ram[(dir & MASCARA_DIRECCION) as usize] = valor;
        }
        ram
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:51:00 -05:00
