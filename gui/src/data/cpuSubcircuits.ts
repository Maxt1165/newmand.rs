export type RegKey = 'ar' | 'pc' | 'dr' | 'ac' | 'ir' | 'tr' | 'stack'

export type CpuSubcircuitId =
  | 'control'
  | 'bus'
  | 'bus8-0l'
  | 'bus8-0h'
  | 'bus8-1l'
  | 'bus8-1h'
  | 'alu'
  | 'alu4'
  | 'alu1'
  | 'memory'
  | RegKey
  | `modreg-${RegKey}-${0 | 1 | 2 | 3}`

const STATIC_LABELS: Record<
  Exclude<CpuSubcircuitId, `modreg-${RegKey}-${0 | 1 | 2 | 3}`>,
  string
> = {
  control: 'UNDCTRL',
  bus: 'Bus16Bits',
  'bus8-0l': 'Bus8Bits',
  'bus8-0h': 'Bus8Bits',
  'bus8-1l': 'Bus8Bits',
  'bus8-1h': 'Bus8Bits',
  alu: 'ALU16Bits',
  alu4: 'ALU4bits',
  alu1: 'ALU1Bit',
  memory: 'RAM 4096 × 16',
  ar: 'AR · RegLCI12Bits',
  pc: 'PC · RegLCI12Bits',
  dr: 'DR · RegLCI16Bits',
  ac: 'AC · RegLCI16Bits',
  ir: 'IR · RegLCI16Bits',
  tr: 'TR · RegLCI16Bits',
  stack: 'SP · Reg12Bits + Pila',
}

export function getSubcircuitLabel(id: CpuSubcircuitId): string {
  if (id.startsWith('modreg-')) return 'Registro 4 bits'
  return STATIC_LABELS[id as Exclude<CpuSubcircuitId, `modreg-${RegKey}-${0 | 1 | 2 | 3}`>]
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:30:00 -05:00
