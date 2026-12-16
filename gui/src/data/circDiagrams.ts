import pcCircXml from './circ/PC.circ?raw'
import undCtrlCircXml from './circ/UndCtrl.circ?raw'
import aluCircXml from './circ/ALU.circ?raw'
import busCircXml from './circ/Bus.circ?raw'
import registrosCircXml from './circ/Registros.circ?raw'
import {
  evaluateCircDiagram,
  parseLogisimCircXml,
  ptKey,
  type CircComponent,
  type CircDiagram,
  type CircEvalOverrides,
} from '../lib/logisimCirc'
import type { CpuSubcircuitId } from './cpuSubcircuits'
import type { EstadoSimulacion } from '../types/EstadoSimulacion'

const diagramCache = new Map<string, CircDiagram>()

function getCachedDiagram(key: string, xml: string, circuitName: string): CircDiagram {
  let d = diagramCache.get(key)
  if (!d) {
    d = parseLogisimCircXml(xml, circuitName)
    diagramCache.set(key, d)
  }
  return d
}

function hex(val: number, digits: number): string {
  return `${(val & ((1 << (digits * 4)) - 1)).toString(16).toUpperCase().padStart(digits, '0')}h`
}

function decodeMnemonic(ir: number): string {
  const op = (ir >> 12) & 0x7
  const ind = (ir >> 15) & 1
  if (op < 7) {
    const names = ['AND', 'ADD', 'LDA', 'STA', 'BUN', 'BSA', 'ISZ']
    return `${names[op]}${ind ? ' I' : ''}`
  }
  if (!ind) {
    if (ir === 0x7800) return 'CLA'
    if (ir === 0x7400) return 'CLE'
    if (ir === 0x7200) return 'CMA'
    if (ir === 0x7100) return 'CME'
    if (ir === 0x7080) return 'CIR'
    if (ir === 0x7040) return 'CIL'
    if (ir === 0x7020) return 'INC'
    if (ir === 0x7001) return 'HLT'
    return 'RRI'
  }
  return 'I/O'
}

export type CircViewSpec = {
  diagram: CircDiagram
  overrides: CircEvalOverrides
  /** Si es true, las entradas del diagrama son de solo lectura (ej. Bus) */
  readOnlyInputs?: boolean
  /** Resuelve a qué subcircuito navegar al hacer clic en un bloque/RAM */
  resolveNavigation: (comp: CircComponent) => CpuSubcircuitId | null
}

export type UserCircInputs = {
  toggles: Record<string, number>
  clkPulseCount: number
  resetActive: boolean
}

export function getCircViewSpec(
  viewId: 'pc-root' | CpuSubcircuitId,
  state: EstadoSimulacion | null,
  userInputs: UserCircInputs,
): CircViewSpec | null {
  if (viewId === 'memory') return null

  const ir = (state?.ir ?? 0) & 0xffff
  const scBase = (state?.sc ?? 0) & 0xf
  const effectiveSc = userInputs.resetActive ? 0 : (scBase + userInputs.clkPulseCount) & 0xf
  const ar = (state?.ar ?? 0) & 0xfff
  const pc = (state?.pc ?? 0) & 0xfff
  const dr = (state?.dr ?? 0) & 0xffff
  const ac = (state?.ac ?? 0) & 0xffff
  const tr = (state?.tr ?? 0) & 0xffff
  const sp = (state?.sp ?? 0) & 0xfff
  const busSel = (state?.bus_sel ?? 0) & 0x7
  const busVal = (state?.bus_val ?? 0) & 0xffff
  const clkVal = userInputs.toggles['clk'] ?? 0

  // 1. Computadora -> General (PC.circ)
  if (viewId === 'pc-root') {
    let diagram = diagramCache.get('pc-main-t7')
    if (!diagram) {
      const base = parseLogisimCircXml(pcCircXml, 'main')
      const components = base.components.map((c) =>
        c.kind === 'Splitter' && c.x === 30 && c.y === 210
          ? { ...c, x: 10, fanout: 8, incoming: 8 }
          : c,
      )
      components.push(
        { id: 'led-t6-110-150', kind: 'LED', x: 110, y: 150, label: 'T6' },
        { id: 'led-t7-110-170', kind: 'LED', x: 110, y: 170, label: 'T7' },
      )
      const baseWires = base.wires.filter(
        ([x1, y1, x2, y2]) =>
          !(x1 === 30 && y1 === 210 && x2 === 30 && y2 === 340) &&
          !(x1 === 30 && y1 === 340 && x2 === 70 && y2 === 340),
      )
      const wires = [
        ...baseWires,
        [10, 210, 10, 340] as const,
        [10, 340, 70, 340] as const,
        [30, 150, 30, 190] as const,
        [30, 150, 110, 150] as const,
        [20, 170, 20, 190] as const,
        [20, 170, 110, 170] as const,
      ]
      diagram = { ...base, components, wires }
      diagramCache.set('pc-main-t7', diagram)
    }
    const ucDiagram = getCachedDiagram('uc', undCtrlCircXml, 'UC')
    const ucEval = evaluateCircDiagram(ucDiagram, {
      inputs: {
        '110,190': ir,
        '170,550': effectiveSc,
        '150,640': clkVal,
        '380,680': userInputs.resetActive ? 1 : 0,
      },
      powered: true,
    })

    const ucPin = (x: number, y: number) => ucEval.pointValues.get(ptKey(x, y))?.value ?? 0
    const sVal = (state?.ciclos_totales ?? 0) > 0 ? busSel : ucPin(990, 130)
    const tBits = 1 << (effectiveSc % 8)
    const memOut = busSel === 7 ? busVal : 0

    const forcedPoints = [
      // Salidas de UC en PC.circ
      { x: 70, y: 340, value: tBits, width: 8 },
      { x: 100, y: 260, value: sVal, width: 3 },
      { x: 100, y: 270, value: state?.mem_read ? 1 : ucPin(900, 240), width: 1 },
      { x: 100, y: 280, value: state?.mem_write ? 1 : ucPin(900, 270), width: 1 },
      { x: 100, y: 290, value: ucPin(900, 310), width: 1 }, // AR_L
      { x: 100, y: 300, value: ucPin(900, 340), width: 1 }, // PC_L
      { x: 100, y: 310, value: ucPin(900, 370), width: 1 }, // PC_I
      { x: 100, y: 320, value: ucPin(900, 400), width: 1 }, // IR_L
      { x: 100, y: 330, value: ucPin(900, 430), width: 1 }, // DR_L
      { x: 100, y: 340, value: ucPin(900, 470), width: 1 }, // AC_L
      { x: 100, y: 350, value: ucPin(900, 510), width: 1 }, // AC_I
      { x: 100, y: 360, value: ucPin(900, 540), width: 1 }, // AC_C
      { x: 100, y: 370, value: ucPin(900, 570), width: 1 }, // ALU_A
      { x: 100, y: 380, value: ucPin(900, 600), width: 1 }, // ALU_S
      { x: 100, y: 390, value: ucPin(900, 630), width: 1 }, // ALU_T
      { x: 100, y: 400, value: ucPin(900, 660), width: 1 }, // ALU_N
      // Salidas de registros, ALU, Bus y RAM
      { x: 500, y: 260, value: ar, width: 12 },
      { x: 500, y: 350, value: pc, width: 12 },
      { x: 500, y: 440, value: dr, width: 16 },
      { x: 500, y: 540, value: ac, width: 16 },
      { x: 500, y: 650, value: ir, width: 16 },
      { x: 410, y: 540, value: ac, width: 16 },
      { x: 770, y: 150, value: busVal, width: 16 },
      { x: 590, y: 130, value: memOut, width: 16 },
    ]

    const subcircuitLabels: Record<string, string> = {
      '870,620': decodeMnemonic(ir),
    }

    return {
      diagram,
      overrides: {
        inputs: {
          '120,450': userInputs.resetActive ? 1 : 0,
          '870,700': clkVal,
          '350,380': userInputs.toggles['350,380'] ?? 0,
          '350,420': userInputs.toggles['350,420'] ?? 0,
        },
        forcedPoints,
        subcircuitLabels,
        powered: true,
      },
      resolveNavigation: (comp) => {
        if (comp.kind === 'RAM') return 'memory'
        if (comp.kind !== 'Subcircuit') return null
        if (comp.subcircuitName === 'UC') return 'control'
        if (comp.subcircuitName === 'ALU16Bits') return 'alu'
        if (comp.subcircuitName === 'Bus16Bits') return 'bus'
        if (comp.label === 'AR_12') return 'ar'
        if (comp.label === 'PC_12') return 'pc'
        if (comp.label === 'DR_16') return 'dr'
        if (comp.label === 'AC_16') return 'ac'
        if (comp.label === 'IR_16') return 'ir'
        return null
      },
    }
  }

  // 2. UNDCTRL (UndCtrl.circ -> UC)
  if (viewId === 'control') {
    const diagram = getCachedDiagram('uc', undCtrlCircXml, 'UC')
    return {
      diagram,
      overrides: {
        inputs: {
          '110,190': ir,
          '170,550': effectiveSc,
          '150,640': clkVal,
          '380,680': userInputs.resetActive ? 1 : 0,
        },
        powered: true,
      },
      resolveNavigation: () => null,
    }
  }

  // 3. ALU Jerarquía: ALU16Bits -> ModALU4Bits -> ALU1Bit
  if (viewId === 'alu' || viewId === 'alu4' || viewId === 'alu1') {
    const op = (ir >> 12) & 0x7
    const defaultA = op === 0 && effectiveSc === 5 ? 1 : 0
    const defaultS = op === 1 && effectiveSc === 5 ? 1 : 0
    const defaultT = op === 2 && effectiveSc === 5 ? 1 : 0
    const defaultN = ir === 0x7200 && effectiveSc === 3 ? 1 : 0
    const ctlA = userInputs.toggles['alu-A'] ?? defaultA
    const ctlS = userInputs.toggles['alu-S'] ?? defaultS
    const ctlT = userInputs.toggles['alu-T'] ?? defaultT
    const ctlN = userInputs.toggles['alu-N'] ?? defaultN

    const computeAlu16 = () => {
      if (ctlA) return ac & dr
      if (ctlS) return (ac + dr) & 0xffff
      if (ctlT) return dr
      if (ctlN) return (~ac) & 0xffff
      return 0
    }

    if (viewId === 'alu') {
      const diagram = getCachedDiagram('alu16', aluCircXml, 'ALU16Bits')
      const res = computeAlu16()
      const forcedPoints: NonNullable<CircEvalOverrides['forcedPoints']> = []
      const yBases = [90, 240, 390, 540]
      yBases.forEach((yb, nibble) => {
        for (let b = 0; b < 4; b++) {
          const bit = (res >> (nibble * 4 + b)) & 1
          forcedPoints.push({ x: 570, y: yb + b * 10, value: bit, width: 1 })
        }
      })
      return {
        diagram,
        overrides: {
          inputs: {
            '110,200': ac,
            '120,530': dr,
            '430,680': ctlA,
            '450,680': ctlS,
            '470,680': ctlT,
            '490,680': ctlN,
          },
          forcedPoints,
          subcircuitLabels: {
            '570,90': 'b3..0',
            '570,240': 'b7..4',
            '570,390': 'b11..8',
            '570,540': 'b15..12',
          },
          powered: true,
        },
        resolveNavigation: (comp) => (comp.subcircuitName === 'ModALU4Bits' ? 'alu4' : null),
      }
    }

    if (viewId === 'alu4') {
      const diagram = getCachedDiagram('alu4', aluCircXml, 'ModALU4Bits')
      return {
        diagram,
        overrides: {
          inputs: {
            '70,110': userInputs.toggles['70,110'] ?? (ac & 1),
            '70,140': userInputs.toggles['70,140'] ?? ((ac >> 1) & 1),
            '70,170': userInputs.toggles['70,170'] ?? ((ac >> 2) & 1),
            '70,200': userInputs.toggles['70,200'] ?? ((ac >> 3) & 1),
            '70,710': userInputs.toggles['70,710'] ?? (dr & 1),
            '70,740': userInputs.toggles['70,740'] ?? ((dr >> 1) & 1),
            '70,770': userInputs.toggles['70,770'] ?? ((dr >> 2) & 1),
            '70,800': userInputs.toggles['70,800'] ?? ((dr >> 3) & 1),
            '180,830': userInputs.toggles['180,830'] ?? ctlA,
            '210,830': userInputs.toggles['210,830'] ?? ctlS,
            '240,830': userInputs.toggles['240,830'] ?? ctlT,
            '270,830': userInputs.toggles['270,830'] ?? ctlN,
            '330,90': userInputs.toggles['330,90'] ?? 0,
          },
          powered: true,
        },
        resolveNavigation: () => null,
      }
    }

    const diagram = getCachedDiagram('alu1', aluCircXml, 'ALU1Bit')
    return {
      diagram,
      overrides: {
        inputs: {
          '70,110': userInputs.toggles['70,110'] ?? (ac & 1),
          '70,250': userInputs.toggles['70,250'] ?? (dr & 1),
          '180,380': userInputs.toggles['180,380'] ?? ctlA,
          '210,380': userInputs.toggles['210,380'] ?? ctlS,
          '240,380': userInputs.toggles['240,380'] ?? ctlT,
          '270,380': userInputs.toggles['270,380'] ?? ctlN,
          '330,90': userInputs.toggles['330,90'] ?? 0,
        },
        powered: true,
      },
      resolveNavigation: () => null,
    }
  }

  // 4. Bus Jerarquía: Bus16Bits -> Bus8Bits
  if (viewId === 'bus' || viewId.startsWith('bus8-')) {
    const ch = [0, ar, pc, dr, ac, ir, tr, busSel === 7 ? busVal : 0]
    const selLow = busSel & 0x3
    if (viewId === 'bus') {
      const diagram = getCachedDiagram('bus16', busCircXml, 'Bus16Bits')
      const low03 = ch[selLow] & 0xff
      const high03 = (ch[selLow] >> 8) & 0xff
      const low47 = ch[4 + selLow] & 0xff
      const high47 = (ch[4 + selLow] >> 8) & 0xff
      return {
        diagram,
        overrides: {
          inputs: {
            '150,140': ch[0],
            '150,200': ch[1],
            '150,260': ch[2],
            '150,320': ch[3],
            '150,380': ch[4],
            '150,440': ch[5],
            '150,500': ch[6],
            '150,560': ch[7],
            '330,40': busSel,
          },
          forcedPoints: [
            { x: 420, y: 140, value: low03, width: 8 },
            { x: 420, y: 280, value: high03, width: 8 },
            { x: 420, y: 410, value: low47, width: 8 },
            { x: 420, y: 550, value: high47, width: 8 },
          ],
          subcircuitLabels: {
            '420,140': hex(low03, 2),
            '420,280': hex(high03, 2),
            '420,410': hex(low47, 2),
            '420,550': hex(high47, 2),
          },
          powered: true,
        },
        readOnlyInputs: true,
        resolveNavigation: (comp) => (comp.subcircuitName === 'Bus8Bits' ? 'bus8-0l' : null),
      }
    }

    const diagram = getCachedDiagram('bus8', busCircXml, 'Bus8Bits')
    const group = viewId === 'bus8-1l' || viewId === 'bus8-1h' ? 4 : 0
    const shift = viewId === 'bus8-0h' || viewId === 'bus8-1h' ? 8 : 0
    return {
      diagram,
      overrides: {
        inputs: {
          '140,80': (ch[group + 0] >> shift) & 0xff,
          '140,260': (ch[group + 1] >> shift) & 0xff,
          '140,440': (ch[group + 2] >> shift) & 0xff,
          '140,630': (ch[group + 3] >> shift) & 0xff,
          '420,750': selLow,
        },
        powered: true,
      },
      readOnlyInputs: true,
      resolveNavigation: () => null,
    }
  }

  // 5. Registros Jerarquía: RegLCI12Bits / RegLCI16Bits -> ModReg4Bits (ilustrativo)
  if (viewId.startsWith('modreg-')) {
    const diagram = getCachedDiagram('modreg4', registrosCircXml, 'ModReg4Bits')
    const d0 = userInputs.toggles['80,140'] ?? 0
    const d1 = userInputs.toggles['80,280'] ?? 0
    const d2 = userInputs.toggles['80,420'] ?? 0
    const d3 = userInputs.toggles['80,560'] ?? 0
    const clr = userInputs.toggles['190,680'] ?? 0
    const ld = userInputs.toggles['250,680'] ?? 0
    const q0 = clr ? 0 : ld ? d0 : 0
    const q1 = clr ? 0 : ld ? d1 : 0
    const q2 = clr ? 0 : ld ? d2 : 0
    const q3 = clr ? 0 : ld ? d3 : 0
    return {
      diagram,
      overrides: {
        inputs: {
          '80,140': d0,
          '80,280': d1,
          '80,420': d2,
          '80,560': d3,
          '190,680': clr, // clear
          '250,680': ld, // load
          '350,680': userInputs.toggles['350,680'] ?? 0, // x (inc)
          '470,680': clkVal,
          '530,150': q0,
          '530,290': q1,
          '530,430': q2,
          '530,570': q3,
        },
        powered: true,
      },
      resolveNavigation: () => null,
    }
  }

  const is12 = viewId === 'ar' || viewId === 'pc' || viewId === 'stack'
  const regVal =
    viewId === 'ar'
      ? ar
      : viewId === 'pc'
        ? pc
        : viewId === 'dr'
          ? dr
          : viewId === 'ac'
            ? ac
            : viewId === 'ir'
              ? ir
              : viewId === 'tr'
                ? tr
                : sp

  // Evaluar UC para reflejar señales reales clear / load / inc del registro concreto
  const ucDiagram = getCachedDiagram('uc', undCtrlCircXml, 'UC')
  const ucEval = evaluateCircDiagram(ucDiagram, {
    inputs: {
      '110,190': ir,
      '170,550': effectiveSc,
      '150,640': clkVal,
      '380,680': userInputs.resetActive ? 1 : 0,
    },
    powered: true,
  })
  const ucOut = (x: number, y: number) => ucEval.pointValues.get(ptKey(x, y))?.value ?? 0
  const liveLoad =
    viewId === 'ar'
      ? ucOut(900, 310)
      : viewId === 'pc'
        ? ucOut(900, 340)
        : viewId === 'ir'
          ? ucOut(900, 400)
          : viewId === 'dr'
            ? ucOut(900, 430)
            : viewId === 'ac'
              ? ucOut(900, 470)
              : 0
  const liveInc =
    viewId === 'pc' ? ucOut(900, 370) : viewId === 'ac' ? ucOut(900, 510) : 0
  const liveClear = viewId === 'ac' ? ucOut(900, 540) : 0

  const diagram = is12
    ? getCachedDiagram('reg12', registrosCircXml, 'RegLCI12Bits')
    : getCachedDiagram('reg16', registrosCircXml, 'RegLCI16Bits')

  const yBases = is12 ? [70, 170, 270] : [70, 170, 270, 370]
  const totalBits = is12 ? 12 : 16
  const forcedPoints: NonNullable<CircEvalOverrides['forcedPoints']> = []
  yBases.forEach((yb, idx) => {
    for (let b = 0; b < 4; b++) {
      // En Registros.circ los bits están invertidos (MSB arriba)
      const bitIndex = totalBits - 1 - (idx * 4 + b)
      const bit = (regVal >> bitIndex) & 1
      forcedPoints.push({ x: 460, y: yb + b * 10, value: bit, width: 1 })
    }
  })

  const clearY = is12 ? 480 : 600
  return {
    diagram,
    overrides: {
      inputs: {
        [`150,${is12 ? 160 : 230}`]: busVal & ((1 << totalBits) - 1),
        [`280,${clearY}`]: userInputs.toggles[`280,${clearY}`] ?? liveClear, // clear
        [`320,${clearY}`]: userInputs.toggles[`320,${clearY}`] ?? liveLoad, // load
        [`350,${clearY}`]: userInputs.toggles[`350,${clearY}`] ?? liveInc, // inc
        [`480,${clearY}`]: clkVal, // clk
      },
      forcedPoints,
      subcircuitLabels: is12
        ? {
            '460,70': 'b11..8',
            '460,170': 'b7..4',
            '460,270': 'b3..0',
          }
        : {
            '460,70': 'b15..12',
            '460,170': 'b11..8',
            '460,270': 'b7..4',
            '460,370': 'b3..0',
          },
      powered: true,
    },
    resolveNavigation: (comp) =>
      comp.subcircuitName === 'ModReg4Bits' ? (`modreg-${viewId}-0` as CpuSubcircuitId) : null,
  }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:12:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:35:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 00:05:00 -05:00
