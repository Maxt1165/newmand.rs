use std::collections::{HashMap, HashSet, VecDeque};

use serde::{Deserialize, Serialize};

use crate::logic::{Signal, compuerta_and, compuerta_not, compuerta_or, compuerta_xor};
use crate::persistence::{CircuitoNodo, EsquemaCircuito};
use crate::ErrorNucleo;

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct ResultadoCircuito {
    pub nodos: HashMap<String, bool>,
    pub cables: HashMap<String, bool>,
    #[serde(default)]
    pub salidas: HashMap<String, HashMap<String, bool>>,
    #[serde(default)]
    pub estado: HashMap<String, Vec<bool>>,
}

pub type EstadoCircuito = HashMap<String, Vec<bool>>;

#[derive(Clone)]
enum TipoEvaluacion {
    PinEntrada,
    PinSalida,
    And,
    Or,
    Not,
    Xor,
    Nand,
    Nor,
    Mux(usize),
    Demux(usize),
    Decodificador(usize),
    Codificador { prioridad: bool },
    Subcircuito(String),
    Reloj,
    Semisumador,
    SumadorCompleto,
    SumadorRestador4,
    LatchSrNand,
    LatchSrNor,
    FlipFlopSr,
    FlipFlopD,
    FlipFlopJk,
    FlipFlopT,
    Registro4,
    RegistroCarga4,
    ContadorAsincrono4,
    ContadorSincrono4,
}

fn es_secuencial(tipo: &TipoEvaluacion) -> bool {
    matches!(
        tipo,
        TipoEvaluacion::LatchSrNand
            | TipoEvaluacion::LatchSrNor
            | TipoEvaluacion::FlipFlopSr
            | TipoEvaluacion::FlipFlopD
            | TipoEvaluacion::FlipFlopJk
            | TipoEvaluacion::FlipFlopT
            | TipoEvaluacion::Registro4
            | TipoEvaluacion::RegistroCarga4
            | TipoEvaluacion::ContadorAsincrono4
            | TipoEvaluacion::ContadorSincrono4
    )
}

fn clasificar_nodo(nodo: &CircuitoNodo) -> Option<TipoEvaluacion> {
    let etq = nodo.etiqueta.to_ascii_uppercase();
    match nodo.tipo.as_str() {
        "pin_in" => Some(TipoEvaluacion::PinEntrada),
        "pin_out" => Some(TipoEvaluacion::PinSalida),
        "gate_and" => Some(TipoEvaluacion::And),
        "gate_or" => Some(TipoEvaluacion::Or),
        "gate_not" => Some(TipoEvaluacion::Not),
        "gate_xor" => Some(TipoEvaluacion::Xor),
        "gate_nand" => Some(TipoEvaluacion::Nand),
        "gate_nor" => Some(TipoEvaluacion::Nor),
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
        "mux2" => Some(TipoEvaluacion::Mux(2)),
        "mux4" => Some(TipoEvaluacion::Mux(4)),
        "demux2" => Some(TipoEvaluacion::Demux(2)),
        "demux4" => Some(TipoEvaluacion::Demux(4)),
        "decoder2x4" => Some(TipoEvaluacion::Decodificador(2)),
        "decoder3x8" => Some(TipoEvaluacion::Decodificador(3)),
        "encoder4x2" => Some(TipoEvaluacion::Codificador { prioridad: false }),
        "encoder4x2-priority" => Some(TipoEvaluacion::Codificador { prioridad: true }),
        "clock" => Some(TipoEvaluacion::Reloj),
        "half_adder" => Some(TipoEvaluacion::Semisumador),
        "full_adder" => Some(TipoEvaluacion::SumadorCompleto),
        "adder_subtractor4" => Some(TipoEvaluacion::SumadorRestador4),
        "latch_sr_nand" => Some(TipoEvaluacion::LatchSrNand),
        "latch_sr_nor" => Some(TipoEvaluacion::LatchSrNor),
        "flipflop_sr" => Some(TipoEvaluacion::FlipFlopSr),
        "flipflop_d" => Some(TipoEvaluacion::FlipFlopD),
        "flipflop_jk" => Some(TipoEvaluacion::FlipFlopJk),
        "flipflop_t" => Some(TipoEvaluacion::FlipFlopT),
        "register4" => Some(TipoEvaluacion::Registro4),
        "register_load4" => Some(TipoEvaluacion::RegistroCarga4),
        "counter_async4" => Some(TipoEvaluacion::ContadorAsincrono4),
        "counter_sync4" => Some(TipoEvaluacion::ContadorSincrono4),
        "subcircuit" => nodo
            .definicion_id
            .as_ref()
            .map(|id| TipoEvaluacion::Subcircuito(id.clone())),
        _ => None,
    }
}

pub fn evaluar_circuito(
    esquema: &EsquemaCircuito,
    entradas: &HashMap<String, bool>,
) -> Result<ResultadoCircuito, ErrorNucleo> {
    evaluar_circuito_con_estado(esquema, entradas, &HashMap::new())
}

pub fn evaluar_circuito_con_estado(
    esquema: &EsquemaCircuito,
    entradas: &HashMap<String, bool>,
    estado_actual: &EstadoCircuito,
) -> Result<ResultadoCircuito, ErrorNucleo> {
    evaluar_circuito_interno(esquema, entradas, estado_actual, 0, "")
}

fn evaluar_circuito_interno(
    esquema: &EsquemaCircuito,
    entradas: &HashMap<String, bool>,
    estado_actual: &EstadoCircuito,
    profundidad: usize,
    prefijo_estado: &str,
) -> Result<ResultadoCircuito, ErrorNucleo> {
    let mut resultado = evaluar_circuito_paso(esquema, entradas, estado_actual, profundidad, prefijo_estado)?;
    let mut nuevo_estado = resultado.estado.clone();
    let mut cambio_estado = false;

    for nodo in &esquema.nodos {
        let Some(tipo) = clasificar_nodo(nodo) else { continue };
        if !es_secuencial(&tipo) { continue }

        let clave = format!("{prefijo_estado}{}", nodo.id);
        let previo = estado_actual.get(&clave).cloned().unwrap_or_else(|| estado_inicial(&tipo));
        let mut siguiente = previo.clone();
        let leer = |puerto: &str| -> Result<bool, ErrorNucleo> {
            let cable = esquema.conexiones.iter()
                .find(|c| c.destino == nodo.id && c.puerto_destino.as_deref() == Some(puerto))
                .ok_or_else(|| ErrorNucleo::CircuitoInvalido(format!("Falta conectar {puerto} en {}", nodo.id)))?;
            resultado.cables.get(&cable.id).copied()
                .ok_or_else(|| ErrorNucleo::CircuitoInvalido(format!("No se pudo leer {puerto} en {}", nodo.id)))
        };

        match tipo {
            TipoEvaluacion::LatchSrNand => {
                let r_n = leer("r_n")?;
                let s_n = leer("s_n")?;
                siguiente[0] = match (r_n, s_n) {
                    (false, false) => return Err(ErrorNucleo::CircuitoInvalido(format!("Estado inválido R̅=S̅=0 en {}", nodo.id))),
                    (false, true) => true,
                    (true, false) => false,
                    (true, true) => previo[0],
                };
            }
            TipoEvaluacion::LatchSrNor => {
                let r = leer("r")?;
                let s = leer("s")?;
                siguiente[0] = match (r, s) {
                    (false, false) => previo[0],
                    (false, true) => true,
                    (true, false) => false,
                    (true, true) => return Err(ErrorNucleo::CircuitoInvalido(format!("Estado inválido R=S=1 en {}", nodo.id))),
                };
            }
            TipoEvaluacion::Registro4 => {
                let reset_n = leer("reset_n")?;
                let clk = leer("clk")?;
                let flanco = !previo[4] && clk;
                siguiente[4] = clk;
                if !reset_n {
                    siguiente[..4].fill(false);
                } else if flanco {
                    for bit in 0..4 { siguiente[bit] = leer(&format!("e{bit}"))?; }
                }
            }
            TipoEvaluacion::RegistroCarga4 => {
                let clk = leer("clk")?;
                let flanco = !previo[4] && clk;
                siguiente[4] = clk;
                if flanco && leer("load")? {
                    for bit in 0..4 { siguiente[bit] = leer(&format!("e{bit}"))?; }
                }
            }
            TipoEvaluacion::ContadorAsincrono4 => {
                let clk = leer("clk")?;
                let flanco = !previo[4] && clk;
                siguiente[4] = clk;
                if flanco {
                    let cuenta = bits_a_u8(&previo[..4]).wrapping_add(1) & 0x0F;
                    siguiente[..4].copy_from_slice(&u8_a_bits(cuenta));
                }
            }
            TipoEvaluacion::ContadorSincrono4 => {
                let clk = leer("clk")?;
                let flanco = !previo[4] && clk;
                siguiente[4] = clk;
                if flanco && leer("enable")? {
                    let cuenta = bits_a_u8(&previo[..4]).wrapping_add(1) & 0x0F;
                    siguiente[..4].copy_from_slice(&u8_a_bits(cuenta));
                }
            }
            TipoEvaluacion::FlipFlopSr
            | TipoEvaluacion::FlipFlopD
            | TipoEvaluacion::FlipFlopJk
            | TipoEvaluacion::FlipFlopT => {
                let clk = leer("clk")?;
                let flanco = !previo[1] && clk;
                siguiente[1] = clk;
                if flanco {
                    siguiente[0] = match tipo {
                        TipoEvaluacion::FlipFlopSr => {
                            let s = leer("s")?;
                            let r = leer("r")?;
                            match (s, r) {
                                (false, false) => previo[0],
                                (false, true) => false,
                                (true, false) | (true, true) => true,
                            }
                        }
                        TipoEvaluacion::FlipFlopD => leer("d")?,
                        TipoEvaluacion::FlipFlopJk => {
                            let j = leer("j")?;
                            let k = leer("k")?;
                            match (j, k) { (false, false) => previo[0], (false, true) => false, (true, false) => true, (true, true) => !previo[0] }
                        }
                        TipoEvaluacion::FlipFlopT => if leer("t")? { !previo[0] } else { previo[0] },
                        _ => unreachable!(),
                    };
                }
            }
            _ => unreachable!(),
        }

        if siguiente != previo { cambio_estado = true; }
        nuevo_estado.insert(clave, siguiente);
    }

    if cambio_estado {
        resultado = evaluar_circuito_paso(esquema, entradas, &nuevo_estado, profundidad, prefijo_estado)?;
    }
    resultado.estado = nuevo_estado;
    Ok(resultado)
}

fn estado_inicial(tipo: &TipoEvaluacion) -> Vec<bool> {
    match tipo {
        TipoEvaluacion::Registro4 | TipoEvaluacion::RegistroCarga4
        | TipoEvaluacion::ContadorAsincrono4 | TipoEvaluacion::ContadorSincrono4 => vec![false; 5],
        TipoEvaluacion::FlipFlopSr | TipoEvaluacion::FlipFlopD
        | TipoEvaluacion::FlipFlopJk | TipoEvaluacion::FlipFlopT => vec![false; 2],
        _ => vec![false],
    }
}

fn bits_a_u8(bits: &[bool]) -> u8 {
    bits.iter().enumerate().fold(0, |valor, (i, bit)| valor | (u8::from(*bit) << i))
}

fn u8_a_bits(valor: u8) -> [bool; 4] {
    std::array::from_fn(|i| (valor & (1 << i)) != 0)
}

fn evaluar_circuito_paso(
    esquema: &EsquemaCircuito,
    entradas: &HashMap<String, bool>,
    estado_actual: &EstadoCircuito,
    profundidad: usize,
    prefijo_estado: &str,
) -> Result<ResultadoCircuito, ErrorNucleo> {
    let mut puertos_ocupados = HashSet::new();
    for cable in &esquema.conexiones {
        if let Some(puerto) = cable.puerto_destino.as_deref() {
            if !puertos_ocupados.insert((cable.destino.as_str(), puerto)) {
                return Err(ErrorNucleo::CircuitoInvalido(format!(
                    "Más de un cable llega a la entrada {}.{}",
                    cable.destino, puerto
                )));
            }
        }
    }
    if profundidad > 16 {
        return Err(ErrorNucleo::CircuitoInvalido(
            "Se excedió la profundidad de subcircuitos".into(),
        ));
    }
    let mut evaluables: HashMap<&str, TipoEvaluacion> = HashMap::new();
    for nodo in &esquema.nodos {
        if let Some(clase) = clasificar_nodo(nodo) {
            evaluables.insert(nodo.id.as_str(), clase);
        }
    }

    let mut grado_entrada: HashMap<&str, usize> =
        evaluables.keys().map(|&id| (id, 0usize)).collect();
    let mut entrantes: HashMap<&str, Vec<&crate::persistence::CircuitoConexion>> = HashMap::new();
    let mut salientes: HashMap<&str, Vec<&str>> = HashMap::new();
    let mut estados_resultado = estado_actual.clone();

    for cable in &esquema.conexiones {
        let orig = cable.origen.as_str();
        let dest = cable.destino.as_str();
        if evaluables.contains_key(orig) && evaluables.contains_key(dest) {
            entrantes.entry(dest).or_default().push(cable);
            if !evaluables.get(dest).is_some_and(es_secuencial) {
                *grado_entrada.entry(dest).or_insert(0) += 1;
                salientes.entry(orig).or_default().push(dest);
            }
        }
    }

    let mut cola: VecDeque<&str> = grado_entrada
        .iter()
        .filter_map(|(&id, &deg)| if deg == 0 { Some(id) } else { None })
        .collect();

    let mut valores: HashMap<String, bool> = HashMap::new();
    let mut salidas: HashMap<String, HashMap<String, bool>> = HashMap::new();
    let mut procesados = 0usize;

    while let Some(id) = cola.pop_front() {
        procesados += 1;
        let clase = &evaluables[id];
        let mut senales_entrada: Vec<(String, bool)> = entrantes
            .get(id)
            .into_iter()
            .flatten()
            .map(|cable| {
                let puerto_origen = cable.puerto_origen.as_deref().unwrap_or("out");
                let valor = salidas
                    .get(&cable.origen)
                    .and_then(|por_puerto| por_puerto.get(puerto_origen))
                    .copied()
                    .or_else(|| valores.get(&cable.origen).copied())
                    .unwrap_or(false);
                (
                    cable.puerto_destino.clone().unwrap_or_default(),
                    valor,
                )
            })
            .collect();
        senales_entrada.sort_by(|a, b| a.0.cmp(&b.0));
        let valor_puerto = |nombre: &str| {
            senales_entrada
                .iter()
                .find(|(puerto, _)| puerto == nombre)
                .map(|(_, valor)| *valor)
        };
        let entrada_requerida = |nombre: &str| {
            valor_puerto(nombre).ok_or_else(|| {
                ErrorNucleo::CircuitoInvalido(format!("Falta conectar {nombre} en {id}"))
            })
        };
        let valores_entrantes: Vec<Signal> = senales_entrada
            .iter()
            .map(|(_, valor)| Signal(*valor))
            .collect();

        let mut salidas_nodo = HashMap::new();
        let salida = match clase {
            TipoEvaluacion::PinEntrada => {
                let valor = *entradas.get(id).unwrap_or(&false);
                salidas_nodo.insert("out".to_string(), valor);
                valor
            }
            TipoEvaluacion::Reloj => {
                let valor = *entradas.get(id).unwrap_or(&false);
                salidas_nodo.insert("out".to_string(), valor);
                valor
            }
            TipoEvaluacion::PinSalida => senales_entrada.first().map(|(_, valor)| *valor).unwrap_or(false),
            TipoEvaluacion::Not => {
                let entrada = valores_entrantes.first().copied().ok_or_else(|| {
                    ErrorNucleo::CircuitoInvalido(format!("Falta conectar la entrada de {id}"))
                })?;
                compuerta_not(entrada).0
            }
            TipoEvaluacion::And => {
                if valores_entrantes.is_empty() {
                    return Err(ErrorNucleo::CircuitoInvalido(format!("Falta conectar al menos una entrada de {id}")));
                } else {
                    valores_entrantes
                        .into_iter()
                        .reduce(compuerta_and)
                        .unwrap_or(Signal(false))
                        .0
                }
            }
            TipoEvaluacion::Or => {
                if valores_entrantes.is_empty() {
                    return Err(ErrorNucleo::CircuitoInvalido(format!("Falta conectar al menos una entrada de {id}")));
                }
                valores_entrantes.iter().copied().fold(Signal(false), compuerta_or).0
            }
            TipoEvaluacion::Xor => {
                if valores_entrantes.is_empty() {
                    return Err(ErrorNucleo::CircuitoInvalido(format!("Falta conectar al menos una entrada de {id}")));
                }
                valores_entrantes.iter().copied().fold(Signal(false), compuerta_xor).0
            }
            TipoEvaluacion::Nand => {
                if valores_entrantes.is_empty() {
                    return Err(ErrorNucleo::CircuitoInvalido(format!("Falta conectar al menos una entrada de {id}")));
                } else {
                    !valores_entrantes
                        .iter()
                        .copied()
                        .into_iter()
                        .reduce(compuerta_and)
                        .unwrap_or(Signal(false))
                        .0
                }
            }
            TipoEvaluacion::Nor => {
                if valores_entrantes.is_empty() {
                    return Err(ErrorNucleo::CircuitoInvalido(format!("Falta conectar al menos una entrada de {id}")));
                }
                !valores_entrantes.iter().copied().fold(Signal(false), compuerta_or).0
            }
            TipoEvaluacion::Mux(cantidad) => {
                let indice = if *cantidad == 2 {
                    usize::from(entrada_requerida("sel")?)
                } else {
                    (usize::from(entrada_requerida("s1")?) << 1)
                        | usize::from(entrada_requerida("s0")?)
                };
                let puerto = format!("d{indice}");
                let valor = entrada_requerida(&puerto)?;
                salidas_nodo.insert("y".to_string(), valor);
                valor
            }
            TipoEvaluacion::Demux(cantidad) => {
                let dato = entrada_requerida("d")?;
                let indice = if *cantidad == 2 {
                    usize::from(entrada_requerida("sel")?)
                } else {
                    (usize::from(entrada_requerida("s1")?) << 1)
                        | usize::from(entrada_requerida("s0")?)
                };
                let mut resultado = false;
                for salida_idx in 0..*cantidad {
                    let activo = salida_idx == indice && dato;
                    salidas_nodo.insert(format!("y{salida_idx}"), activo);
                    resultado |= activo;
                }
                resultado
            }
            TipoEvaluacion::Decodificador(bits) => {
                let mut indice = 0usize;
                for bit in (0..*bits).rev() {
                    let nombre = format!("a{bit}");
                    let valor = entrada_requerida(&nombre)?;
                    indice = (indice << 1) | usize::from(valor);
                }
                let cantidad = 1usize << *bits;
                let mut activa = false;
                for salida_idx in 0..cantidad {
                    let valor = salida_idx == indice;
                    salidas_nodo.insert(format!("y{salida_idx}"), valor);
                    activa |= valor;
                }
                activa
            }
            TipoEvaluacion::Codificador { prioridad } => {
                let cantidad = 4usize;
                let mut activas = Vec::new();
                for entrada_idx in 0..cantidad {
                    let nombre = format!("x{entrada_idx}");
                    if entrada_requerida(&nombre)? {
                        activas.push(entrada_idx);
                    }
                }
                let indice = if *prioridad {
                    *activas.last().ok_or_else(|| ErrorNucleo::CircuitoInvalido(format!("Ninguna entrada activa en {id}")))?
                } else if activas.len() == 1 {
                    activas[0]
                } else {
                    return Err(ErrorNucleo::CircuitoInvalido(format!("El codificador {id} necesita exactamente una entrada activa")));
                };
                let b1 = indice & 0b10 != 0;
                let b0 = indice & 0b01 != 0;
                salidas_nodo.insert("b1".to_string(), b1);
                salidas_nodo.insert("b0".to_string(), b0);
                b1 || b0
            }
            TipoEvaluacion::Semisumador => {
                let a = entrada_requerida("a")?;
                let b = entrada_requerida("b")?;
                let suma = a ^ b;
                let acarreo = a & b;
                salidas_nodo.insert("s".to_string(), suma);
                salidas_nodo.insert("c".to_string(), acarreo);
                suma
            }
            TipoEvaluacion::SumadorCompleto => {
                let a = entrada_requerida("a")?;
                let b = entrada_requerida("b")?;
                let ci = entrada_requerida("ci")?;
                let suma = a ^ b ^ ci;
                let acarreo = (a & b) | ((a ^ b) & ci);
                salidas_nodo.insert("s".to_string(), suma);
                salidas_nodo.insert("co".to_string(), acarreo);
                suma
            }
            TipoEvaluacion::SumadorRestador4 => {
                let resta = entrada_requerida("m")?;
                let mut acarreo = resta;
                let mut resultado = 0u8;
                for bit in 0..4 {
                    let a = entrada_requerida(&format!("a{bit}"))?;
                    let b = entrada_requerida(&format!("b{bit}"))? ^ resta;
                    let suma = a ^ b ^ acarreo;
                    acarreo = (a & b) | ((a ^ b) & acarreo);
                    salidas_nodo.insert(format!("s{bit}"), suma);
                    resultado |= u8::from(suma) << bit;
                }
                salidas_nodo.insert("co".to_string(), acarreo);
                resultado & 1 != 0
            }
            TipoEvaluacion::LatchSrNand
            | TipoEvaluacion::LatchSrNor
            | TipoEvaluacion::FlipFlopSr
            | TipoEvaluacion::FlipFlopD
            | TipoEvaluacion::FlipFlopJk
            | TipoEvaluacion::FlipFlopT => {
                let clave = format!("{prefijo_estado}{id}");
                let estado = estado_actual.get(&clave).cloned().unwrap_or_else(|| estado_inicial(clase));
                let q = estado[0];
                salidas_nodo.insert("q".to_string(), q);
                salidas_nodo.insert("q_bar".to_string(), !q);
                q
            }
            TipoEvaluacion::Registro4
            | TipoEvaluacion::RegistroCarga4
            | TipoEvaluacion::ContadorAsincrono4
            | TipoEvaluacion::ContadorSincrono4 => {
                let clave = format!("{prefijo_estado}{id}");
                let estado = estado_actual.get(&clave).cloned().unwrap_or_else(|| estado_inicial(clase));
                for bit in 0..4 { salidas_nodo.insert(format!("q{bit}"), estado[bit]); }
                estado[0]
            }
            TipoEvaluacion::Subcircuito(definicion_id) => {
                let definicion = esquema
                    .definiciones
                    .iter()
                    .find(|definicion| definicion.id == *definicion_id)
                    .ok_or_else(|| {
                        ErrorNucleo::CircuitoInvalido(format!(
                            "No existe la definición de subcircuito {definicion_id}"
                        ))
                    })?;
                let mut entradas_internas = HashMap::new();
                for (indice, puerto) in definicion.entradas.iter().enumerate() {
                    let nombre_puerto = format!("in{indice}");
                    entradas_internas.insert(
                        puerto.nodo_pin.clone(),
                        entrada_requerida(&nombre_puerto)?,
                    );
                }
                let resultado_interno = evaluar_circuito_interno(
                    &definicion.circuito,
                    &entradas_internas,
                    estado_actual,
                    profundidad + 1,
                    &format!("{prefijo_estado}{id}/"),
                )?;
                estados_resultado.extend(resultado_interno.estado.clone());
                let mut resultado = false;
                for (indice, puerto) in definicion.salidas.iter().enumerate() {
                    let valor = resultado_interno
                        .nodos
                        .get(&puerto.nodo_pin)
                        .copied()
                        .ok_or_else(|| {
                            ErrorNucleo::CircuitoInvalido(format!(
                                "No se pudo leer la salida {} del subcircuito",
                                puerto.nombre
                            ))
                        })?;
                    salidas_nodo.insert(format!("out{indice}"), valor);
                    resultado |= valor;
                }
                resultado
            }
        };

        if !matches!(clase, TipoEvaluacion::PinSalida) && salidas_nodo.is_empty() {
            salidas_nodo.insert("out".to_string(), salida);
        }

        valores.insert(id.to_string(), salida);
        salidas.insert(id.to_string(), salidas_nodo);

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
        let puerto = cable.puerto_origen.as_deref().unwrap_or("out");
        if let Some(val) = salidas
            .get(&cable.origen)
            .and_then(|salidas_nodo| salidas_nodo.get(puerto))
            .copied()
            .or_else(|| valores.get(&cable.origen).copied())
        {
            cables.insert(cable.id.clone(), val);
        }
    }

    Ok(ResultadoCircuito {
        nodos: valores,
        cables,
        salidas,
        estado: estados_resultado,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::persistence::{ArchivoSimulacion, CircuitoConexion, CircuitoNodo, DefinicionCircuito, PuertoCircuito};

    fn nodo(id: &str, tipo: &str, etiqueta: &str) -> CircuitoNodo {
        CircuitoNodo {
            id: id.into(),
            tipo: tipo.into(),
            etiqueta: etiqueta.into(),
            x: 0.0,
            y: 0.0,
            definicion_id: None,
        }
    }

    fn cable(id: &str, origen: &str, destino: &str) -> CircuitoConexion {
        CircuitoConexion {
            id: id.into(),
            origen: origen.into(),
            puerto_origen: None,
            destino: destino.into(),
            puerto_destino: None,
        }
    }

    fn cable_puerto(id: &str, origen: &str, destino: &str, puerto: &str) -> CircuitoConexion {
        CircuitoConexion {
            id: id.into(),
            origen: origen.into(),
            puerto_origen: Some("out".into()),
            destino: destino.into(),
            puerto_destino: Some(puerto.into()),
        }
    }

    fn circuito_componente(tipo: &str, puertos_entrada: &[&str], puertos_salida: &[&str]) -> EsquemaCircuito {
        let mut nodos = vec![nodo("uut", tipo, tipo)];
        let mut conexiones = Vec::new();
        for puerto in puertos_entrada {
            nodos.push(nodo(puerto, "pin_in", puerto));
            conexiones.push(cable_puerto(&format!("{puerto}-uut"), puerto, "uut", puerto));
        }
        for puerto in puertos_salida {
            let id_salida = format!("out-{puerto}");
            nodos.push(nodo(&id_salida, "pin_out", &id_salida));
            conexiones.push(CircuitoConexion {
                id: format!("uut-{puerto}"),
                origen: "uut".into(),
                puerto_origen: Some((*puerto).into()),
                destino: id_salida,
                puerto_destino: Some("in".into()),
            });
        }
        EsquemaCircuito { nodos, conexiones, definiciones: vec![] }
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
            definiciones: vec![],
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
            definiciones: vec![],
        };
        let res = evaluar_circuito(&esquema, &HashMap::from([("in1".into(), false)])).unwrap();
        assert!(res.nodos["out1"]);

        let ciclo = EsquemaCircuito {
            nodos: vec![nodo("g1", "gate", "NOT #1"), nodo("g2", "gate", "OR #2")],
            conexiones: vec![cable("c1", "g1", "g2"), cable("c2", "g2", "g1")],
            definiciones: vec![],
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
            definiciones: vec![],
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

    #[test]
    fn sumador_completo_cubre_sus_ocho_combinaciones() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("a", "pin_in", "A"), nodo("b", "pin_in", "B"), nodo("ci", "pin_in", "Ci"), nodo("fa", "full_adder", "Sumador completo"), nodo("s", "pin_out", "S")],
            conexiones: vec![cable_puerto("a-fa", "a", "fa", "a"), cable_puerto("b-fa", "b", "fa", "b"), cable_puerto("ci-fa", "ci", "fa", "ci"), cable_puerto("fa-s", "fa", "s", "in")],
            definiciones: vec![],
        };
        for a in [false, true] {
            for b in [false, true] {
                for ci in [false, true] {
                    let entradas = HashMap::from([("a".into(), a), ("b".into(), b), ("ci".into(), ci)]);
                    let resultado = evaluar_circuito(&esquema, &entradas).unwrap();
                    let total = u8::from(a) + u8::from(b) + u8::from(ci);
                    assert_eq!(resultado.salidas["fa"]["s"], total & 1 == 1);
                    assert_eq!(resultado.salidas["fa"]["co"], total >= 2);
                }
            }
        }
    }

    #[test]
    fn semisumador_integrado_devuelve_suma_y_acarreo() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("a", "pin_in", "A"), nodo("b", "pin_in", "B"), nodo("ha", "half_adder", "Semisumador")],
            conexiones: vec![cable_puerto("a-ha", "a", "ha", "a"), cable_puerto("b-ha", "b", "ha", "b")],
            definiciones: vec![],
        };
        for a in [false, true] {
            for b in [false, true] {
                let resultado = evaluar_circuito(&esquema, &HashMap::from([("a".into(), a), ("b".into(), b)])).unwrap();
                assert_eq!(resultado.salidas["ha"]["s"], a ^ b);
                assert_eq!(resultado.salidas["ha"]["c"], a & b);
            }
        }
    }

    #[test]
    fn compuertas_ignoran_entradas_sin_cable_y_su_salida_se_puede_encadenar() {
        for (tipo, valor_esperado) in [
            ("gate_and", true), ("gate_or", true), ("gate_xor", true),
            ("gate_nand", false), ("gate_nor", false),
        ] {
            let esquema = EsquemaCircuito {
                nodos: vec![nodo("a", "pin_in", "A"), nodo("g", tipo, "G"), nodo("h", "gate_not", "NOT"), nodo("out", "pin_out", "OUT")],
                conexiones: vec![
                    cable_puerto("a-g", "a", "g", "in0"),
                    // La segunda entrada de G se deja sin cable, como permite Logisim.
                    cable_puerto("g-h", "g", "h", "in"),
                    cable_puerto("h-out", "h", "out", "in"),
                ],
                definiciones: vec![],
            };
            let resultado = evaluar_circuito(&esquema, &HashMap::from([("a".into(), true)])).unwrap();
            assert_eq!(resultado.nodos["out"], !valor_esperado, "salida incorrecta para {tipo}");
        }

        let sin_entradas = EsquemaCircuito {
            nodos: vec![nodo("g", "gate_and", "AND"), nodo("out", "pin_out", "OUT")],
            conexiones: vec![cable_puerto("g-out", "g", "out", "in")],
            definiciones: vec![],
        };
        assert!(evaluar_circuito(&sin_entradas, &HashMap::new()).is_err());

        let doble_cable = EsquemaCircuito {
            nodos: vec![nodo("a", "pin_in", "A"), nodo("b", "pin_in", "B"), nodo("g", "gate_and", "AND")],
            conexiones: vec![cable_puerto("a-g", "a", "g", "in0"), cable_puerto("b-g", "b", "g", "in0")],
            definiciones: vec![],
        };
        assert!(evaluar_circuito(&doble_cable, &HashMap::new()).is_err());
    }

    #[test]
    fn compuertas_binarias_cubren_sus_tablas_de_verdad() {
        for (tipo, operacion) in [
            ("gate_and", 0u8), ("gate_or", 1), ("gate_xor", 2),
            ("gate_nand", 3), ("gate_nor", 4),
        ] {
            let esquema = circuito_componente(tipo, &["in0", "in1"], &["out"]);
            for a in [false, true] { for b in [false, true] {
                let esperado = match operacion {
                    0 => a & b, 1 => a | b, 2 => a ^ b, 3 => !(a & b), _ => !(a | b),
                };
                let res = evaluar_circuito(&esquema, &HashMap::from([("in0".into(), a), ("in1".into(), b)])).unwrap();
                assert_eq!(res.salidas["uut"]["out"], esperado, "tabla incorrecta para {tipo}");
            }}
        }
        let not = circuito_componente("gate_not", &["in"], &["out"]);
        for input in [false, true] {
            let res = evaluar_circuito(&not, &HashMap::from([("in".into(), input)])).unwrap();
            assert_eq!(res.salidas["uut"]["out"], !input);
        }
    }

    #[test]
    fn mux_solo_exige_que_este_conectada_la_entrada_seleccionada() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("d0", "pin_in", "D0"), nodo("sel", "pin_in", "SEL"), nodo("mux", "mux2", "MUX"), nodo("out", "pin_out", "OUT")],
            conexiones: vec![
                cable_puerto("d0-mux", "d0", "mux", "d0"),
                cable_puerto("sel-mux", "sel", "mux", "sel"),
                cable_puerto("mux-out", "mux", "out", "in"),
            ],
            definiciones: vec![],
        };
        let resultado = evaluar_circuito(&esquema, &HashMap::from([("d0".into(), true), ("sel".into(), false)])).unwrap();
        assert!(resultado.nodos["out"]);
    }

    #[test]
    fn caja_negra_se_evalua_y_su_definicion_sobrevive_al_ron() {
        let circuito_interno = EsquemaCircuito {
            nodos: vec![nodo("entrada", "pin_in", "A"), nodo("not", "gate_not", "NOT"), nodo("salida", "pin_out", "Y")],
            conexiones: vec![
                cable_puerto("entrada-not", "entrada", "not", "in"),
                cable_puerto("not-salida", "not", "salida", "in"),
            ],
            definiciones: vec![],
        };
        let definicion = DefinicionCircuito {
            id: "inv".into(),
            nombre: "Inversor".into(),
            entradas: vec![PuertoCircuito { nombre: "A".into(), nodo_pin: "entrada".into() }],
            salidas: vec![PuertoCircuito { nombre: "Y".into(), nodo_pin: "salida".into() }],
            circuito: Box::new(circuito_interno),
        };
        let mut instancia = nodo("caja", "subcircuit", "Inversor");
        instancia.definicion_id = Some("inv".into());
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("x", "pin_in", "X"), instancia, nodo("y", "pin_out", "Y")],
            conexiones: vec![
                cable_puerto("x-caja", "x", "caja", "in0"),
                CircuitoConexion { id: "caja-y".into(), origen: "caja".into(), puerto_origen: Some("out0".into()), destino: "y".into(), puerto_destino: Some("in".into()) },
            ],
            definiciones: vec![definicion],
        };
        let resultado = evaluar_circuito(&esquema, &HashMap::from([("x".into(), true)])).unwrap();
        assert!(!resultado.nodos["y"]);

        let archivo = ArchivoSimulacion { circuito: Some(esquema), ..ArchivoSimulacion::default() };
        let ron = archivo.a_ron_formateado().unwrap();
        let reabierto = ArchivoSimulacion::desde_ron(&ron).unwrap();
        assert_eq!(reabierto.circuito.unwrap(), archivo.circuito.unwrap());
    }

    #[test]
    fn muxes_demuxes_y_decodificadores_cubren_sus_combinaciones() {
        let mux2 = circuito_componente("mux2", &["d0", "d1", "sel"], &["y"]);
        for d0 in [false, true] { for d1 in [false, true] { for sel in [false, true] {
            let entradas = HashMap::from([("d0".into(), d0), ("d1".into(), d1), ("sel".into(), sel)]);
            let res = evaluar_circuito(&mux2, &entradas).unwrap();
            assert_eq!(res.salidas["uut"]["y"], if sel { d1 } else { d0 });
        }}}

        let mux4 = circuito_componente("mux4", &["d0", "d1", "d2", "d3", "s1", "s0"], &["y"]);
        for valor in 0u8..16 { for sel in 0u8..4 {
            let mut entradas = HashMap::from([("s1".into(), sel & 2 != 0), ("s0".into(), sel & 1 != 0)]);
            for bit in 0..4 { entradas.insert(format!("d{bit}"), valor & (1 << bit) != 0); }
            let res = evaluar_circuito(&mux4, &entradas).unwrap();
            assert_eq!(res.salidas["uut"]["y"], valor & (1 << sel) != 0);
        }}

        let demux2 = circuito_componente("demux2", &["d", "sel"], &["y0", "y1"]);
        for d in [false, true] { for sel in [false, true] {
            let res = evaluar_circuito(&demux2, &HashMap::from([("d".into(), d), ("sel".into(), sel)])).unwrap();
            assert_eq!(res.salidas["uut"]["y0"], d && !sel);
            assert_eq!(res.salidas["uut"]["y1"], d && sel);
        }}

        let demux4 = circuito_componente("demux4", &["d", "s1", "s0"], &["y0", "y1", "y2", "y3"]);
        for d in [false, true] { for sel in 0u8..4 {
            let entradas = HashMap::from([("d".into(), d), ("s1".into(), sel & 2 != 0), ("s0".into(), sel & 1 != 0)]);
            let res = evaluar_circuito(&demux4, &entradas).unwrap();
            for i in 0u8..4 { assert_eq!(res.salidas["uut"][&format!("y{i}")], d && i == sel); }
        }}

        for (tipo, bits) in [("decoder2x4", 2usize), ("decoder3x8", 3usize)] {
            let inputs: Vec<String> = (0..bits).rev().map(|i| format!("a{i}")).collect();
            let outputs: Vec<String> = (0..(1usize << bits)).map(|i| format!("y{i}")).collect();
            let input_refs: Vec<&str> = inputs.iter().map(String::as_str).collect();
            let output_refs: Vec<&str> = outputs.iter().map(String::as_str).collect();
            let decoder = circuito_componente(tipo, &input_refs, &output_refs);
            for direccion in 0..(1usize << bits) {
                let entradas: HashMap<String, bool> = (0..bits).map(|i| (format!("a{i}"), direccion & (1 << i) != 0)).collect();
                let res = evaluar_circuito(&decoder, &entradas).unwrap();
                for i in 0..(1usize << bits) { assert_eq!(res.salidas["uut"][&format!("y{i}")], i == direccion); }
            }
        }
    }

    #[test]
    fn codificadores_normal_y_prioritario_aplican_su_regla_de_prioridad() {
        let entradas_puerto = ["x0", "x1", "x2", "x3"];
        let salidas = ["b1", "b0"];
        let normal = circuito_componente("encoder4x2", &entradas_puerto, &salidas);
        let priority = circuito_componente("encoder4x2-priority", &entradas_puerto, &salidas);
        for index in 0u8..4 {
            let entradas = HashMap::from([
                ("x0".into(), index == 0), ("x1".into(), index == 1),
                ("x2".into(), index == 2), ("x3".into(), index == 3),
            ]);
            let res = evaluar_circuito(&normal, &entradas).unwrap();
            assert_eq!(res.salidas["uut"]["b1"], index & 2 != 0);
            assert_eq!(res.salidas["uut"]["b0"], index & 1 != 0);
        }
        assert!(evaluar_circuito(&normal, &HashMap::from([("x0".into(), false), ("x1".into(), false), ("x2".into(), false), ("x3".into(), false)])).is_err());
        assert!(evaluar_circuito(&normal, &HashMap::from([("x0".into(), true), ("x1".into(), true), ("x2".into(), false), ("x3".into(), false)])).is_err());
        assert!(evaluar_circuito(&priority, &HashMap::from([("x0".into(), false), ("x1".into(), false), ("x2".into(), false), ("x3".into(), false)])).is_err());
        for mask in 1u8..16 {
            let entradas: HashMap<String, bool> = (0..4).map(|i| (format!("x{i}"), mask & (1 << i) != 0)).collect();
            let res = evaluar_circuito(&priority, &entradas).unwrap();
            let highest = 7 - mask.leading_zeros() as u8;
            assert_eq!(res.salidas["uut"]["b1"], highest & 2 != 0);
            assert_eq!(res.salidas["uut"]["b0"], highest & 1 != 0);
        }
    }

    #[test]
    fn sumador_restador_de_cuatro_bits_cubre_todas_las_entradas() {
        let mut nodos = vec![nodo("alu", "adder_subtractor4", "Sumador-restador")];
        let mut conexiones = Vec::new();
        for bit in 0..4 {
            let a = format!("a{bit}");
            let b = format!("b{bit}");
            nodos.push(nodo(&a, "pin_in", &a));
            nodos.push(nodo(&b, "pin_in", &b));
            conexiones.push(cable_puerto(&format!("{a}-alu"), &a, "alu", &a));
            conexiones.push(cable_puerto(&format!("{b}-alu"), &b, "alu", &b));
        }
        nodos.push(nodo("m", "pin_in", "M"));
        conexiones.push(cable_puerto("m-alu", "m", "alu", "m"));
        let esquema = EsquemaCircuito { nodos, conexiones, definiciones: vec![] };

        for a in 0u8..16 {
            for b in 0u8..16 {
                for resta in [false, true] {
                    let mut entradas = HashMap::from([("m".into(), resta)]);
                    for bit in 0..4 {
                        entradas.insert(format!("a{bit}"), a & (1 << bit) != 0);
                        entradas.insert(format!("b{bit}"), b & (1 << bit) != 0);
                    }
                    let resultado = evaluar_circuito(&esquema, &entradas).unwrap();
                    let esperado = if resta { a.wrapping_sub(b) & 0x0f } else { a + b & 0x0f };
                    let carry_esperado = if resta { a >= b } else { a + b > 15 };
                    for bit in 0..4 {
                        assert_eq!(resultado.salidas["alu"][&format!("s{bit}")], esperado & (1 << bit) != 0);
                    }
                    assert_eq!(resultado.salidas["alu"]["co"], carry_esperado);
                }
            }
        }
    }

    #[test]
    fn flip_flop_d_captura_solo_en_flanco_ascendente() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("d", "pin_in", "D"), nodo("clk", "clock", "CLK"), nodo("ff", "flipflop_d", "FF D")],
            conexiones: vec![cable_puerto("d-ff", "d", "ff", "d"), cable_puerto("clk-ff", "clk", "ff", "clk")],
            definiciones: vec![],
        };
        let mut entradas = HashMap::from([("d".into(), true), ("clk".into(), false)]);
        let inicial = evaluar_circuito_con_estado(&esquema, &entradas, &EstadoCircuito::new()).unwrap();
        assert!(!inicial.salidas["ff"]["q"]);

        entradas.insert("clk".into(), true);
        let capturado = evaluar_circuito_con_estado(&esquema, &entradas, &inicial.estado).unwrap();
        assert!(capturado.salidas["ff"]["q"]);

        entradas.insert("d".into(), false);
        let mientras_alto = evaluar_circuito_con_estado(&esquema, &entradas, &capturado.estado).unwrap();
        assert!(mientras_alto.salidas["ff"]["q"]);

        entradas.insert("clk".into(), false);
        let bajada = evaluar_circuito_con_estado(&esquema, &entradas, &mientras_alto.estado).unwrap();
        entradas.insert("clk".into(), true);
        let segunda_captura = evaluar_circuito_con_estado(&esquema, &entradas, &bajada.estado).unwrap();
        assert!(!segunda_captura.salidas["ff"]["q"]);
    }

    #[test]
    fn contador_sincronico_avanza_con_enable_y_enrolla_en_quince() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("clk", "clock", "CLK"), nodo("enable", "pin_in", "E"), nodo("cnt", "counter_sync4", "Contador")],
            conexiones: vec![cable_puerto("clk-cnt", "clk", "cnt", "clk"), cable_puerto("e-cnt", "enable", "cnt", "enable")],
            definiciones: vec![],
        };
        let mut entradas = HashMap::from([("clk".into(), false), ("enable".into(), false)]);
        let mut estado = EstadoCircuito::new();
        let detenido = evaluar_circuito_con_estado(&esquema, &entradas, &estado).unwrap();
        estado = detenido.estado;
        entradas.insert("enable".into(), true);
        for cuenta in 1u8..=16 {
            entradas.insert("clk".into(), false);
            let bajada = evaluar_circuito_con_estado(&esquema, &entradas, &estado).unwrap();
            estado = bajada.estado;
            entradas.insert("clk".into(), true);
            let subida = evaluar_circuito_con_estado(&esquema, &entradas, &estado).unwrap();
            estado = subida.estado;
            let esperado = cuenta & 0x0f;
            assert_eq!(bits_a_u8(&estado["cnt"][..4]), esperado);
        }
    }

    #[test]
    fn flip_flops_sr_jk_y_t_aplican_sus_tablas_en_flanco_ascendente() {
        let esquema = EsquemaCircuito {
            nodos: vec![
                nodo("s", "pin_in", "S"), nodo("r", "pin_in", "R"),
                nodo("j", "pin_in", "J"), nodo("k", "pin_in", "K"),
                nodo("t", "pin_in", "T"), nodo("clk", "clock", "CLK"),
                nodo("sr", "flipflop_sr", "FF SR"), nodo("jk", "flipflop_jk", "FF JK"),
                nodo("ff_t", "flipflop_t", "FF T"),
            ],
            conexiones: vec![
                cable_puerto("s-sr", "s", "sr", "s"), cable_puerto("r-sr", "r", "sr", "r"), cable_puerto("clk-sr", "clk", "sr", "clk"),
                cable_puerto("j-jk", "j", "jk", "j"), cable_puerto("k-jk", "k", "jk", "k"), cable_puerto("clk-jk", "clk", "jk", "clk"),
                cable_puerto("t-ff", "t", "ff_t", "t"), cable_puerto("clk-t", "clk", "ff_t", "clk"),
            ],
            definiciones: vec![],
        };
        let mut entradas = HashMap::from([
            ("s".into(), true), ("r".into(), false), ("j".into(), true),
            ("k".into(), false), ("t".into(), true), ("clk".into(), false),
        ]);
        let inicial = evaluar_circuito_con_estado(&esquema, &entradas, &EstadoCircuito::new()).unwrap();
        entradas.insert("clk".into(), true);
        let seteados = evaluar_circuito_con_estado(&esquema, &entradas, &inicial.estado).unwrap();
        assert!(seteados.salidas["sr"]["q"]);
        assert!(seteados.salidas["jk"]["q"]);
        assert!(seteados.salidas["ff_t"]["q"]);

        entradas.insert("clk".into(), false);
        let bajada = evaluar_circuito_con_estado(&esquema, &entradas, &seteados.estado).unwrap();
        entradas.insert("s".into(), false);
        entradas.insert("j".into(), true);
        entradas.insert("k".into(), true);
        let subida_preparada = evaluar_circuito_con_estado(&esquema, &entradas, &bajada.estado).unwrap();
        entradas.insert("clk".into(), true);
        let actualizados = evaluar_circuito_con_estado(&esquema, &entradas, &subida_preparada.estado).unwrap();
        assert!(actualizados.salidas["sr"]["q"]); // SR conserva si S=R=0.
        assert!(!actualizados.salidas["jk"]["q"]); // JK conmuta si J=K=1.
        assert!(!actualizados.salidas["ff_t"]["q"]); // T conmuta si T=1.

        entradas.insert("clk".into(), false);
        entradas.insert("s".into(), false);
        entradas.insert("r".into(), true);
        let bajada = evaluar_circuito_con_estado(&esquema, &entradas, &actualizados.estado).unwrap();
        entradas.insert("clk".into(), true);
        let reseteado = evaluar_circuito_con_estado(&esquema, &entradas, &bajada.estado).unwrap();
        assert!(!reseteado.salidas["sr"]["q"]);
        entradas.insert("clk".into(), false);
        entradas.insert("s".into(), true);
        let bajada = evaluar_circuito_con_estado(&esquema, &entradas, &reseteado.estado).unwrap();
        entradas.insert("clk".into(), true);
        let ambos_altos = evaluar_circuito_con_estado(&esquema, &entradas, &bajada.estado).unwrap();
        assert!(ambos_altos.salidas["sr"]["q"]); // El material del curso define S=R=1 como Q=1.
    }

    #[test]
    fn registro_con_carga_paralela_carga_en_flanco_y_luego_conserva() {
        let mut nodos = vec![nodo("reg", "register_load4", "Registro")];
        nodos.push(nodo("load", "pin_in", "Load"));
        nodos.push(nodo("clk", "clock", "CLK"));
        let mut conexiones = vec![
            cable_puerto("load-reg", "load", "reg", "load"),
            cable_puerto("clk-reg", "clk", "reg", "clk"),
        ];
        for bit in 0..4 {
            let id = format!("d{bit}");
            nodos.push(nodo(&id, "pin_in", &id));
            conexiones.push(cable_puerto(&format!("{id}-reg"), &id, "reg", &format!("e{bit}")));
        }
        let esquema = EsquemaCircuito { nodos, conexiones, definiciones: vec![] };
        let mut entradas = HashMap::from([
            ("load".into(), true), ("clk".into(), false),
            ("d0".into(), true), ("d1".into(), false), ("d2".into(), true), ("d3".into(), true),
        ]);
        let previo = evaluar_circuito_con_estado(&esquema, &entradas, &EstadoCircuito::new()).unwrap();
        entradas.insert("clk".into(), true);
        let cargado = evaluar_circuito_con_estado(&esquema, &entradas, &previo.estado).unwrap();
        assert_eq!(bits_a_u8(&cargado.estado["reg"][..4]), 0b1101);

        entradas.insert("clk".into(), false);
        let bajada = evaluar_circuito_con_estado(&esquema, &entradas, &cargado.estado).unwrap();
        entradas.insert("clk".into(), true);
        entradas.insert("load".into(), false);
        entradas.insert("d0".into(), false);
        let conservado = evaluar_circuito_con_estado(&esquema, &entradas, &bajada.estado).unwrap();
        assert_eq!(bits_a_u8(&conservado.estado["reg"][..4]), 0b1101);
    }

    #[test]
    fn latch_sr_nor_guarda_el_valor_y_rechaza_estado_prohibido() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("s", "pin_in", "S"), nodo("r", "pin_in", "R"), nodo("latch", "latch_sr_nor", "Latch")],
            conexiones: vec![cable_puerto("s-l", "s", "latch", "s"), cable_puerto("r-l", "r", "latch", "r")],
            definiciones: vec![],
        };
        let entradas = HashMap::from([("s".into(), true), ("r".into(), false)]);
        let seteado = evaluar_circuito_con_estado(&esquema, &entradas, &EstadoCircuito::new()).unwrap();
        assert!(seteado.salidas["latch"]["q"]);
        let entradas = HashMap::from([("s".into(), false), ("r".into(), false)]);
        let retenido = evaluar_circuito_con_estado(&esquema, &entradas, &seteado.estado).unwrap();
        assert!(retenido.salidas["latch"]["q"]);
        let prohibido = HashMap::from([("s".into(), true), ("r".into(), true)]);
        assert!(evaluar_circuito_con_estado(&esquema, &prohibido, &retenido.estado).is_err());
    }

    #[test]
    fn latch_sr_nand_usa_entradas_activas_bajas() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("s_n", "pin_in", "S̅"), nodo("r_n", "pin_in", "R̅"), nodo("latch", "latch_sr_nand", "Latch NAND")],
            conexiones: vec![cable_puerto("s-l", "s_n", "latch", "s_n"), cable_puerto("r-l", "r_n", "latch", "r_n")],
            definiciones: vec![],
        };
        let set = evaluar_circuito_con_estado(&esquema, &HashMap::from([("s_n".into(), true), ("r_n".into(), false)]), &EstadoCircuito::new()).unwrap();
        assert!(set.salidas["latch"]["q"]);
        let hold = evaluar_circuito_con_estado(&esquema, &HashMap::from([("s_n".into(), true), ("r_n".into(), true)]), &set.estado).unwrap();
        assert!(hold.salidas["latch"]["q"]);
        let reset = evaluar_circuito_con_estado(&esquema, &HashMap::from([("s_n".into(), false), ("r_n".into(), true)]), &hold.estado).unwrap();
        assert!(!reset.salidas["latch"]["q"]);
        let invalid = HashMap::from([("s_n".into(), false), ("r_n".into(), false)]);
        assert!(evaluar_circuito_con_estado(&esquema, &invalid, &reset.estado).is_err());
    }

    #[test]
    fn contador_asincrono_es_de_cuatro_bits_y_cuenta_en_flancos() {
        let esquema = EsquemaCircuito {
            nodos: vec![nodo("clk", "clock", "CLK"), nodo("cnt", "counter_async4", "Contador")],
            conexiones: vec![cable_puerto("clk-cnt", "clk", "cnt", "clk")],
            definiciones: vec![],
        };
        let mut entradas = HashMap::from([("clk".into(), false)]);
        let mut estado = EstadoCircuito::new();
        for esperado in 1u8..=16 {
            entradas.insert("clk".into(), true);
            let subida = evaluar_circuito_con_estado(&esquema, &entradas, &estado).unwrap();
            estado = subida.estado;
            assert_eq!(bits_a_u8(&estado["cnt"][..4]), esperado & 0x0f);
            entradas.insert("clk".into(), false);
            estado = evaluar_circuito_con_estado(&esquema, &entradas, &estado).unwrap().estado;
        }
    }

    #[test]
    fn registro_simple_carga_en_flanco_y_reset_activo_bajo_borra() {
        let mut nodos = vec![nodo("reg", "register4", "Registro"), nodo("reset_n", "pin_in", "Reset"), nodo("clk", "clock", "CLK")];
        let mut conexiones = vec![
            cable_puerto("reset-reg", "reset_n", "reg", "reset_n"),
            cable_puerto("clk-reg", "clk", "reg", "clk"),
        ];
        for bit in 0..4 {
            let id = format!("d{bit}");
            nodos.push(nodo(&id, "pin_in", &id));
            conexiones.push(cable_puerto(&format!("{id}-reg"), &id, "reg", &format!("e{bit}")));
        }
        let esquema = EsquemaCircuito { nodos, conexiones, definiciones: vec![] };
        let mut entradas = HashMap::from([
            ("reset_n".into(), true), ("clk".into(), false),
            ("d0".into(), true), ("d1".into(), true), ("d2".into(), false), ("d3".into(), true),
        ]);
        let antes = evaluar_circuito_con_estado(&esquema, &entradas, &EstadoCircuito::new()).unwrap();
        entradas.insert("clk".into(), true);
        let cargado = evaluar_circuito_con_estado(&esquema, &entradas, &antes.estado).unwrap();
        assert_eq!(bits_a_u8(&cargado.estado["reg"][..4]), 0b1011);
        entradas.insert("reset_n".into(), false);
        let reseteado = evaluar_circuito_con_estado(&esquema, &entradas, &cargado.estado).unwrap();
        assert_eq!(bits_a_u8(&reseteado.estado["reg"][..4]), 0);
    }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:20:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
