#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::{HashMap, HashSet};
use std::sync::Mutex;

use newmand_asm::{ConfigEnsamblador, ErrorAsm, EstandarCaso, ModoEntrada, ProgramaCompilado};
use newmand_core::{
    ArchivoSimulacion, Cpu, ErrorNucleo, EsquemaCircuito, EstadoInicial, EstadoSimulacion,
    RegisterControl, ResultadoCircuito,
};
use serde::Serialize;
use tauri::State;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct AssembleProgramResponse {
    estado: EstadoSimulacion,
    programa: ProgramaCompilado,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "origen", rename_all = "snake_case")]
enum AssembleCommandError {
    Asm { error: ErrorAsm, mensaje: String },
    Nucleo { error: ErrorNucleo, mensaje: String },
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct BridgeStatus {
    bridge_ready: bool,
    core_connected: bool,
    message: &'static str,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct AckOutputResponse {
    byte: u8,
    estado: EstadoSimulacion,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct LoadedCircuitResponse {
    estado: EstadoSimulacion,
    circuito: Option<EsquemaCircuito>,
}

struct SimulatorSession {
    cpu: Cpu,
    estado_inicial: EstadoInicial,
    circuito: Option<EsquemaCircuito>,
}

impl Default for SimulatorSession {
    fn default() -> Self {
        Self {
            cpu: Cpu::default(),
            estado_inicial: EstadoInicial::default(),
            circuito: None,
        }
    }
}

struct SimAppState(Mutex<SimulatorSession>);

fn bloquear_sesion<'a>(
    state: &'a State<'_, SimAppState>,
) -> Result<std::sync::MutexGuard<'a, SimulatorSession>, ErrorNucleo> {
    state.0.lock().map_err(|_| ErrorNucleo::ConflictoMemoria)
}

fn validar_circuito(graph: &EsquemaCircuito) -> Result<(), String> {
    let mut ids = HashSet::new();
    for node in &graph.nodos {
        if !ids.insert(node.id.as_str()) {
            return Err(format!("ID de nodo repetido: {}", node.id));
        }
    }
    for edge in &graph.conexiones {
        if !ids.contains(edge.origen.as_str()) || !ids.contains(edge.destino.as_str()) {
            return Err(format!(
                "La conexiÃ³n {} apunta a un nodo inexistente",
                edge.id
            ));
        }
    }
    Ok(())
}

fn construir_estado_inicial(session: &SimulatorSession) -> EstadoInicial {
    let mut memoria = Vec::new();
    for (dir, &val) in session.cpu.memory.palabras().iter().enumerate() {
        if val != 0 {
            memoria.push((dir as u16, val));
        }
    }
    EstadoInicial {
        pc_inicial: session.estado_inicial.pc_inicial,
        sp_inicial: session.cpu.stack.sp(),
        stack_limit: session.cpu.stack.limite_pila(),
        interrupt_mode: session.cpu.interrupt_mode,
        memoria,
    }
}

#[tauri::command]
fn bridge_status() -> BridgeStatus {
    BridgeStatus {
        bridge_ready: true,
        core_connected: true,
        message: "Tauri conectado a crates/core",
    }
}

#[tauri::command]
fn get_state(state: State<'_, SimAppState>) -> Result<EstadoSimulacion, ErrorNucleo> {
    let session = bloquear_sesion(&state)?;
    Ok(session.cpu.estado_actual())
}

#[tauri::command]
fn step_clock(state: State<'_, SimAppState>) -> Result<EstadoSimulacion, ErrorNucleo> {
    let mut session = bloquear_sesion(&state)?;
    session.cpu.paso_reloj()
}

#[tauri::command]
fn step_instruction(state: State<'_, SimAppState>) -> Result<EstadoSimulacion, ErrorNucleo> {
    let mut session = bloquear_sesion(&state)?;
    session.cpu.paso_instruccion()
}

#[tauri::command]
fn reset(state: State<'_, SimAppState>) -> Result<EstadoSimulacion, ErrorNucleo> {
    let mut session = bloquear_sesion(&state)?;
    let archivo = ArchivoSimulacion {
        circuito: session.circuito.clone(),
        estado_inicial: session.estado_inicial.clone(),
    };
    session.cpu = Cpu::desde_archivo(&archivo)?;
    Ok(session.cpu.estado_actual())
}

fn compilar_y_cargar_en_sesion(
    session: &mut SimulatorSession,
    source: &str,
    modo: ModoEntrada,
    estandar_caso: EstandarCaso,
) -> Result<AssembleProgramResponse, AssembleCommandError> {
    let stack_limit = session.cpu.stack.limite_pila();
    let config = ConfigEnsamblador {
        modo,
        stack_limit,
        estandar_caso,
    };

    let programa = newmand_asm::compilar(source, &config).map_err(|error| {
        let mensaje = error.to_string();
        AssembleCommandError::Asm { error, mensaje }
    })?;

    let estado_inicial = EstadoInicial {
        pc_inicial: programa.pc_inicial,
        sp_inicial: 0,
        stack_limit,
        interrupt_mode: session.cpu.interrupt_mode,
        memoria: programa.memoria.clone(),
    };
    let archivo = ArchivoSimulacion {
        circuito: session.circuito.clone(),
        estado_inicial: estado_inicial.clone(),
    };

    let cpu = Cpu::desde_archivo(&archivo).map_err(|error| {
        let mensaje = error.to_string();
        AssembleCommandError::Nucleo { error, mensaje }
    })?;
    let estado = cpu.estado_actual();

    session.cpu = cpu;
    session.estado_inicial = estado_inicial;

    Ok(AssembleProgramResponse { estado, programa })
}

#[tauri::command]
fn import_cbmm_asm(contents: String) -> String {
    newmand_asm::importar_rtf_cbmm(&contents)
}

#[tauri::command]
fn check_program(
    state: State<'_, SimAppState>,
    source: String,
    modo: Option<ModoEntrada>,
    estandar_caso: Option<EstandarCaso>,
) -> Result<ProgramaCompilado, AssembleCommandError> {
    let stack_limit = {
        let session = bloquear_sesion(&state).map_err(|error| {
            let mensaje = error.to_string();
            AssembleCommandError::Nucleo { error, mensaje }
        })?;
        session.cpu.stack.limite_pila()
    };

    let config = ConfigEnsamblador {
        modo: modo.unwrap_or_default(),
        stack_limit,
        estandar_caso: estandar_caso.unwrap_or_default(),
    };

    newmand_asm::compilar(&source, &config).map_err(|error| {
        let mensaje = error.to_string();
        AssembleCommandError::Asm { error, mensaje }
    })
}

#[tauri::command]
fn assemble_program(
    state: State<'_, SimAppState>,
    source: String,
    modo: Option<ModoEntrada>,
    estandar_caso: Option<EstandarCaso>,
) -> Result<AssembleProgramResponse, AssembleCommandError> {
    let mut session = bloquear_sesion(&state).map_err(|error| {
        let mensaje = error.to_string();
        AssembleCommandError::Nucleo { error, mensaje }
    })?;
    compilar_y_cargar_en_sesion(
        &mut session,
        &source,
        modo.unwrap_or_default(),
        estandar_caso.unwrap_or_default(),
    )
}

#[tauri::command]
fn load_program(
    state: State<'_, SimAppState>,
    start_addr: u16,
    words: Vec<u16>,
    pc_inicial: Option<u16>,
) -> Result<EstadoSimulacion, ErrorNucleo> {
    let mut session = bloquear_sesion(&state)?;
    session.cpu.cargar_palabras(start_addr, &words)?;
    if let Some(pc) = pc_inicial {
        session.cpu.registers.pc.aplicar(
            pc,
            RegisterControl {
                l: true,
                ..Default::default()
            },
        )?;
        session.estado_inicial.pc_inicial = pc;
    }
    session.estado_inicial.memoria = construir_estado_inicial(&session).memoria;
    Ok(session.cpu.estado_actual())
}

#[tauri::command]
fn set_input(state: State<'_, SimAppState>, byte: u8) -> Result<EstadoSimulacion, ErrorNucleo> {
    let mut session = bloquear_sesion(&state)?;
    session.cpu.cargar_entrada(byte)?;
    Ok(session.cpu.estado_actual())
}

#[tauri::command]
fn ack_output(state: State<'_, SimAppState>) -> Result<AckOutputResponse, ErrorNucleo> {
    let mut session = bloquear_sesion(&state)?;
    let byte = session.cpu.confirmar_salida();
    Ok(AckOutputResponse {
        byte,
        estado: session.cpu.estado_actual(),
    })
}

fn cargar_circuito_texto(
    state: &State<'_, SimAppState>,
    contents: &str,
) -> Result<LoadedCircuitResponse, String> {
    let archivo = ArchivoSimulacion::desde_ron(contents)
        .map_err(|err| format!("RON invÃ¡lido: {err}"))?;
    if let Some(ref graph) = archivo.circuito {
        validar_circuito(graph)?;
    }
    let cpu = Cpu::desde_archivo(&archivo).map_err(|err| err.to_string())?;
    let estado = cpu.estado_actual();
    let circuito = archivo.circuito.clone();

    let mut session = state
        .0
        .lock()
        .map_err(|_| "No se pudo bloquear el estado del simulador".to_string())?;
    session.cpu = cpu;
    session.estado_inicial = archivo.estado_inicial;
    session.circuito = circuito.clone();

    Ok(LoadedCircuitResponse { estado, circuito })
}

#[tauri::command]
fn load_circuit(
    state: State<'_, SimAppState>,
    contents: String,
) -> Result<LoadedCircuitResponse, String> {
    cargar_circuito_texto(&state, &contents)
}

#[tauri::command]
fn load_example_ron(
    state: State<'_, SimAppState>,
    name: String,
) -> Result<LoadedCircuitResponse, String> {
    let contents = match name.as_str() {
        "01_suma_basica" => include_str!("../../examples/01_suma_basica.ron"),
        "02_pila_subrutina" => include_str!("../../examples/02_pila_subrutina.ron"),
        _ => return Err(format!("Ejemplo no reconocido: {name}")),
    };
    cargar_circuito_texto(&state, contents)
}

#[tauri::command]
fn save_circuit(
    state: State<'_, SimAppState>,
    circuito: Option<EsquemaCircuito>,
) -> Result<String, String> {
    if let Some(ref graph) = circuito {
        validar_circuito(graph)?;
    }

    let mut session = state
        .0
        .lock()
        .map_err(|_| "No se pudo bloquear el estado del simulador".to_string())?;

    let circuito_final = circuito.or_else(|| session.circuito.clone());
    session.circuito = circuito_final.clone();

    let archivo = ArchivoSimulacion {
        circuito: circuito_final,
        estado_inicial: construir_estado_inicial(&session),
    };
    archivo
        .a_ron_formateado()
        .map_err(|err| format!("No se pudo serializar RON: {err}"))
}

#[tauri::command]
fn evaluar_circuito(
    circuito: EsquemaCircuito,
    entradas: HashMap<String, bool>,
    estado: newmand_core::EstadoCircuito,
) -> Result<ResultadoCircuito, ErrorNucleo> {
    newmand_core::evaluar_circuito_con_estado(&circuito, &entradas, &estado)
}

fn main() {
    tauri::Builder::default()
        .manage(SimAppState(Mutex::new(SimulatorSession::default())))
        .invoke_handler(tauri::generate_handler![
            bridge_status,
            get_state,
            step_clock,
            step_instruction,
            reset,
            import_cbmm_asm,
            check_program,
            assemble_program,
            load_program,
            set_input,
            ack_output,
            load_circuit,
            load_example_ron,
            save_circuit,
            evaluar_circuito,
        ])
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar NewMand");
}

#[cfg(test)]
mod tests {
    use super::*;
    use newmand_core::{CircuitoConexion, CircuitoNodo};

    #[test]
    fn validate_circuit_rejects_duplicate_ids_and_missing_endpoints() {
        let dup = EsquemaCircuito {
            nodos: vec![
                CircuitoNodo {
                    id: "pc".into(),
                    tipo: "register".into(),
                    etiqueta: "PC".into(),
                    x: 10.0,
                    y: 20.0,
                    definicion_id: None,
                },
                CircuitoNodo {
                    id: "pc".into(),
                    tipo: "register".into(),
                    etiqueta: "PC2".into(),
                    x: 30.0,
                    y: 40.0,
                    definicion_id: None,
                },
            ],
            conexiones: vec![],
            definiciones: vec![],
        };
        assert!(validar_circuito(&dup).is_err());

        let broken = EsquemaCircuito {
            nodos: vec![CircuitoNodo {
                id: "pc".into(),
                tipo: "register".into(),
                etiqueta: "PC".into(),
                x: 10.0,
                y: 20.0,
                definicion_id: None,
            }],
            conexiones: vec![CircuitoConexion {
                id: "e1".into(),
                origen: "pc".into(),
                puerto_origen: None,
                destino: "inexistente".into(),
                puerto_destino: None,
            }],
            definiciones: vec![],
        };
        assert!(validar_circuito(&broken).is_err());
    }

    #[test]
    fn ron_roundtrip_with_archivo_simulacion_preserves_circuit_and_state() {
        let mut session = SimulatorSession::default();
        session.cpu.cargar_palabras(0x000, &[0x2010, 0x7001]).unwrap();
        let graph = EsquemaCircuito {
            nodos: vec![CircuitoNodo {
                id: "pc".into(),
                tipo: "register".into(),
                etiqueta: "PC".into(),
                x: 55.0,
                y: 70.0,
                definicion_id: None,
            }],
            conexiones: vec![],
            definiciones: vec![],
        };
        validar_circuito(&graph).unwrap();

        let archivo = ArchivoSimulacion {
            circuito: Some(graph),
            estado_inicial: construir_estado_inicial(&session),
        };
        let raw = archivo.a_ron_formateado().unwrap();
        let parsed = ArchivoSimulacion::desde_ron(&raw).unwrap();
        assert_eq!(parsed.circuito.unwrap().nodos.len(), 1);
        assert_eq!(parsed.estado_inicial.memoria, vec![(0x000, 0x2010), (0x001, 0x7001)]);
    }

    #[test]
    fn embedded_examples_parse_and_instantiate_cpu() {
        for raw in [
            include_str!("../../examples/01_suma_basica.ron"),
            include_str!("../../examples/02_pila_subrutina.ron"),
        ] {
            let archivo = ArchivoSimulacion::desde_ron(raw).unwrap();
            let cpu = Cpu::desde_archivo(&archivo).unwrap();
            assert!(cpu.flags.h.0);
        }
    }
    #[test]
    fn assemble_program_compiles_and_loads_cpu_state() {
        let mut session = SimulatorSession::default();
        let src = "\torg 10\nini,\tlda val\n\thlt\nval,\tdec 7\n";
        let resp = compilar_y_cargar_en_sesion(
            &mut session,
            src,
            ModoEntrada::Asm,
            EstandarCaso::Mayusculas,
        )
        .unwrap();

        assert_eq!(resp.programa.pc_inicial, 0x010);
        assert_eq!(resp.estado.pc, 0x010);
        assert_eq!(resp.estado.memoria[0x010], 0x2012);
        assert_eq!(resp.estado.memoria[0x011], 0x7001);
        assert_eq!(resp.estado.memoria[0x012], 7);
    }
}

// AutorÃ­a de diseÃ±o: Ariana Martinez | Responsable: Lesly MuÃ±oz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:32:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:10:00 -05:00
