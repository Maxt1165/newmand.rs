import { invoke } from '@tauri-apps/api/core'

export type BridgeStatus = {
  bridgeReady: boolean
  coreConnected: boolean
  message: string
}

const insideTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export async function getBridgeStatus(): Promise<BridgeStatus> {
  if (!insideTauri) {
    return { bridgeReady: false, coreConnected: false, message: 'Navegador · Tauri todavía no conectado' }
  }
  return invoke<BridgeStatus>('bridge_status')
}
