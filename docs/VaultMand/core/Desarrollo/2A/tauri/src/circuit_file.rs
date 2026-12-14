use std::collections::HashSet;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CircuitGraph {
    #[serde(default)]
    pub nodos: Vec<CircuitNode>,
    #[serde(default)]
    pub conexiones: Vec<CircuitConnection>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CircuitNode {
    pub id: String,
    pub tipo: String,
    pub etiqueta: String,
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CircuitConnection {
    pub id: String,
    pub origen: String,
    pub destino: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct CircuitFile {
    #[serde(default)]
    circuito: Option<CircuitGraph>,
    #[serde(rename = "estado_inicial")]
    _estado_inicial: InitialState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct InitialState {
    pc_inicial: u16,
    sp_inicial: u16,
    stack_limit: u16,
    memoria: Vec<(u16, u16)>,
}

impl Default for InitialState {
    fn default() -> Self {
        Self { pc_inicial: 0x100, sp_inicial: 0, stack_limit: 0xF00, memoria: Vec::new() }
    }
}

fn validate(graph: &CircuitGraph) -> Result<(), String> {
    let mut ids = HashSet::new();
    for node in &graph.nodos {
        if !ids.insert(node.id.as_str()) {
            return Err(format!("ID de nodo repetido: {}", node.id));
        }
    }
    for edge in &graph.conexiones {
        if !ids.contains(edge.origen.as_str()) || !ids.contains(edge.destino.as_str()) {
            return Err(format!("La conexión {} apunta a un nodo inexistente", edge.id));
        }
    }
    Ok(())
}

#[tauri::command]
pub fn parse_circuit_ron(contents: String) -> Result<CircuitGraph, String> {
    let file: CircuitFile = ron::from_str(&contents).map_err(|error| format!("RON inválido: {error}"))?;
    let graph = file.circuito.unwrap_or(CircuitGraph { nodos: Vec::new(), conexiones: Vec::new() });
    validate(&graph)?;
    Ok(graph)
}

#[tauri::command]
pub fn serialize_circuit_ron(graph: CircuitGraph) -> Result<String, String> {
    validate(&graph)?;
    let file = CircuitFile { circuito: Some(graph), _estado_inicial: InitialState::default() };
    ron::ser::to_string_pretty(&file, ron::ser::PrettyConfig::default())
        .map_err(|error| format!("No se pudo generar RON: {error}"))
}
