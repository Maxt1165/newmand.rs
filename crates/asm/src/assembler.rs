use std::collections::BTreeMap;

use crate::error::{AdvertenciaAsm, ErrorAsm};
use crate::isa::{
    categoria_mnemonico, clasificar_directiva, clasificar_mnemonico, codificar_bss,
    normalizar_caso, CategoriaIsa, Directiva, InstruccionIsa,
};
use crate::lexer::{tokenizar, LineaLexica};
use crate::types::{
    ConfigEnsamblador, EscritorMemoria, EstadisticasAsm, EstandarCaso, ProgramaCompilado,
    MASCARA_DIRECCION,
};

fn parsear_hex_12(token: &str) -> Option<u16> {
    if token.is_empty() || token.len() > 4 || !token.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    let val = u16::from_str_radix(token, 16).ok()?;
    (val <= MASCARA_DIRECCION).then_some(val)
}

fn parsear_hex_16(token: &str) -> Option<u16> {
    if token.is_empty() || token.len() > 4 || !token.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    u16::from_str_radix(token, 16).ok()
}

fn parsear_dec_16(token: &str) -> Option<u16> {
    token.parse::<i16>().ok().map(|v| v as u16)
}

/// Resuelve un operando de dirección (etiqueta o dirección hexadecimal iniciada en dígito).
fn resolver_direccion(
    operando: &str,
    linea: usize,
    tabla_simbolos: &BTreeMap<String, u16>,
) -> Result<u16, ErrorAsm> {
    let clave = operando.to_ascii_uppercase();
    if let Some(&dir) = tabla_simbolos.get(&clave) {
        return Ok(dir);
    }
    if operando.as_bytes().first().is_some_and(u8::is_ascii_digit) {
        if let Some(dir) = parsear_hex_12(operando) {
            return Ok(dir);
        }
    }
    Err(ErrorAsm::EtiquetaNoDeclarada {
        linea,
        etiqueta: operando.to_string(),
    })
}

fn normalizar_linea(linea: &LineaLexica<'_>, estandar: EstandarCaso) -> String {
    if linea.esta_vacia() {
        return linea.original.to_string();
    }

    let mut partes = Vec::new();
    if let Some(etq) = linea.etiqueta {
        partes.push(format!("{etq},"));
    }
    if let Some(op) = linea.operacion {
        let op_norm = normalizar_caso(op, estandar);
        partes.push(op_norm);
        if let Some(arg) = linea.operando {
            let arg_norm = match clasificar_directiva(op) {
                Some(Directiva::Org | Directiva::Hex) => normalizar_caso(arg, estandar),
                _ => arg.to_string(),
            };
            partes.push(arg_norm);
        }
        if linea.indirecto {
            partes.push(normalizar_caso("I", estandar));
        }
    }

    let cuerpo = if linea.etiqueta.is_some() {
        if partes.len() > 1 {
            format!("{}\t{}", partes[0], partes[1..].join(" "))
        } else {
            partes[0].clone()
        }
    } else {
        format!("\t{}", partes.join(" "))
    };

    match linea.comentario {
        Some(com) => format!("{cuerpo} {com}"),
        None => cuerpo,
    }
}

/// Ensambla código simbólico Morris Mano (con extensión de pila `PSH`/`POP`/`RET`/`BSS`)
/// en dos pasadas, generando `ProgramaCompilado` y el código normalizado al estándar del IDE.
pub fn ensamblar(fuente: &str, config: &ConfigEnsamblador) -> Result<ProgramaCompilado, ErrorAsm> {
    let lineas = tokenizar(fuente)?;

    // --- PASADA 1: tabla de símbolos, validación sintáctica y cálculo de direcciones ---
    let mut lc: u16 = 0;
    let mut mapa_busqueda: BTreeMap<String, u16> = BTreeMap::new();
    let mut tabla_simbolos: BTreeMap<String, u16> = BTreeMap::new();
    let mut linea_etiqueta: BTreeMap<String, usize> = BTreeMap::new();
    let mut pc_inicial_por_ini: Option<u16> = None;
    let mut despues_de_end = false;
    let mut linea_post_end: Option<usize> = None;

    for linea in &lineas {
        if linea.esta_vacia() {
            continue;
        }

        if despues_de_end {
            if linea_post_end.is_none() {
                linea_post_end = Some(linea.numero);
            }
            continue;
        }

        if let Some(etq) = linea.etiqueta {
            let clave = etq.to_ascii_uppercase();
            if let Some(&linea_previa) = linea_etiqueta.get(&clave) {
                return Err(ErrorAsm::EtiquetaDuplicada {
                    linea: linea.numero,
                    etiqueta: etq.to_string(),
                    linea_previa,
                });
            }
            mapa_busqueda.insert(clave.clone(), lc);
            tabla_simbolos.insert(etq.to_string(), lc);
            linea_etiqueta.insert(clave.clone(), linea.numero);
            if clave == "INI" {
                pc_inicial_por_ini = Some(lc);
            }
        }

        let Some(op) = linea.operacion else {
            continue;
        };

        if let Some(dir) = clasificar_directiva(op) {
            if linea.indirecto {
                return Err(ErrorAsm::InstruccionNoReconocida {
                    linea: linea.numero,
                    token: "I".to_string(),
                });
            }
            match dir {
                Directiva::Org => {
                    let arg = linea.operando.ok_or_else(|| ErrorAsm::InstruccionRequiereValor {
                        linea: linea.numero,
                        instruccion: op.to_string(),
                    })?;
                    let nueva_dir = parsear_hex_12(arg).ok_or_else(|| {
                        ErrorAsm::InstruccionRequiereValor {
                            linea: linea.numero,
                            instruccion: op.to_string(),
                        }
                    })?;
                    lc = nueva_dir;
                }
                Directiva::Ini => {
                    if linea.operando.is_none() {
                        pc_inicial_por_ini = Some(lc);
                    }
                }
                Directiva::Dec => {
                    let arg = linea.operando.ok_or_else(|| ErrorAsm::InstruccionRequiereValor {
                        linea: linea.numero,
                        instruccion: op.to_string(),
                    })?;
                    parsear_dec_16(arg).ok_or_else(|| ErrorAsm::InstruccionRequiereValor {
                        linea: linea.numero,
                        instruccion: op.to_string(),
                    })?;
                    lc = (lc + 1) & MASCARA_DIRECCION;
                }
                Directiva::Hex => {
                    let arg = linea.operando.ok_or_else(|| ErrorAsm::InstruccionRequiereValor {
                        linea: linea.numero,
                        instruccion: op.to_string(),
                    })?;
                    parsear_hex_16(arg).ok_or_else(|| ErrorAsm::InstruccionRequiereValor {
                        linea: linea.numero,
                        instruccion: op.to_string(),
                    })?;
                    lc = (lc + 1) & MASCARA_DIRECCION;
                }
                Directiva::End => {
                    if let Some(extra) = linea.operando {
                        return Err(ErrorAsm::InstruccionNoReconocida {
                            linea: linea.numero,
                            token: extra.to_string(),
                        });
                    }
                    despues_de_end = true;
                }
            }
            continue;
        }

        if let Some(inst) = clasificar_mnemonico(op) {
            if inst.requiere_operando() && linea.operando.is_none() {
                return Err(ErrorAsm::InstruccionRequiereValor {
                    linea: linea.numero,
                    instruccion: op.to_string(),
                });
            }
            if !inst.requiere_operando() {
                if let Some(extra) = linea.operando {
                    return Err(ErrorAsm::InstruccionNoReconocida {
                        linea: linea.numero,
                        token: extra.to_string(),
                    });
                }
            }
            if linea.indirecto && !inst.acepta_indirecto() {
                return Err(ErrorAsm::InstruccionNoReconocida {
                    linea: linea.numero,
                    token: "I".to_string(),
                });
            }
            lc = (lc + inst.longitud_palabras()) & MASCARA_DIRECCION;
            continue;
        }

        return Err(ErrorAsm::InstruccionNoReconocida {
            linea: linea.numero,
            token: op.to_string(),
        });
    }

    // --- PASADA 2: generación de código binario y normalización ---
    let mut escritor = EscritorMemoria::nuevo(config.stack_limit);
    let mut estadisticas = EstadisticasAsm::default();
    if let Some(pc) = pc_inicial_por_ini {
        escritor.fijar_pc_inicial(pc);
    }

    let mut lineas_normalizadas = Vec::with_capacity(lineas.len());
    let mut encontro_end = false;

    for linea in &lineas {
        if encontro_end {
            lineas_normalizadas.push(linea.original.to_string());
            continue;
        }

        lineas_normalizadas.push(normalizar_linea(linea, config.estandar_caso));

        let Some(op) = linea.operacion else {
            continue;
        };

        if let Some(dir) = clasificar_directiva(op) {
            match dir {
                Directiva::Org => {
                    let nueva_dir = parsear_hex_12(linea.operando.unwrap()).unwrap();
                    escritor.fijar_lc(nueva_dir);
                }
                Directiva::Ini => {
                    if let Some(arg) = linea.operando {
                        let pc = resolver_direccion(arg, linea.numero, &mapa_busqueda)?;
                        escritor.fijar_pc_inicial(pc);
                    } else {
                        escritor.fijar_pc_inicial(escritor.lc());
                    }
                }
                Directiva::Dec => {
                    let val = parsear_dec_16(linea.operando.unwrap()).unwrap();
                    escritor.escribir_palabra(val, linea.numero);
                }
                Directiva::Hex => {
                    let val = parsear_hex_16(linea.operando.unwrap()).unwrap();
                    escritor.escribir_palabra(val, linea.numero);
                }
                Directiva::End => {
                    encontro_end = true;
                }
            }
            continue;
        }

        if let Some(cat) = categoria_mnemonico(op) {
            match cat {
                CategoriaIsa::Irm => estadisticas.irm += 1,
                CategoriaIsa::Irr => estadisticas.irr += 1,
                CategoriaIsa::Ies => estadisticas.ies += 1,
                CategoriaIsa::Irs => estadisticas.irs += 1,
            }
        }

        match clasificar_mnemonico(op).unwrap() {
            InstruccionIsa::Irm(irm) => {
                let dir = resolver_direccion(
                    linea.operando.unwrap(),
                    linea.numero,
                    &mapa_busqueda,
                )?;
                let palabra = irm.codificar(dir, linea.indirecto);
                escritor.escribir_palabra(palabra, linea.numero);
            }
            InstruccionIsa::Fija(codigo) => {
                escritor.escribir_palabra(codigo, linea.numero);
            }
            InstruccionIsa::Bss => {
                let dir = resolver_direccion(
                    linea.operando.unwrap(),
                    linea.numero,
                    &mapa_busqueda,
                )?;
                let [w1, w2] = codificar_bss(dir);
                escritor.escribir_palabra(w1, linea.numero);
                escritor.escribir_palabra(w2, linea.numero);
            }
        }
    }

    if let Some(linea_extra) = linea_post_end {
        escritor.agregar_advertencia(AdvertenciaAsm::ContenidoDespuesDeEnd { linea: linea_extra });
    }

    Ok(escritor.finalizar(
        tabla_simbolos,
        estadisticas,
        Some(lineas_normalizadas.join("\n")),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ensambla_programa_cbmm_arreglos_con_org_y_direccionamiento_indirecto() {
        let fuente = "\
/ determina la suma de los elementos de un arreglo
ini,\tlda ind i
\tadd sum
\tsta sum
\tlda ind
\tinc
\tsta ind
\tisz cnt
\tbun ini
\thlt

ind,\thex 10\t/ direccion de v00
sum,\tdec 0
cnt,\tdec -6

\torg 10
v00,\tdec 12
v01,\tdec 9
";
        let res = ensamblar(fuente, &ConfigEnsamblador::default()).unwrap();
        assert_eq!(res.pc_inicial, 0x000);
        assert!(res.advertencias.is_empty());

        let ram = res.a_ram();
        assert_eq!(ram[0x000], 0xA009); // LDA ind I (ind = 0x009)
        assert_eq!(ram[0x001], 0x100A); // ADD sum (sum = 0x00A)
        assert_eq!(ram[0x002], 0x300A); // STA sum
        assert_eq!(ram[0x003], 0x2009); // LDA ind
        assert_eq!(ram[0x004], 0x7020); // INC
        assert_eq!(ram[0x005], 0x3009); // STA ind
        assert_eq!(ram[0x006], 0x600B); // ISZ cnt (cnt = 0x00B)
        assert_eq!(ram[0x007], 0x4000); // BUN ini (ini = 0x000)
        assert_eq!(ram[0x008], 0x7001); // HLT
        assert_eq!(ram[0x009], 0x0010); // HEX 10
        assert_eq!(ram[0x00A], 0x0000); // DEC 0 (se escribe igual)
        assert_eq!(ram[0x00B], (-6i16) as u16); // DEC -6 = 0xFFFA
        assert_eq!(ram[0x010], 12);
        assert_eq!(ram[0x011], 9);
    }

    #[test]
    fn pc_inicial_es_cero_sin_ini_aunque_haya_org_y_cambia_solo_con_ini() {
        let sin_ini = "\
\torg 20
\tcla
\thlt
";
        let r1 = ensamblar(sin_ini, &ConfigEnsamblador::default()).unwrap();
        assert_eq!(r1.pc_inicial, 0x000);
        assert_eq!(r1.a_ram()[0x020], 0x7800);

        let con_ini = "\
\torg 5
ini,\tion
\thlt
\torg 0
zer,\tbun ini
";
        let r2 = ensamblar(con_ini, &ConfigEnsamblador::default()).unwrap();
        assert_eq!(r2.pc_inicial, 0x005);
        assert_eq!(r2.a_ram()[0x005], 0xF080);
        assert_eq!(r2.a_ram()[0x000], 0x4005);
    }

    #[test]
    fn ensambla_instrucciones_de_pila_con_bss_de_dos_palabras() {
        let fuente = "\
\torg 100
ini,\tlda val
\tpsh
\tbss sub
\tpop
\thlt
sub,\tinc
\tret
val,\tdec 42
";
        let res = ensamblar(fuente, &ConfigEnsamblador::default()).unwrap();
        assert_eq!(res.pc_inicial, 0x100);
        assert_eq!(res.tabla_simbolos.get("sub"), Some(&0x106));
        assert_eq!(res.tabla_simbolos.get("val"), Some(&0x108));
        assert_eq!(
            res.estadisticas,
            EstadisticasAsm {
                irm: 1,
                irr: 2,
                ies: 0,
                irs: 4,
            }
        );

        let ram = res.a_ram();
        assert_eq!(ram[0x100], 0x2108); // LDA val
        assert_eq!(ram[0x101], 0xF008); // PSH
        assert_eq!(ram[0x102], 0xF001); // BSS (palabra 1)
        assert_eq!(ram[0x103], 0x0106); // Dir sub (palabra 2)
        assert_eq!(ram[0x104], 0xF004); // POP
        assert_eq!(ram[0x105], 0x7001); // HLT
        assert_eq!(ram[0x106], 0x7020); // INC
        assert_eq!(ram[0x107], 0xF002); // RET
        assert_eq!(ram[0x108], 42);
    }

    #[test]
    fn reporta_los_cuatro_errores_de_compilacion() {
        let cfg = ConfigEnsamblador::default();

        assert!(matches!(
            ensamblar("lda inexistente", &cfg),
            Err(ErrorAsm::EtiquetaNoDeclarada { linea: 1, .. })
        ));
        assert!(matches!(
            ensamblar("a, hlt\na, cla", &cfg),
            Err(ErrorAsm::EtiquetaDuplicada {
                linea: 2,
                linea_previa: 1,
                ..
            })
        ));
        assert!(matches!(
            ensamblar("mov a", &cfg),
            Err(ErrorAsm::InstruccionNoReconocida { linea: 1, .. })
        ));
        assert!(matches!(
            ensamblar("lda", &cfg),
            Err(ErrorAsm::InstruccionRequiereValor { linea: 1, .. })
        ));
    }

    #[test]
    fn end_es_opcional_y_advierte_si_hay_contenido_posterior() {
        let fuente = "\
\tcla
\tend
\thlt
";
        let res = ensamblar(fuente, &ConfigEnsamblador::default()).unwrap();
        assert_eq!(res.memoria, vec![(0x000, 0x7800)]);
        assert_eq!(
            res.advertencias,
            vec![AdvertenciaAsm::ContenidoDespuesDeEnd { linea: 3 }]
        );
    }

    #[test]
    fn normaliza_instrucciones_al_estandar_configurado() {
        let fuente = "ini,\tlda x i / carga\nx,\thex 0a";
        let mayus = ensamblar(
            fuente,
            &ConfigEnsamblador {
                estandar_caso: EstandarCaso::Mayusculas,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(
            mayus.codigo_normalizado.as_deref(),
            Some("ini,\tLDA x I / carga\nx,\tHEX 0A")
        );

        let minus = ensamblar(
            "ini,\tLDA x I / CARGA\nx,\tHEX 0A",
            &ConfigEnsamblador {
                estandar_caso: EstandarCaso::Minusculas,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(
            minus.codigo_normalizado.as_deref(),
            Some("ini,\tlda x i / CARGA\nx,\thex 0a")
        );
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 23:52:00 -05:00
