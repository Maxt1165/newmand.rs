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

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct OpenedTextFile {
    path: String,
    name: String,
    contents: String,
}

#[cfg(target_os = "windows")]
mod win_file_dialog {
    use std::ffi::OsString;
    use std::os::windows::ffi::{OsStrExt, OsStringExt};
    use std::path::PathBuf;

    #[repr(C)]
    struct OpenFileNameW {
        l_struct_size: u32,
        hwnd_owner: *mut core::ffi::c_void,
        h_instance: *mut core::ffi::c_void,
        lpstr_filter: *const u16,
        lpstr_custom_filter: *mut u16,
        n_max_cust_filter: u32,
        n_filter_index: u32,
        lpstr_file: *mut u16,
        n_max_file: u32,
        lpstr_file_title: *mut u16,
        n_max_file_title: u32,
        lpstr_initial_dir: *const u16,
        lpstr_title: *const u16,
        flags: u32,
        n_file_offset: u16,
        n_file_extension: u16,
        lpstr_def_ext: *const u16,
        l_cust_data: usize,
        lpfn_hook: *mut core::ffi::c_void,
        lp_template_name: *const u16,
        pv_reserved: *mut core::ffi::c_void,
        dw_reserved: u32,
        flags_ex: u32,
    }

    const OFN_OVERWRITEPROMPT: u32 = 0x0000_0002;
    const OFN_NOCHANGEDIR: u32 = 0x0000_0008;
    const OFN_PATHMUSTEXIST: u32 = 0x0000_0800;
    const OFN_FILEMUSTEXIST: u32 = 0x0000_1000;
    const OFN_EXPLORER: u32 = 0x0008_0000;

    #[link(name = "comdlg32")]
    unsafe extern "system" {
        fn GetSaveFileNameW(lpofn: *mut OpenFileNameW) -> i32;
        fn GetOpenFileNameW(lpofn: *mut OpenFileNameW) -> i32;
    }

    fn to_wide_null(s: &str) -> Vec<u16> {
        OsString::from(s)
            .encode_wide()
            .chain(std::iter::once(0))
            .collect()
    }

    fn build_filter(filter_label: &str, ext: &str) -> Vec<u16> {
        let clean_ext = ext.trim_start_matches('.');
        let pattern = format!("*.{clean_ext}");
        let label = format!("{filter_label} ({pattern})");
        let mut out = Vec::new();
        out.extend(OsString::from(&label).encode_wide());
        out.push(0);
        out.extend(OsString::from(&pattern).encode_wide());
        out.push(0);
        out.extend(OsString::from("Todos los archivos (*.*)").encode_wide());
        out.push(0);
        out.extend(OsString::from("*.*").encode_wide());
        out.push(0);
        out.push(0);
        out
    }

    fn run_dialog(
        is_save: bool,
        default_name: Option<&str>,
        ext: &str,
        filter_label: &str,
    ) -> Option<PathBuf> {
        let mut file_buf = vec![0u16; 4096];
        if let Some(name) = default_name {
            let initial: Vec<u16> = OsString::from(name).encode_wide().collect();
            let copy_len = initial.len().min(file_buf.len() - 1);
            file_buf[..copy_len].copy_from_slice(&initial[..copy_len]);
        }

        let filter = build_filter(filter_label, ext);
        let title = to_wide_null(if is_save { "Guardar archivo" } else { "Abrir archivo" });
        let def_ext = to_wide_null(ext.trim_start_matches('.'));
        let flags = if is_save {
            OFN_EXPLORER | OFN_OVERWRITEPROMPT | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR
        } else {
            OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR
        };

        let mut ofn = OpenFileNameW {
            l_struct_size: std::mem::size_of::<OpenFileNameW>() as u32,
            hwnd_owner: core::ptr::null_mut(),
            h_instance: core::ptr::null_mut(),
            lpstr_filter: filter.as_ptr(),
            lpstr_custom_filter: core::ptr::null_mut(),
            n_max_cust_filter: 0,
            n_filter_index: 1,
            lpstr_file: file_buf.as_mut_ptr(),
            n_max_file: file_buf.len() as u32,
            lpstr_file_title: core::ptr::null_mut(),
            n_max_file_title: 0,
            lpstr_initial_dir: core::ptr::null(),
            lpstr_title: title.as_ptr(),
            flags,
            n_file_offset: 0,
            n_file_extension: 0,
            lpstr_def_ext: def_ext.as_ptr(),
            l_cust_data: 0,
            lpfn_hook: core::ptr::null_mut(),
            lp_template_name: core::ptr::null(),
            pv_reserved: core::ptr::null_mut(),
            dw_reserved: 0,
            flags_ex: 0,
        };

        let ok = unsafe {
            if is_save {
                GetSaveFileNameW(&mut ofn)
            } else {
                GetOpenFileNameW(&mut ofn)
            }
        };
        if ok == 0 {
            return None;
        }
        let end = file_buf.iter().position(|&c| c == 0).unwrap_or(file_buf.len());
        Some(PathBuf::from(OsString::from_wide(&file_buf[..end])))
    }

    pub fn save_file(default_name: &str, ext: &str, filter_label: &str) -> Option<PathBuf> {
        run_dialog(true, Some(default_name), ext, filter_label)
    }

    pub fn open_file(ext: &str, filter_label: &str) -> Option<PathBuf> {
        run_dialog(false, None, ext, filter_label)
    }
}

#[cfg(target_os = "linux")]
mod linux_file_dialog {
    use std::io::ErrorKind;
    use std::path::PathBuf;
    use std::process::Command;

    fn prefer_kdialog() -> bool {
        std::env::var("XDG_CURRENT_DESKTOP")
            .map(|v| v.to_ascii_uppercase().contains("KDE"))
            .unwrap_or(false)
    }

    fn run_tool(program: &str, args: &[String]) -> Result<Option<PathBuf>, ErrorKind> {
        let output = Command::new(program).args(args).output().map_err(|e| e.kind())?;
        if !output.status.success() {
            return Ok(None);
        }
        let raw = String::from_utf8_lossy(&output.stdout);
        let trimmed = raw.trim_end_matches(['\r', '\n']);
        if trimmed.is_empty() {
            Ok(None)
        } else {
            Ok(Some(PathBuf::from(trimmed)))
        }
    }

    fn run_with_fallback(
        kdialog_args: Vec<String>,
        zenity_args: Vec<String>,
    ) -> Result<Option<PathBuf>, String> {
        let order: [(&str, Vec<String>); 2] = if prefer_kdialog() {
            [("kdialog", kdialog_args), ("zenity", zenity_args)]
        } else {
            [("zenity", zenity_args), ("kdialog", kdialog_args)]
        };

        for (prog, args) in order {
            match run_tool(prog, &args) {
                Ok(res) => return Ok(res),
                Err(ErrorKind::NotFound) => continue,
                Err(kind) => {
                    return Err(format!("No se pudo ejecutar {prog}: {kind:?}"));
                }
            }
        }
        Err("NATIVE_DIALOG_UNAVAILABLE".into())
    }

    pub fn open_file(ext: &str, filter_label: &str) -> Result<Option<PathBuf>, String> {
        let clean = ext.trim_start_matches('.');
        let upper = clean.to_ascii_uppercase();
        let kdialog_args = vec![
            "--getopenfilename".into(),
            ".".into(),
            format!("{filter_label} (*.{clean} *.{upper})|Todos los archivos (*)"),
        ];
        let zenity_args = vec![
            "--file-selection".into(),
            "--title=Abrir archivo".into(),
            format!("--file-filter={filter_label} (*.{clean}) | *.{clean} *.{upper}"),
            "--file-filter=Todos los archivos | *".into(),
        ];
        run_with_fallback(kdialog_args, zenity_args)
    }

    pub fn save_file(
        default_name: &str,
        ext: &str,
        filter_label: &str,
    ) -> Result<Option<PathBuf>, String> {
        let clean = ext.trim_start_matches('.');
        let kdialog_args = vec![
            "--getsavefilename".into(),
            default_name.into(),
            format!("{filter_label} (*.{clean})|Todos los archivos (*)"),
        ];
        let zenity_args = vec![
            "--file-selection".into(),
            "--save".into(),
            "--confirm-overwrite".into(),
            "--title=Guardar archivo".into(),
            format!("--filename={default_name}"),
            format!("--file-filter={filter_label} (*.{clean}) | *.{clean}"),
            "--file-filter=Todos los archivos | *".into(),
        ];
        let chosen = run_with_fallback(kdialog_args, zenity_args)?;
        Ok(chosen.map(|mut path| {
            if path.extension().is_none() && !clean.is_empty() {
                path.set_extension(clean);
            }
            path
        }))
    }
}

fn leer_texto_con_respaldo(path: &std::path::Path) -> Result<String, String> {
    let bytes = std::fs::read(path)
        .map_err(|e| format!("No se pudo leer el archivo {}: {e}", path.display()))?;
    Ok(match String::from_utf8(bytes) {
        Ok(text) => text,
        Err(err) => err.into_bytes().into_iter().map(char::from).collect(),
    })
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
    estado: HashMap<String, Vec<bool>>,
) -> Result<ResultadoCircuito, ErrorNucleo> {
    newmand_core::evaluar_circuito_con_estado(&circuito, &entradas, &estado)
}

#[tauri::command]
async fn save_text_file_dialog(
    default_name: String,
    extension: String,
    filter_label: String,
    contents: String,
) -> Result<Option<String>, String> {
    #[cfg(target_os = "windows")]
    let chosen = tauri::async_runtime::spawn_blocking(move || {
        win_file_dialog::save_file(&default_name, &extension, &filter_label)
    })
    .await
    .map_err(|e| format!("No se pudo abrir el diálogo de guardado: {e}"))?;

    #[cfg(target_os = "linux")]
    let chosen = tauri::async_runtime::spawn_blocking(move || {
        linux_file_dialog::save_file(&default_name, &extension, &filter_label)
    })
    .await
    .map_err(|e| format!("No se pudo abrir el diálogo de guardado: {e}"))??;

    #[cfg(not(any(target_os = "windows", target_os = "linux")))]
    let chosen: Option<std::path::PathBuf> = {
        let _ = (default_name, extension, filter_label, contents);
        return Err("NATIVE_DIALOG_UNAVAILABLE".into());
    };

    let Some(path) = chosen else {
        return Ok(None);
    };
    std::fs::write(&path, contents.as_bytes())
        .map_err(|e| format!("No se pudo escribir el archivo {}: {e}", path.display()))?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

#[tauri::command]
async fn open_text_file_dialog(
    extension: String,
    filter_label: String,
) -> Result<Option<OpenedTextFile>, String> {
    #[cfg(target_os = "windows")]
    let chosen = tauri::async_runtime::spawn_blocking(move || {
        win_file_dialog::open_file(&extension, &filter_label)
    })
    .await
    .map_err(|e| format!("No se pudo abrir el explorador de archivos: {e}"))?;

    #[cfg(target_os = "linux")]
    let chosen = tauri::async_runtime::spawn_blocking(move || {
        linux_file_dialog::open_file(&extension, &filter_label)
    })
    .await
    .map_err(|e| format!("No se pudo abrir el explorador de archivos: {e}"))??;

    #[cfg(not(any(target_os = "windows", target_os = "linux")))]
    let chosen: Option<std::path::PathBuf> = {
        let _ = (extension, filter_label);
        return Err("NATIVE_DIALOG_UNAVAILABLE".into());
    };

    let Some(path) = chosen else {
        return Ok(None);
    };
    let contents = leer_texto_con_respaldo(&path)?;
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.to_string_lossy().into_owned());
    Ok(Some(OpenedTextFile {
        path: path.to_string_lossy().into_owned(),
        name,
        contents,
    }))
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
            save_text_file_dialog,
            open_text_file_dialog,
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
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:56:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:25:00 -05:00
