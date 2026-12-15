pub mod assembler;
pub mod cbmm_import;
pub mod error;
pub mod hex;
pub mod isa;
pub mod lexer;
pub mod types;

pub use assembler::ensamblar;
pub use cbmm_import::{es_rtf_cbmm, importar_rtf_cbmm};
pub use error::{AdvertenciaAsm, ErrorAsm};
pub use hex::parsear_hex;
pub use isa::{
    categoria_mnemonico, clasificar_directiva, clasificar_mnemonico, codificar_bss,
    normalizar_caso, CategoriaIsa, Directiva, InstruccionIsa, OperacionIrm, OPCODE_BSS,
};
pub use types::{
    separar_comentario, ConfigEnsamblador, EscritorMemoria, EstadisticasAsm, EstandarCaso,
    ModoEntrada, ProgramaCompilado, MASCARA_DIRECCION, STACK_LIMIT_DEFECTO, TAMANO_MEMORIA,
};

/// Punto de entrada unificado que respeta estrictamente `config.modo` (`Asm` o `Hex`).
pub fn compilar(fuente: &str, config: &ConfigEnsamblador) -> Result<ProgramaCompilado, ErrorAsm> {
    match config.modo {
        ModoEntrada::Asm => ensamblar(fuente, config),
        ModoEntrada::Hex => parsear_hex(fuente, config),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn config_por_defecto_coincide_con_especificacion() {
        let cfg = ConfigEnsamblador::default();
        assert_eq!(cfg.modo, ModoEntrada::Asm);
        assert_eq!(cfg.stack_limit, 0x0F00);
        assert_eq!(cfg.estandar_caso, EstandarCaso::Mayusculas);
    }

    #[test]
    fn a_ram_sobrescribe_en_orden_incluyendo_ceros() {
        let programa = ProgramaCompilado {
            pc_inicial: 0x100,
            memoria: vec![(0x100, 0x2104), (0x101, 0x7001), (0x100, 0x0000)],
            ..Default::default()
        };

        let ram = programa.a_ram();
        assert_eq!(ram[0x100], 0x0000);
        assert_eq!(ram[0x101], 0x7001);
        assert_eq!(ram[0x102], 0x0000);
    }

    #[test]
    fn errores_y_advertencias_reportan_su_linea() {
        let err = ErrorAsm::EtiquetaNoDeclarada {
            linea: 7,
            etiqueta: "FIN".to_string(),
        };
        assert_eq!(err.linea(), 7);
        assert!(err.to_string().contains("FIN"));

        let adv = AdvertenciaAsm::InvasionZonaPila {
            linea: 12,
            direccion: 0x0F00,
            stack_limit: 0x0F00,
        };
        assert_eq!(adv.linea(), 12);
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:51:00 -05:00
