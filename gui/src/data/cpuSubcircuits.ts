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
  bus: 'Bus16bits',
  'bus8-0l': 'Bus8bits',
  'bus8-0h': 'Bus8bits',
  'bus8-1l': 'Bus8bits',
  'bus8-1h': 'Bus8bits',
  alu: 'ALU16bits',
  alu4: 'ALU4bits',
  alu1: 'ALU1bit',
  memory: 'RAM 4096 × 16',
  ar: 'AR · RegLCI12bits',
  pc: 'PC · RegLCI12bits',
  dr: 'DR · RegLCI16bits',
  ac: 'AC · RegLCI16bits',
  ir: 'IR · RegLCI16bits',
  tr: 'TR · RegLCI16bits',
  stack: 'SP · Reg12bits + Pila',
}

export function getSubcircuitLabel(id: CpuSubcircuitId): string {
  if (id.startsWith('modreg-')) return 'Reg 4bits'
  return STATIC_LABELS[id as Exclude<CpuSubcircuitId, `modreg-${RegKey}-${0 | 1 | 2 | 3}`>]
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:30:00 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:42:12 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:56:04 -05:00
