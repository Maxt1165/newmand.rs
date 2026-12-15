use std::collections::BTreeMap;

use crate::error::ErrorAsm;
use crate::isa::normalizar_caso;
use crate::types::{
    separar_comentario, ConfigEnsamblador, EscritorMemoria, EstadisticasAsm, ProgramaCompilado,
    MASCARA_DIRECCION,
};

/// Parsea un entero hexadecimal puro (solo dígitos `0-9`, `a-f`, `A-F`, sin prefijos ni signos).
fn parsear_u16_hex_estricto(token: &str) -> Option<u16> {
    if token.is_empty() || token.len() > 4 || !token.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    u16::from_str_radix(token, 16).ok()
}

/// Parsea entrada hexadecimal directa en modo estricto (solo valores HEX y comentarios `/`).
///
/// Formatos aceptados por línea:
/// - `<VAL>`: palabra hexadecimal de 16 bits escrita en `LC` (`0x0000..=0xFFFF`).
/// - `<DIR>: <VAL>`: fija `LC = DIR` (`0x000..=0xFFF`) y escribe `VAL` en esa dirección.
/// - Comentarios iniciados con `/` y líneas vacías.
pub fn parsear_hex(fuente: &str, config: &ConfigEnsamblador) -> Result<ProgramaCompilado, ErrorAsm> {
    let mut escritor = EscritorMemoria::nuevo(config.stack_limit);
    let mut lineas_normalizadas = Vec::new();

    for (idx, linea_raw) in fuente.lines().enumerate() {
        let linea_num = idx + 1;
        let (parte_codigo, comentario) = separar_comentario(linea_raw);
        let codigo_recortado = parte_codigo.trim();

        if codigo_recortado.is_empty() {
            lineas_normalizadas.push(linea_raw.to_string());
            continue;
        }

        let linea_norm = if let Some((dir_raw, val_raw)) = codigo_recortado.split_once(':') {
            let dir_str = dir_raw.trim();
            let dir = parsear_u16_hex_estricto(dir_str)
                .filter(|&d| d <= MASCARA_DIRECCION)
                .ok_or_else(|| ErrorAsm::InstruccionNoReconocida {
                    linea: linea_num,
                    token: dir_str.to_string(),
                })?;

            let mut tokens_val = val_raw.split_whitespace();
            let val_str = tokens_val.next().ok_or_else(|| ErrorAsm::InstruccionRequiereValor {
                linea: linea_num,
                instruccion: format!("{dir_str}:"),
            })?;

            if let Some(extra) = tokens_val.next() {
                return Err(ErrorAsm::InstruccionNoReconocida {
                    linea: linea_num,
                    token: extra.to_string(),
                });
            }

            let val = parsear_u16_hex_estricto(val_str).ok_or_else(|| {
                ErrorAsm::InstruccionNoReconocida {
                    linea: linea_num,
                    token: val_str.to_string(),
                }
            })?;

            escritor.fijar_lc(dir);
            escritor.escribir_palabra(val, linea_num);

            format!(
                "{}: {}",
                normalizar_caso(dir_str, config.estandar_caso),
                normalizar_caso(val_str, config.estandar_caso)
            )
        } else {
            let mut tokens = codigo_recortado.split_whitespace();
            let val_str = tokens.next().expect("codigo_recortado no está vacío");

            if let Some(extra) = tokens.next() {
                return Err(ErrorAsm::InstruccionNoReconocida {
                    linea: linea_num,
                    token: extra.to_string(),
                });
            }

            let val = parsear_u16_hex_estricto(val_str).ok_or_else(|| {
                ErrorAsm::InstruccionNoReconocida {
                    linea: linea_num,
                    token: val_str.to_string(),
                }
            })?;

            escritor.escribir_palabra(val, linea_num);
            normalizar_caso(val_str, config.estandar_caso)
        };

        let linea_final = match comentario {
            Some(com) => format!("{linea_norm} {com}"),
            None => linea_norm,
        };
        lineas_normalizadas.push(linea_final);
    }

    Ok(escritor.finalizar(
        BTreeMap::new(),
        EstadisticasAsm::default(),
        Some(lineas_normalizadas.join("\n")),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::AdvertenciaAsm;
    use crate::types::{EstandarCaso, ModoEntrada};

    fn config_hex(estandar_caso: EstandarCaso) -> ConfigEnsamblador {
        ConfigEnsamblador {
            modo: ModoEntrada::Hex,
            stack_limit: 0x0F00,
            estandar_caso,
        }
    }

    #[test]
    fn parsea_palabras_secuenciales_desde_cero_incluyendo_ceros_y_comentarios() {
        let fuente = "\
/ Programa mínimo en HEX
2104 / LDA 104
0000
7001 / HLT
";
        let res = parsear_hex(fuente, &config_hex(EstandarCaso::Mayusculas)).unwrap();
        assert_eq!(res.pc_inicial, 0x000);
        assert_eq!(
            res.memoria,
            vec![(0x000, 0x2104), (0x001, 0x0000), (0x002, 0x7001)]
        );
        assert!(res.advertencias.is_empty());
        assert_eq!(res.mapa_lineas.get(&0x000), Some(&2));
        assert_eq!(res.mapa_lineas.get(&0x001), Some(&3));
        assert_eq!(res.mapa_lineas.get(&0x002), Some(&4));
    }

    #[test]
    fn parsea_dir_val_y_continua_secuencialmente_sin_mover_pc_inicial() {
        let fuente = "\
100: 2104
1105
7001
";
        let res = parsear_hex(fuente, &config_hex(EstandarCaso::Mayusculas)).unwrap();
        assert_eq!(res.pc_inicial, 0x000);
        assert_eq!(
            res.memoria,
            vec![(0x100, 0x2104), (0x101, 0x1105), (0x102, 0x7001)]
        );
    }

    #[test]
    fn rechaza_codigo_simbolico_asm_en_modo_hex_estricto() {
        let casos = ["LDA 100", "ORG 100", "HLT", "ini, 2104", "100: HLT"];
        for fuente in casos {
            let err = parsear_hex(fuente, &config_hex(EstandarCaso::Mayusculas)).unwrap_err();
            assert!(
                matches!(err, ErrorAsm::InstruccionNoReconocida { linea: 1, .. }),
                "Se esperaba InstruccionNoReconocida para '{fuente}', llegó {err:?}"
            );
        }
    }

    #[test]
    fn error_cuando_falta_valor_tras_direccion() {
        let err = parsear_hex("100:   / sin valor", &config_hex(EstandarCaso::Mayusculas))
            .unwrap_err();
        assert_eq!(
            err,
            ErrorAsm::InstruccionRequiereValor {
                linea: 1,
                instruccion: "100:".to_string(),
            }
        );
    }

    #[test]
    fn detecta_colision_invasion_de_pila_y_desbordamiento_circular() {
        let fuente = "\
100: 2104
100: 7001
FFF: f008
1234
";
        let res = parsear_hex(fuente, &config_hex(EstandarCaso::Mayusculas)).unwrap();
        let ram = res.a_ram();
        assert_eq!(ram[0x100], 0x7001);
        assert_eq!(ram[0xFFF], 0xF008);
        assert_eq!(ram[0x000], 0x1234);

        assert_eq!(
            res.advertencias,
            vec![
                AdvertenciaAsm::ColisionMemoria {
                    linea: 2,
                    direccion: 0x100,
                    linea_previa: 1,
                },
                AdvertenciaAsm::InvasionZonaPila {
                    linea: 3,
                    direccion: 0x0FFF,
                    stack_limit: 0x0F00,
                },
                AdvertenciaAsm::DesbordamientoMemoria {
                    linea: 4,
                    direccion: 0x000,
                },
            ]
        );
    }

    #[test]
    fn normaliza_digitos_hex_al_estandar_preservando_comentarios() {
        let fuente = "0ff: a1b2 / comentario en minusculas";
        let mayus = parsear_hex(fuente, &config_hex(EstandarCaso::Mayusculas)).unwrap();
        assert_eq!(
            mayus.codigo_normalizado.as_deref(),
            Some("0FF: A1B2 / comentario en minusculas")
        );

        let minus = parsear_hex("0FF: A1B2 / COMENTARIO", &config_hex(EstandarCaso::Minusculas))
            .unwrap();
        assert_eq!(
            minus.codigo_normalizado.as_deref(),
            Some("0ff: a1b2 / COMENTARIO")
        );
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 23:49:00 -05:00
