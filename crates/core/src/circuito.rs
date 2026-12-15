use std::collections::{HashMap, VecDeque};

use serde::{Deserialize, Serialize};

use crate::logic::{Signal, compuerta_and, compuerta_not, compuerta_or, compuerta_xor};
use crate::persistence::EsquemaCircuito;
use crate::ErrorNucleo;

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct ResultadoCircuito {
    pub nodos: HashMap<String, bool>,
    pub cables: HashMap<String, bool>,
}

enum TipoEvaluacion {
    PinEntrada,
    PinSalida,
    And,
    Or,
    Not,
    Xor,
    Nand,
    Nor,
}

fn clasificar_nodo(tipo: &str, etiqueta: &str) -> Option<TipoEvaluacion> {
    let etq = etiqueta.to_ascii_uppercase();
    match tipo {
        "pin" => {
            if etq.contains("OUT") || etq.contains("SAL") {
                Some(TipoEvaluacion::PinSalida)
            } else {
                Some(TipoEvaluacion::PinEntrada)
            }
        }
        "gate" => {
            if etq.starts_with("NAND") {
                Some(TipoEvaluacion::Nand)
            } else if etq.starts_with("NOR") {
                Some(TipoEvaluacion::Nor)
            } else if etq.starts_with("XOR") {
                Some(TipoEvaluacion::Xor)
            } else if etq.starts_with("AND") {
                Some(TipoEvaluacion::And)
            } else if etq.starts_with("NOT") {
                Some(TipoEvaluacion::Not)
            } else if etq.starts_with("OR") {
                Some(TipoEvaluacion::Or)
            } else {
                None
            }
        }
        _ => None,
    }
}

pub fn evaluar_circuito(
    esquema: &EsquemaCircuito,
    entradas: &HashMap<String, bool>,
) -> Result<ResultadoCircuito, ErrorNucleo> {
    let mut evaluables: HashMap<&str, TipoEvaluacion> = HashMap::new();
    for nodo in &esquema.nodos {
        if let Some(clase) = clasificar_nodo(&nodo.tipo, &nodo.etiqueta) {
            evaluables.insert(nodo.id.as_str(), clase);
        }
    }

    let mut grado_entrada: HashMap<&str, usize> =
        evaluables.keys().map(|&id| (id, 0usize)).collect();
    let mut entrantes: HashMap<&str, Vec<&str>> = HashMap::new();
    let mut salientes: HashMap<&str, Vec<&str>> = HashMap::new();

    for cable in &esquema.conexiones {
        let orig = cable.origen.as_str();
        let dest = cable.destino.as_str();
        if evaluables.contains_key(orig) && evaluables.contains_key(dest) {
            *grado_entrada.entry(dest).or_insert(0) += 1;
            entrantes.entry(dest).or_default().push(orig);
            salientes.entry(orig).or_default().push(dest);
        }
    }

    let mut cola: VecDeque<&str> = grado_entrada
        .iter()
        .filter_map(|(&id, &deg)| if deg == 0 { Some(id) } else { None })
        .collect();

    let mut valores: HashMap<String, bool> = HashMap::new();
    let mut procesados = 0usize;

    while let Some(id) = cola.pop_front() {
        procesados += 1;
        let clase = &evaluables[id];
        let senales_entrada: Vec<Signal> = entrantes
            .get(id)
            .into_iter()
            .flatten()
            .map(|&src| Signal(*valores.get(src).unwrap_or(&false)))
            .collect();

        let salida = match clase {
            TipoEvaluacion::PinEntrada => *entradas.get(id).unwrap_or(&false),
            TipoEvaluacion::PinSalida => senales_entrada.into_iter().any(|s| s.0),
            TipoEvaluacion::Not => compuerta_not(senales_entrada.first().copied().unwrap_or(Signal(false))).0,
            TipoEvaluacion::And => {
                if senales_entrada.is_empty() {
                    false
                } else {
                    senales_entrada
                        .into_iter()
                        .reduce(compuerta_and)
                        .unwrap_or(Signal(false))
                        .0
                }
            }
            TipoEvaluacion::Or => senales_entrada.into_iter().fold(Signal(false), compuerta_or).0,
            TipoEvaluacion::Xor => senales_entrada.into_iter().fold(Signal(false), compuerta_xor).0,
            TipoEvaluacion::Nand => {
                if senales_entrada.is_empty() {
                    true
                } else {
                    !senales_entrada
                        .into_iter()
                        .reduce(compuerta_and)
                        .unwrap_or(Signal(false))
                        .0
                }
            }
            TipoEvaluacion::Nor => !senales_entrada.into_iter().fold(Signal(false), compuerta_or).0,
        };

        valores.insert(id.to_string(), salida);

        if let Some(vecinos) = salientes.get(id) {
            for &v in vecinos {
                if let Some(deg) = grado_entrada.get_mut(v) {
                    *deg -= 1;
                    if *deg == 0 {
                        cola.push_back(v);
                    }
                }
            }
        }
    }

    if procesados != evaluables.len() {
        return Err(ErrorNucleo::CicloCombinacional);
    }

    let mut cables = HashMap::new();
    for cable in &esquema.conexiones {
        if let Some(&val) = valores.get(&cable.origen) {
            cables.insert(cable.id.clone(), val);
        }
    }

    Ok(ResultadoCircuito {
        nodos: valores,
        cables,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::persistence::{CircuitoConexion, CircuitoNodo};

    fn nodo(id: &str, tipo: &str, etiqueta: &str) -> CircuitoNodo {
        CircuitoNodo {
            id: id.into(),
            tipo: tipo.into(),
            etiqueta: etiqueta.into(),
            x: 0.0,
            y: 0.0,
        }
    }

    fn cable(id: &str, origen: &str, destino: &str) -> CircuitoConexion {
        CircuitoConexion {
            id: id.into(),
            origen: origen.into(),
            destino: destino.into(),
        }
    }

    #[test]
    fn semisumador_evalua_cuatro_combinaciones() {
        let esquema = EsquemaCircuito {
            nodos: vec![
                nodo("a", "pin", "Pin IN A"),
                nodo("b", "pin", "Pin IN B"),
                nodo("xor1", "gate", "XOR #1"),
                nodo("and1", "gate", "AND #2"),
                nodo("sum", "pin", "Pin OUT S"),
                nodo("carry", "pin", "Pin OUT C"),
            ],
            conexiones: vec![
                cable("c1", "a", "xor1"),
                cable("c2", "b", "xor1"),
                cable("c3", "a", "and1"),
                cable("c4", "b", "and1"),
                cable("c5", "xor1", "sum"),
                cable("c6", "and1", "carry"),
            ],
        };

        for (a, b, esp_s, esp_c) in [
            (false, false, false, false),
            (false, true, true, false),
            (true, false, true, false),
            (true, true, false, true),
        ] {
            let entradas = HashMap::from([("a".into(), a), ("b".into(), b)]);
            let res = evaluar_circuito(&esquema, &entradas).unwrap();
            assert_eq!(res.nodos["sum"], esp_s);
            assert_eq!(res.nodos["carry"], esp_c);
            assert_eq!(res.cables["c5"], esp_s);
            assert_eq!(res.cables["c6"], esp_c);
        }
    }

    #[test]
    fn not_y_or_funcionan_y_detecta_ciclo() {
        let esquema = EsquemaCircuito {
            nodos: vec![
                nodo("in1", "pin", "Pin IN"),
                nodo("not1", "gate", "NOT #1"),
                nodo("or1", "gate", "OR #2"),
                nodo("out1", "pin", "Pin OUT"),
            ],
            conexiones: vec![
                cable("c1", "in1", "not1"),
                cable("c2", "not1", "or1"),
                cable("c3", "or1", "out1"),
            ],
        };
        let res = evaluar_circuito(&esquema, &HashMap::from([("in1".into(), false)])).unwrap();
        assert!(res.nodos["out1"]);

        let ciclo = EsquemaCircuito {
            nodos: vec![nodo("g1", "gate", "NOT #1"), nodo("g2", "gate", "OR #2")],
            conexiones: vec![cable("c1", "g1", "g2"), cable("c2", "g2", "g1")],
        };
        assert_eq!(
            evaluar_circuito(&ciclo, &HashMap::new()),
            Err(ErrorNucleo::CicloCombinacional)
        );
    }

    #[test]
    fn evalua_compuertas_nand_y_nor() {
        let esquema = EsquemaCircuito {
            nodos: vec![
                nodo("a", "pin", "Pin IN A"),
                nodo("b", "pin", "Pin IN B"),
                nodo("nand1", "gate", "NAND #1"),
                nodo("nor1", "gate", "NOR #1"),
                nodo("out_nand", "pin", "Pin OUT NAND"),
                nodo("out_nor", "pin", "Pin OUT NOR"),
            ],
            conexiones: vec![
                cable("c1", "a", "nand1"),
                cable("c2", "b", "nand1"),
                cable("c3", "nand1", "out_nand"),
                cable("c4", "a", "nor1"),
                cable("c5", "b", "nor1"),
                cable("c6", "nor1", "out_nor"),
            ],
        };

        let r00 = evaluar_circuito(&esquema, &HashMap::from([("a".into(), false), ("b".into(), false)])).unwrap();
        assert!(r00.nodos["out_nand"]);
        assert!(r00.nodos["out_nor"]);

        let r10 = evaluar_circuito(&esquema, &HashMap::from([("a".into(), true), ("b".into(), false)])).unwrap();
        assert!(r10.nodos["out_nand"]);
        assert!(!r10.nodos["out_nor"]);

        let r11 = evaluar_circuito(&esquema, &HashMap::from([("a".into(), true), ("b".into(), true)])).unwrap();
        assert!(!r11.nodos["out_nand"]);
        assert!(!r11.nodos["out_nor"]);
    }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:20:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
