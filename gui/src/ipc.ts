import { invoke } from '@tauri-apps/api/core'
import type { EstadoSimulacion } from './types/EstadoSimulacion'

export type CircuitNodeDto = {
  id: string
  tipo: string
  etiqueta: string
  x: number
  y: number
  definicion_id?: string | null
}

export type CircuitConnectionDto = {
  id: string
  origen: string
  puerto_origen: string | null
  destino: string
  puerto_destino: string | null
}

export type CircuitPortDto = { nombre: string; nodo_pin: string }

export type CircuitDefinitionDto = {
  id: string
  nombre: string
  entradas: CircuitPortDto[]
  salidas: CircuitPortDto[]
  circuito: CircuitGraphDto
}

export type CircuitGraphDto = {
  nodos: CircuitNodeDto[]
  conexiones: CircuitConnectionDto[]
  definiciones?: CircuitDefinitionDto[]
}

export type LoadedCircuitResponse = {
  estado: EstadoSimulacion
  circuito: CircuitGraphDto | null
}

export type AckOutputResponse = {
  byte: number
  estado: EstadoSimulacion
}

export type ModoEntrada = 'asm' | 'hex'

export type EstandarCaso = 'mayusculas' | 'minusculas'

export type ErrorAsm =
  | { tipo: 'etiqueta_no_declarada'; linea: number; etiqueta: string }
  | { tipo: 'etiqueta_duplicada'; linea: number; etiqueta: string; linea_previa: number }
  | { tipo: 'instruccion_no_reconocida'; linea: number; token: string }
  | { tipo: 'instruccion_requiere_valor'; linea: number; instruccion: string }

export type AdvertenciaAsm =
  | { tipo: 'colision_memoria'; linea: number; direccion: number; linea_previa: number }
  | { tipo: 'invasion_zona_pila'; linea: number; direccion: number; stack_limit: number }
  | { tipo: 'desbordamiento_memoria'; linea: number; direccion: number }
  | { tipo: 'contenido_despues_de_end'; linea: number }

export type EstadisticasAsm = {
  irm: number
  irr: number
  ies: number
  irs: number
}

export type ProgramaCompilado = {
  pc_inicial: number
  memoria: Array<[number, number]>
  tabla_simbolos: Record<string, number>
  mapa_lineas: Record<string, number>
  advertencias: AdvertenciaAsm[]
  estadisticas: EstadisticasAsm
  codigo_normalizado: string | null
}

export type AssembleProgramResponse = {
  estado: EstadoSimulacion
  programa: ProgramaCompilado
}

export type AssembleCommandError =
  | { origen: 'asm'; error: ErrorAsm; mensaje: string }
  | { origen: 'nucleo'; error: unknown; mensaje: string }

export type ResultadoCircuito = {
  nodos: Record<string, boolean>
  cables: Record<string, boolean>
  salidas: Record<string, Record<string, boolean>>
  estado: Record<string, boolean[]>
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

function ensureTauri(): void {
  if (!isTauriRuntime()) {
    throw new Error('Esta operación requiere ejecutar la aplicación dentro de Tauri.')
  }
}

export async function getState(): Promise<EstadoSimulacion> {
  ensureTauri()
  return invoke<EstadoSimulacion>('get_state')
}

export async function stepClock(): Promise<EstadoSimulacion> {
  ensureTauri()
  return invoke<EstadoSimulacion>('step_clock')
}

export async function stepInstruction(): Promise<EstadoSimulacion> {
  ensureTauri()
  return invoke<EstadoSimulacion>('step_instruction')
}

export async function resetSimulation(): Promise<EstadoSimulacion> {
  ensureTauri()
  return invoke<EstadoSimulacion>('reset')
}

export async function importCbmmAsm(contents: string): Promise<string> {
  ensureTauri()
  return invoke<string>('import_cbmm_asm', { contents })
}

export async function checkProgram(
  source: string,
  modo: ModoEntrada = 'asm',
  estandarCaso: EstandarCaso = 'mayusculas',
): Promise<ProgramaCompilado> {
  ensureTauri()
  return invoke<ProgramaCompilado>('check_program', {
    source,
    modo,
    estandarCaso,
  })
}

export async function assembleProgram(
  source: string,
  modo: ModoEntrada = 'asm',
  estandarCaso: EstandarCaso = 'mayusculas',
): Promise<AssembleProgramResponse> {
  ensureTauri()
  return invoke<AssembleProgramResponse>('assemble_program', {
    source,
    modo,
    estandarCaso,
  })
}

export async function loadProgram(
  startAddr: number,
  words: number[],
  pcInicial?: number,
): Promise<EstadoSimulacion> {
  ensureTauri()
  return invoke<EstadoSimulacion>('load_program', {
    startAddr,
    words,
    pcInicial: pcInicial ?? null,
  })
}

export async function setInput(byte: number): Promise<EstadoSimulacion> {
  ensureTauri()
  return invoke<EstadoSimulacion>('set_input', { byte })
}

export async function ackOutput(): Promise<AckOutputResponse> {
  ensureTauri()
  return invoke<AckOutputResponse>('ack_output')
}

export async function loadCircuit(contents: string): Promise<LoadedCircuitResponse> {
  ensureTauri()
  return invoke<LoadedCircuitResponse>('load_circuit', { contents })
}

export async function loadExampleRon(
  name: '01_suma_basica' | '02_pila_subrutina',
): Promise<LoadedCircuitResponse> {
  ensureTauri()
  return invoke<LoadedCircuitResponse>('load_example_ron', { name })
}

export async function saveCircuit(circuito: CircuitGraphDto | null): Promise<string> {
  ensureTauri()
  return invoke<string>('save_circuit', { circuito })
}

export async function evaluarCircuito(
  circuito: CircuitGraphDto,
  entradas: Record<string, boolean>,
  estado: Record<string, boolean[]> = {},
): Promise<ResultadoCircuito> {
  ensureTauri()
  return invoke<ResultadoCircuito>('evaluar_circuito', { circuito, entradas, estado })
}

export type OpenedTextFile = {
  path: string
  name: string
  contents: string
}

export async function saveTextFileDialog(
  defaultName: string,
  extension: string,
  filterLabel: string,
  contents: string,
): Promise<string | null> {
  ensureTauri()
  return invoke<string | null>('save_text_file_dialog', {
    defaultName,
    extension,
    filterLabel,
    contents,
  })
}

export async function openTextFileDialog(
  extension: string,
  filterLabel: string,
): Promise<OpenedTextFile | null> {
  ensureTauri()
  return invoke<OpenedTextFile | null>('open_text_file_dialog', {
    extension,
    filterLabel,
  })
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:32:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:10:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:57:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:25:00 -05:00
