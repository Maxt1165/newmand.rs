use std::fs;
use std::path::Path;

use serde::{Deserialize, Serialize};
use thiserror::Error;

use crate::{Cpu, ErrorNucleo, InterruptMode, RegisterControl};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CircuitoNodo {
    pub id: String,
    pub tipo: String,
    pub etiqueta: String,
    pub x: f64,
    pub y: f64,
    #[serde(default)]
    pub definicion_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CircuitoConexion {
    pub id: String,
    pub origen: String,
    #[serde(default)]
    pub puerto_origen: Option<String>,
    pub destino: String,
    #[serde(default)]
    pub puerto_destino: Option<String>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct EsquemaCircuito {
    pub nodos: Vec<CircuitoNodo>,
    pub conexiones: Vec<CircuitoConexion>,
    #[serde(default)]
    pub definiciones: Vec<DefinicionCircuito>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PuertoCircuito {
    pub nombre: String,
    pub nodo_pin: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DefinicionCircuito {
    pub id: String,
    pub nombre: String,
    pub entradas: Vec<PuertoCircuito>,
    pub salidas: Vec<PuertoCircuito>,
    pub circuito: Box<EsquemaCircuito>,
}

fn default_stack_limit() -> u16 {
    0x0F00
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EstadoInicial {
    #[serde(default)]
    pub pc_inicial: u16,
    #[serde(default)]
    pub sp_inicial: u16,
    #[serde(default = "default_stack_limit")]
    pub stack_limit: u16,
    #[serde(default)]
    pub interrupt_mode: InterruptMode,
    #[serde(default)]
    pub memoria: Vec<(u16, u16)>,
}

impl Default for EstadoInicial {
    fn default() -> Self {
        Self {
            pc_inicial: 0,
            sp_inicial: 0,
            stack_limit: default_stack_limit(),
            interrupt_mode: InterruptMode::Classic,
            memoria: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct ArchivoSimulacion {
    #[serde(default)]
    pub circuito: Option<EsquemaCircuito>,
    pub estado_inicial: EstadoInicial,
}

#[derive(Debug, Error)]
pub enum ErrorPersistencia {
    #[error("Error de lectura/escritura de archivo: {0}")]
    Io(#[from] std::io::Error),
    #[error("Error al serializar RON: {0}")]
    RonSerialize(#[from] ron::Error),
    #[error("Error al deserializar RON: {0}")]
    RonDeserialize(#[from] ron::error::SpannedError),
}

impl ArchivoSimulacion {
    pub fn a_ron_formateado(&self) -> Result<String, ErrorPersistencia> {
        let config = ron::ser::PrettyConfig::default();
        Ok(ron::ser::to_string_pretty(self, config)?)
    }

    pub fn desde_ron(raw: &str) -> Result<Self, ErrorPersistencia> {
        Ok(ron::from_str(raw)?)
    }

    pub fn guardar_en_ruta(&self, path: &Path) -> Result<(), ErrorPersistencia> {
        let content = self.a_ron_formateado()?;
        fs::write(path, content)?;
        Ok(())
    }

    pub fn cargar_desde_ruta(path: &Path) -> Result<Self, ErrorPersistencia> {
        let content = fs::read_to_string(path)?;
        Ok(Self::desde_ron(&content)?)
    }
}

impl Cpu {
    pub fn desde_archivo(archivo: &ArchivoSimulacion) -> Result<Self, ErrorNucleo> {
        let init = &archivo.estado_inicial;
        let mut cpu = Cpu::new(init.stack_limit, init.interrupt_mode)?;
        cpu.registers.pc.aplicar(
            init.pc_inicial,
            RegisterControl {
                l: true,
                ..Default::default()
            },
        )?;
        for &(dir, val) in &init.memoria {
            cpu.memory.escribir(dir, val)?;
        }
        Ok(cpu)
    }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:50:20 -05:00
