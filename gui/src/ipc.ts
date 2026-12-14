import { invoke } from '@tauri-apps/api/core'
import type { EstadoSimulacion } from './types/EstadoSimulacion'

export type CircuitGraphDto = {
  nodos: Array<{ id: string; tipo: string; etiqueta: string; x: number; y: number }>
  conexiones: Array<{ id: string; origen: string; destino: string }>
}

export type LoadedCircuitResponse = {
  estado: EstadoSimulacion
  circuito: CircuitGraphDto | null
}

export type AckOutputResponse = {
  byte: number
  estado: EstadoSimulacion
}

export type ResultadoCircuito = {
  nodos: Record<string, boolean>
  cables: Record<string, boolean>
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
): Promise<ResultadoCircuito> {
  ensureTauri()
  return invoke<ResultadoCircuito>('evaluar_circuito', { circuito, entradas })
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:32:00 -05:00
