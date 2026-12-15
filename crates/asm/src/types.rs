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

/// Conteo de instrucciones ensambladas por categoría del ISA.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct EstadisticasAsm {
    pub irm: usize,
    pub irr: usize,
    pub ies: usize,
    pub irs: usize,
}

/// Resultado binario y metadatos generados tras compilar código ASM o HEX.
#[derive(Debug, Clone, PartialEq, Eq, Default, Serialize, Deserialize)]
pub struct ProgramaCompilado {
    pub pc_inicial: u16,
    pub memoria: Vec<(u16, u16)>,
    pub tabla_simbolos: BTreeMap<String, u16>,
    pub mapa_lineas: BTreeMap<u16, usize>,
    pub advertencias: Vec<AdvertenciaAsm>,
    pub estadisticas: EstadisticasAsm,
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

/// Separa una línea fuente en su parte de código y su comentario opcional iniciado con `/`.
pub fn separar_comentario(linea: &str) -> (&str, Option<&str>) {
    match linea.find('/') {
        Some(idx) => (&linea[..idx], Some(&linea[idx..])),
        None => (linea, None),
    }
}

/// Gestor compartido de escritura en memoria y contador de localización (`LC`)
/// reutilizado tanto por el parser HEX como por el ensamblador ASM.
#[derive(Debug, Clone)]
pub struct EscritorMemoria {
    lc: u16,
    pc_inicial: u16,
    stack_limit: u16,
    pendiente_desbordamiento: bool,
    memoria: Vec<(u16, u16)>,
    mapa_lineas: BTreeMap<u16, usize>,
    advertencias: Vec<AdvertenciaAsm>,
}

impl EscritorMemoria {
    pub fn nuevo(stack_limit: u16) -> Self {
        Self {
            lc: 0,
            pc_inicial: 0,
            stack_limit: stack_limit & MASCARA_DIRECCION,
            pendiente_desbordamiento: false,
            memoria: Vec::new(),
            mapa_lineas: BTreeMap::new(),
            advertencias: Vec::new(),
        }
    }

    pub const fn lc(&self) -> u16 {
        self.lc
    }

    /// Reemplaza `LC` (usado por `ORG` en ASM o por `DIR:` en HEX). No modifica `pc_inicial`.
    pub fn fijar_lc(&mut self, dir: u16) {
        self.lc = dir & MASCARA_DIRECCION;
        self.pendiente_desbordamiento = false;
    }

    /// Establece `pc_inicial` (usado exclusivamente por `INI` en modo ASM).
    pub fn fijar_pc_inicial(&mut self, dir: u16) {
        self.pc_inicial = dir & MASCARA_DIRECCION;
    }

    /// Escribe una palabra de 16 bits en `LC` (incluyendo `0`), registra advertencias
    /// de colisión, zona de pila o desbordamiento circular, y avanza `LC` en 1.
    pub fn escribir_palabra(&mut self, valor: u16, linea: usize) {
        if self.pendiente_desbordamiento {
            self.advertencias.push(AdvertenciaAsm::DesbordamientoMemoria {
                linea,
                direccion: self.lc,
            });
            self.pendiente_desbordamiento = false;
        }

        if let Some(&linea_previa) = self.mapa_lineas.get(&self.lc) {
            self.advertencias.push(AdvertenciaAsm::ColisionMemoria {
                linea,
                direccion: self.lc,
                linea_previa,
            });
        }

        if self.lc >= self.stack_limit {
            self.advertencias.push(AdvertenciaAsm::InvasionZonaPila {
                linea,
                direccion: self.lc,
                stack_limit: self.stack_limit,
            });
        }

        self.memoria.push((self.lc, valor));
        self.mapa_lineas.insert(self.lc, linea);

        if self.lc == MASCARA_DIRECCION {
            self.lc = 0;
            self.pendiente_desbordamiento = true;
        } else {
            self.lc += 1;
        }
    }

    pub fn agregar_advertencia(&mut self, advertencia: AdvertenciaAsm) {
        self.advertencias.push(advertencia);
    }

    pub fn finalizar(
        self,
        tabla_simbolos: BTreeMap<String, u16>,
        estadisticas: EstadisticasAsm,
        codigo_normalizado: Option<String>,
    ) -> ProgramaCompilado {
        ProgramaCompilado {
            pc_inicial: self.pc_inicial,
            memoria: self.memoria,
            tabla_simbolos,
            mapa_lineas: self.mapa_lineas,
            advertencias: self.advertencias,
            estadisticas,
            codigo_normalizado,
        }
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 23:49:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 15:52:00 -05:00
