import { invoke } from '@tauri-apps/api/core'
import { isTauriRuntime } from './ipc'

export type BridgeStatus = {
  bridgeReady: boolean
  coreConnected: boolean
  message: string
}

export async function getBridgeStatus(): Promise<BridgeStatus> {
  if (!isTauriRuntime()) {
    return {
      bridgeReady: false,
      coreConnected: false,
      message: 'Modo navegador · ejecuta `cargo tauri dev` para conectar el núcleo',
    }
  }
  return invoke<BridgeStatus>('bridge_status')
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:32:00 -05:00
