#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;

use serde::Serialize;
use tauri::State;

mod circuit_file;
use circuit_file::{parse_circuit_ron, serialize_circuit_ron};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct BridgeStatus {
    bridge_ready: bool,
    core_connected: bool,
    message: &'static str,
}

struct AppState(Mutex<BridgeStatus>);

#[tauri::command]
fn bridge_status(state: State<'_, AppState>) -> Result<BridgeStatus, String> {
    state.0.lock()
        .map(|status| status.clone())
        .map_err(|_| "No se pudo consultar el estado del puente".to_string())
}

fn main() {
    let status = BridgeStatus {
        bridge_ready: true,
        core_connected: false,
        message: "Tauri responde; el núcleo espera la fase 1B",
    };

    tauri::Builder::default()
        .manage(AppState(Mutex::new(status)))
        .invoke_handler(tauri::generate_handler![bridge_status, parse_circuit_ron, serialize_circuit_ron])
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar NewMand");
}
