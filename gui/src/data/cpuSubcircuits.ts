import type { Edge, Node } from '@xyflow/react'
import type { EditableEdgeData } from '../components/EditableEdge'
import type { ModuleData } from '../components/ModuleNode'
import type { EstadoSimulacion } from '../types/EstadoSimulacion'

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

export type SubcircuitSpec = {
  id: CpuSubcircuitId
  label: string
  nodes: Node<ModuleData>[]
  edges: Edge[]
}

function hex(value: number, width: number): string {
  return `${value.toString(16).toUpperCase().padStart(width, '0')}h`
}

const REG_META: Record<RegKey, { sig: string; title: string; bits: 12 | 16; hasMux?: boolean }> = {
  ar: { sig: 'AR', title: 'AR · RegLCI12Bits', bits: 12, hasMux: true },
  pc: { sig: 'PC', title: 'PC · RegLCI12Bits', bits: 12 },
  dr: { sig: 'DR', title: 'DR · RegLCI16Bits', bits: 16 },
  ac: { sig: 'AC', title: 'AC · RegLCI16Bits', bits: 16 },
  ir: { sig: 'IR', title: 'IR · RegLCI16Bits', bits: 16 },
  tr: { sig: 'TR', title: 'TR · RegLCI16Bits', bits: 16 },
  stack: { sig: 'SP', title: 'SP · Reg12Bits + Pila', bits: 12 },
}

const BUS8_META: Record<
  'bus8-0l' | 'bus8-0h' | 'bus8-1l' | 'bus8-1h',
  { label: string; group: 0 | 1; half: 'low' | 'high' }
> = {
  'bus8-0l': { label: 'Bus8Bits · Byte bajo (0–3)', group: 0, half: 'low' },
  'bus8-0h': { label: 'Bus8Bits · Byte alto (0–3)', group: 0, half: 'high' },
  'bus8-1l': { label: 'Bus8Bits · Byte bajo (4–7)', group: 1, half: 'low' },
  'bus8-1h': { label: 'Bus8Bits · Byte alto (4–7)', group: 1, half: 'high' },
}

const STATIC_LABELS: Record<
  Exclude<CpuSubcircuitId, `modreg-${RegKey}-${0 | 1 | 2 | 3}`>,
  string
> = {
  control: 'UNDCTRL',
  bus: 'Bus16Bits',
  'bus8-0l': BUS8_META['bus8-0l'].label,
  'bus8-0h': BUS8_META['bus8-0h'].label,
  'bus8-1l': BUS8_META['bus8-1l'].label,
  'bus8-1h': BUS8_META['bus8-1h'].label,
  alu: 'ALU16Bits',
  alu4: 'ALU4bits',
  alu1: 'ALU1Bit',
  memory: 'RAM 4096 × 16',
  ar: REG_META.ar.title,
  pc: REG_META.pc.title,
  dr: REG_META.dr.title,
  ac: REG_META.ac.title,
  ir: REG_META.ir.title,
  tr: REG_META.tr.title,
  stack: REG_META.stack.title,
}

function parseModRegId(id: string): { reg: RegKey; nibble: 0 | 1 | 2 | 3 } | null {
  const m = /^modreg-(ar|pc|dr|ac|ir|tr|stack)-([0-3])$/.exec(id)
  if (!m) return null
  const reg = m[1] as RegKey
  const nibble = Number(m[2]) as 0 | 1 | 2 | 3
  if (REG_META[reg].bits === 12 && nibble === 3) return null
  return { reg, nibble }
}

export function getSubcircuitLabel(id: CpuSubcircuitId): string {
  const mod = parseModRegId(id)
  if (mod) {
    const low = mod.nibble * 4
    return `Registro 4 bits (${REG_META[mod.reg].sig}[${low + 3}:${low}])`
  }
  return STATIC_LABELS[id as Exclude<CpuSubcircuitId, `modreg-${RegKey}-${0 | 1 | 2 | 3}`>]
}

export function hasCpuSubcircuit(nodeId: string): nodeId is CpuSubcircuitId {
  return nodeId in STATIC_LABELS || parseModRegId(nodeId) !== null
}

function getBusChannelValues(state: EstadoSimulacion | null) {
  const memVal = state?.bus_sel === 7 ? (state.bus_val ?? 0) : 0
  return [
    { sel: 0, key: 'none', label: '0: Ninguno', val16: 0 },
    { sel: 1, key: 'ar', label: '1: AR', val16: (state?.ar ?? 0) & 0xfff },
    { sel: 2, key: 'pc', label: '2: PC', val16: (state?.pc ?? 0) & 0xfff },
    { sel: 3, key: 'dr', label: '3: DR', val16: (state?.dr ?? 0) & 0xffff },
    { sel: 4, key: 'ac', label: '4: AC', val16: (state?.ac ?? 0) & 0xffff },
    { sel: 5, key: 'ir', label: '5: IR', val16: (state?.ir ?? 0) & 0xffff },
    { sel: 6, key: 'tr', label: '6: TR', val16: (state?.tr ?? 0) & 0xffff },
    { sel: 7, key: 'mem', label: '7: M[AR]', val16: memVal & 0xffff },
  ]
}

function buildBus8Spec(id: 'bus8-0l' | 'bus8-0h' | 'bus8-1l' | 'bus8-1h', state: EstadoSimulacion | null): SubcircuitSpec {
  const meta = BUS8_META[id]
  const busSel = state?.bus_sel ?? 0
  const selLow = busSel & 0b11
  const selHigh = (busSel >> 2) & 1
  const groupActive = selHigh === meta.group

  const channels = getBusChannelValues(state).slice(meta.group * 4, meta.group * 4 + 4)
  const extractByte = (v: number) => (meta.half === 'low' ? v & 0xff : (v >> 8) & 0xff)
  const selectedChannel = channels[selLow]
  const outByte = extractByte(selectedChannel.val16)

  const inputNodes: Node<ModuleData>[] = channels.map((ch, idx) => {
    const byteVal = extractByte(ch.val16)
    return {
      id: `b8-in-${idx}`,
      type: 'module',
      position: { x: 20, y: 20 + idx * 125 },
      data: {
        title: `${ch.label} ${meta.half === 'low' ? '[7:0]' : '[15:8]'}`,
        value: hex(byteVal, 2),
        family: 'register',
        active: groupActive && selLow === idx,
      },
    }
  })

  const selectorNode: Node<ModuleData> = {
    id: 'b8-sel',
    type: 'module',
    position: { x: 20, y: 540 },
    data: {
      title: 'S[1:0]',
      value: selLow.toString(2).padStart(2, '0'),
      family: 'control',
      active: groupActive && busSel !== 0,
    },
  }

  const muxNodes: Node<ModuleData>[] = Array.from({ length: 8 }, (_, bit) => {
    const bitVal = (outByte >> bit) & 1
    return {
      id: `b8-mux-${bit}`,
      type: 'module',
      position: { x: 245, y: 15 + bit * 72 },
      data: {
        title: `MUX 4×1 · b${bit}`,
        value: `${bitVal}`,
        family: 'logic',
        shape: 'mux',
        active: groupActive && bitVal === 1,
      },
    }
  })

  const combinerNode: Node<ModuleData> = {
    id: 'b8-comb',
    type: 'module',
    position: { x: 455, y: 260 },
    data: {
      title: 'Splitter 8×1b',
      value: hex(outByte, 2),
      family: 'bus',
      shape: 'splitter',
      active: groupActive && busSel !== 0,
    },
  }

  const outNode: Node<ModuleData> = {
    id: 'b8-out',
    type: 'module',
    position: { x: 645, y: 260 },
    data: {
      title: 'Bus8Bits',
      value: hex(outByte, 2),
      family: 'bus',
      subtitle: meta.half === 'low' ? '[7:0]' : '[15:8]',
      active: groupActive && busSel !== 0,
    },
  }

  const edges: Edge[] = [
    ...channels.flatMap((_, idx) =>
      [0, 3, 7].map((bit) => ({
        id: `b8-e-in-${idx}-${bit}`,
        source: `b8-in-${idx}`,
        target: `b8-mux-${bit}`,
        type: 'step' as const,
        animated: groupActive && selLow === idx,
      })),
    ),
    {
      id: 'b8-e-sel',
      source: 'b8-sel',
      target: 'b8-mux-7',
      label: `S=${selLow.toString(2).padStart(2, '0')}`,
      type: 'step',
      animated: groupActive && busSel !== 0,
    },
    ...Array.from({ length: 8 }, (_, bit) => ({
      id: `b8-e-m-${bit}`,
      source: `b8-mux-${bit}`,
      target: 'b8-comb',
      type: 'step' as const,
      animated: groupActive && ((outByte >> bit) & 1) === 1,
    })),
    {
      id: 'b8-e-out',
      source: 'b8-comb',
      target: 'b8-out',
      label: '8b',
      type: 'step',
      animated: groupActive && busSel !== 0,
    },
  ]

  return {
    id,
    label: meta.label,
    nodes: [...inputNodes, selectorNode, ...muxNodes, combinerNode, outNode],
    edges,
  }
}

function buildRegLCISpec(
  reg: RegKey,
  state: EstadoSimulacion | null,
  clkOverride?: boolean,
): SubcircuitSpec {
  const meta = REG_META[reg]
  const nibbles = meta.bits === 12 ? 3 : 4
  const width = Math.ceil(meta.bits / 4)
  const rawVal = state ? state[reg === 'stack' ? 'sp' : reg] : 0
  const mask = meta.bits === 12 ? 0xfff : 0xffff
  const val = rawVal & mask
  const clkOn = clkOverride ?? false
  const hasCycles = (state?.ciclos_totales ?? 0) > 0

  const isArFromSp = reg === 'ar' && Boolean(state?.s_sp)
  const inputVal = isArFromSp ? (state?.sp ?? 0) & 0xfff : (state?.bus_val ?? 0) & mask

  const inputNodes: Node<ModuleData>[] = [
    meta.hasMux
      ? {
          id: `${reg}-mux`,
          type: 'module',
          position: { x: 20, y: 120 },
          data: {
            title: 'MUX 2×1 (12b)',
            value: isArFromSp ? `SP ${hex(inputVal, 3)}` : `Bus ${hex(inputVal, 3)}`,
            family: 'logic',
            shape: 'mux',
            active: Boolean(state?.s_sp),
          },
        }
      : {
          id: `${reg}-in`,
          type: 'module',
          position: { x: 20, y: 120 },
          data: {
            title: reg === 'stack' ? 'Ent. Pila' : 'Ent. Bus',
            value: hex(inputVal, width),
            family: reg === 'stack' ? 'stack' : 'bus',
          },
        },
    {
      id: `${reg}-split-in`,
      type: 'module',
      position: { x: 210, y: 125 },
      data: {
        title: `Splitter ${meta.bits}→${nibbles}×4`,
        value: hex(inputVal, width),
        family: 'bus',
        shape: 'splitter',
      },
    },
  ]

  // Pines y compuertas de control L, C, I según RegLCI12Bits / RegLCI16Bits de Registros.circ
  const ctrlNodes: Node<ModuleData>[] = [
    {
      id: `${reg}-pin-clr`,
      type: 'module',
      position: { x: 20, y: 340 },
      data: { title: 'clear', value: '0', family: 'pin' },
    },
    {
      id: `${reg}-pin-ld`,
      type: 'module',
      position: { x: 20, y: 405 },
      data: { title: 'load', value: '0', family: 'pin' },
    },
    {
      id: `${reg}-pin-inc`,
      type: 'module',
      position: { x: 20, y: 470 },
      data: { title: 'inc', value: '0', family: 'pin' },
    },
    {
      id: `${reg}-not-clr`,
      type: 'module',
      position: { x: 150, y: 340 },
      data: { title: "NOT clear'", value: '1', family: 'gate', gateKind: 'NOT' },
    },
    {
      id: `${reg}-not-ld`,
      type: 'module',
      position: { x: 150, y: 405 },
      data: { title: "NOT load'", value: '1', family: 'gate', gateKind: 'NOT' },
    },
    {
      id: `${reg}-and-cl`,
      type: 'module',
      position: { x: 245, y: 372 },
      data: { title: "AND (clear'·load')", value: '1', family: 'gate', gateKind: 'AND' },
    },
    {
      id: `${reg}-and-inc`,
      type: 'module',
      position: { x: 335, y: 420 },
      data: { title: "AND (clear'·load'·inc)", value: '0', family: 'gate', gateKind: 'AND' },
    },
    {
      id: `${reg}-pin-clk`,
      type: 'module',
      position: { x: 245, y: 495 },
      data: {
        title: 'CLK',
        value: clkOn ? '1' : '0',
        family: 'control',
        active: clkOn,
        toggleable: true,
        toggled: clkOn,
      },
    },
  ]

  const modNodes: Node<ModuleData>[] = Array.from({ length: nibbles }, (_, idx) => {
    const nibVal = (val >> (idx * 4)) & 0xf
    const low = idx * 4
    const modId: CpuSubcircuitId = `modreg-${reg}-${idx as 0 | 1 | 2 | 3}`
    return {
      id: modId,
      type: 'module',
      position: { x: 430, y: 20 + idx * 105 },
      data: {
        title: `Registro 4 bits [${low + 3}:${low}]`,
        value: hex(nibVal, 1),
        family: reg === 'stack' ? 'stack' : 'register',
        active: nibVal !== 0,
      },
    }
  })

  const outNodes: Node<ModuleData>[] = [
    {
      id: `${reg}-split-out`,
      type: 'module',
      position: { x: 645, y: 155 },
      data: {
        title: `Splitter ${nibbles}×4→${meta.bits}`,
        value: hex(val, width),
        family: 'bus',
        shape: 'splitter',
      },
    },
    {
      id: `${reg}-out`,
      type: 'module',
      position: { x: 815, y: 150 },
      data: {
        title: `${meta.sig} (${meta.bits}b)`,
        value: hex(val, width),
        family: reg === 'stack' ? 'stack' : 'register',
        active: clkOn || (hasCycles && val !== 0),
      },
    },
  ]

  const inId = meta.hasMux ? `${reg}-mux` : `${reg}-in`
  const edges: Edge[] = [
    { id: `${reg}-e-in`, source: inId, target: `${reg}-split-in`, type: 'step', animated: Boolean(state?.s_sp) },
    { id: `${reg}-e-clr`, source: `${reg}-pin-clr`, target: `${reg}-not-clr`, targetHandle: 'in', type: 'step' },
    { id: `${reg}-e-ld`, source: `${reg}-pin-ld`, target: `${reg}-not-ld`, targetHandle: 'in', type: 'step' },
    { id: `${reg}-e-nclr`, source: `${reg}-not-clr`, target: `${reg}-and-cl`, targetHandle: 'a', type: 'step' },
    { id: `${reg}-e-nld`, source: `${reg}-not-ld`, target: `${reg}-and-cl`, targetHandle: 'b', type: 'step' },
    { id: `${reg}-e-acl`, source: `${reg}-and-cl`, target: `${reg}-and-inc`, targetHandle: 'a', type: 'step' },
    { id: `${reg}-e-inc`, source: `${reg}-pin-inc`, target: `${reg}-and-inc`, targetHandle: 'b', type: 'step' },
    ...modNodes.flatMap((m) => [
      { id: `${reg}-e-s-${m.id}`, source: `${reg}-split-in`, target: m.id, type: 'step' as const },
      { id: `${reg}-e-a-${m.id}`, source: `${reg}-and-inc`, target: m.id, type: 'step' as const },
      { id: `${reg}-e-c-${m.id}`, source: `${reg}-pin-clk`, target: m.id, type: 'step' as const, animated: clkOn },
      { id: `${reg}-e-o-${m.id}`, source: m.id, target: `${reg}-split-out`, type: 'step' as const, animated: clkOn || (hasCycles && val !== 0) },
    ]),
    { id: `${reg}-e-out`, source: `${reg}-split-out`, target: `${reg}-out`, label: `${meta.bits}b`, type: 'step', animated: clkOn || (hasCycles && val !== 0) },
  ]

  return {
    id: reg,
    label: meta.title,
    nodes: [...inputNodes, ...ctrlNodes, ...modNodes, ...outNodes],
    edges,
  }
}

function buildModReg4Spec(
  reg: RegKey,
  nibble: 0 | 1 | 2 | 3,
  state: EstadoSimulacion | null,
  clkOverride?: boolean,
): SubcircuitSpec {
  const meta = REG_META[reg]
  const rawVal = state ? state[reg === 'stack' ? 'sp' : reg] : 0
  const nibVal = (rawVal >> (nibble * 4)) & 0xf
  const baseBit = nibble * 4
  const clkOn = clkOverride ?? false

  // Compuertas ANSI + 4 J-K Flip-Flops según ModReg4Bits de Registros.circ
  const nodes: Node<ModuleData>[] = [
    {
      id: 'mr-pin-clr',
      type: 'module',
      position: { x: 20, y: 545 },
      data: { title: 'clear', value: '0', family: 'pin' },
    },
    {
      id: 'mr-pin-ld',
      type: 'module',
      position: { x: 110, y: 545 },
      data: { title: 'load', value: '0', family: 'pin' },
    },
    {
      id: 'mr-pin-inc',
      type: 'module',
      position: { x: 200, y: 545 },
      data: { title: 'inc', value: '0', family: 'pin' },
    },
    {
      id: 'mr-clk',
      type: 'module',
      position: { x: 295, y: 545 },
      data: {
        title: 'CLK',
        value: clkOn ? '1' : '0',
        family: 'control',
        active: clkOn,
        toggleable: true,
        toggled: clkOn,
      },
    },
  ]
  const edges: Edge[] = []

  for (let b = 0; b < 4; b++) {
    const bitVal = (nibVal >> b) & 1
    const y = 20 + b * 130
    const bitName = `${meta.sig}[${baseBit + b}]`

    nodes.push(
      {
        id: `mr-din-${b}`,
        type: 'module',
        position: { x: 20, y: y + 10 },
        data: { title: `Pin IN D${b}`, value: `${bitVal}`, family: 'pin', active: bitVal === 1 },
      },
      {
        id: `mr-not-${b}`,
        type: 'module',
        position: { x: 140, y: y + 40 },
        data: { title: `NOT D${b}'`, value: `${bitVal ^ 1}`, family: 'gate', gateKind: 'NOT', active: bitVal === 0 },
      },
      {
        id: `mr-and-j-${b}`,
        type: 'module',
        position: { x: 260, y: y },
        data: { title: `AND (D${b}·load)`, value: '0', family: 'gate', gateKind: 'AND' },
      },
      {
        id: `mr-and-k-${b}`,
        type: 'module',
        position: { x: 260, y: y + 52 },
        data: { title: `AND (D${b}'·load)`, value: '0', family: 'gate', gateKind: 'AND' },
      },
      {
        id: `mr-or-j-${b}`,
        type: 'module',
        position: { x: 380, y: y },
        data: { title: `OR J${b}`, value: '0', family: 'gate', gateKind: 'OR' },
      },
      {
        id: `mr-or-k-${b}`,
        type: 'module',
        position: { x: 380, y: y + 52 },
        data: { title: `OR K${b}`, value: '0', family: 'gate', gateKind: 'OR' },
      },
      {
        id: `mr-ff-${b}`,
        type: 'module',
        position: { x: 510, y: y + 14 },
        data: {
          title: `J-K FF · Q${b}`,
          value: `${bitVal}`,
          family: reg === 'stack' ? 'stack' : 'register',
          shape: 'ff',
          active: bitVal === 1,
        },
      },
      {
        id: `mr-out-${b}`,
        type: 'module',
        position: { x: 675, y: y + 26 },
        data: {
          title: `Pin OUT ${bitName}`,
          value: `${bitVal}`,
          family: 'pin',
          active: bitVal === 1,
        },
      },
    )

    edges.push(
      { id: `mr-e-dn-${b}`, source: `mr-din-${b}`, target: `mr-not-${b}`, targetHandle: 'in', type: 'step', animated: bitVal === 1 },
      { id: `mr-e-daj-${b}`, source: `mr-din-${b}`, target: `mr-and-j-${b}`, targetHandle: 'a', type: 'step', animated: bitVal === 1 },
      { id: `mr-e-ldj-${b}`, source: 'mr-pin-ld', target: `mr-and-j-${b}`, targetHandle: 'b', type: 'step' },
      { id: `mr-e-dak-${b}`, source: `mr-not-${b}`, target: `mr-and-k-${b}`, targetHandle: 'a', type: 'step' },
      { id: `mr-e-ldk-${b}`, source: 'mr-pin-ld', target: `mr-and-k-${b}`, targetHandle: 'b', type: 'step' },
      { id: `mr-e-ajo-${b}`, source: `mr-and-j-${b}`, target: `mr-or-j-${b}`, targetHandle: 'a', type: 'step' },
      { id: `mr-e-incj-${b}`, source: 'mr-pin-inc', target: `mr-or-j-${b}`, targetHandle: 'b', type: 'step' },
      { id: `mr-e-ako-${b}`, source: `mr-and-k-${b}`, target: `mr-or-k-${b}`, targetHandle: 'a', type: 'step' },
      { id: `mr-e-clrk-${b}`, source: 'mr-pin-clr', target: `mr-or-k-${b}`, targetHandle: 'b', type: 'step' },
      { id: `mr-e-ojf-${b}`, source: `mr-or-j-${b}`, target: `mr-ff-${b}`, targetHandle: 'j', type: 'step' },
      { id: `mr-e-okf-${b}`, source: `mr-or-k-${b}`, target: `mr-ff-${b}`, targetHandle: 'k', type: 'step' },
      { id: `mr-e-fo-${b}`, source: `mr-ff-${b}`, target: `mr-out-${b}`, type: 'step', animated: bitVal === 1 },
      { id: `mr-e-clk-${b}`, source: 'mr-clk', target: `mr-ff-${b}`, targetHandle: 'clk', type: 'step', animated: clkOn },
    )
  }

  return {
    id: `modreg-${reg}-${nibble}`,
    label: getSubcircuitLabel(`modreg-${reg}-${nibble}`),
    nodes,
    edges,
  }
}

export function buildSubcircuitGraph(
  id: CpuSubcircuitId,
  state: EstadoSimulacion | null,
  clkOverride?: boolean,
): SubcircuitSpec {
  if (id === 'bus8-0l' || id === 'bus8-0h' || id === 'bus8-1l' || id === 'bus8-1h') {
    return buildBus8Spec(id, state)
  }

  const mod = parseModRegId(id)
  if (mod) {
    return buildModReg4Spec(mod.reg, mod.nibble, state, clkOverride)
  }

  if (id === 'ar' || id === 'pc' || id === 'dr' || id === 'ac' || id === 'ir' || id === 'tr' || id === 'stack') {
    return buildRegLCISpec(id, state, clkOverride)
  }

  const sc = state?.sc ?? 0
  const ir = state?.ir ?? 0
  const opcode = (ir >> 12) & 0x7
  const indirect = state?.i ?? false
  const busSel = state?.bus_sel ?? 0

  if (id === 'control') {
    const tLabel = `T${sc}`
    const dLabel = `D${opcode}`
    const hasCycles = (state?.ciclos_totales ?? 0) > 0
    const isRunning = hasCycles && Boolean(state?.h)
    const ffDefs: Array<{ id: string; label: string; on: boolean }> = [
      { id: 'uc-ff-i', label: 'I', on: Boolean(state?.i) },
      { id: 'uc-ff-e', label: 'E', on: Boolean(state?.e) },
      { id: 'uc-ff-ien', label: 'IEN', on: Boolean(state?.ien) },
      { id: 'uc-ff-fgi', label: 'FGI', on: Boolean(state?.fgi) },
      { id: 'uc-ff-fgo', label: 'FGO', on: Boolean(state?.fgo) },
      { id: 'uc-ff-r', label: 'R', on: Boolean(state?.r) },
      { id: 'uc-ff-h', label: 'H', on: Boolean(state?.h) },
    ]
    const makeControlEdge = (
      edgeId: string,
      source: string,
      target: string,
      animated: boolean,
      label?: string,
    ): Edge<EditableEdgeData> => ({
      id: edgeId,
      source,
      target,
      ...(label !== undefined ? { label } : {}),
      type: 'editable',
      animated,
      style: { strokeWidth: 1.8 },
      data: {
        editable: false,
        routeMode: 'step',
        waypoints: [],
      },
    })
    return {
      id,
      label: STATIC_LABELS.control,
      nodes: [
        {
          id: 'uc-sc',
          type: 'module',
          position: { x: 20, y: 20 },
          style: { width: 158, height: 202 },
          data: { title: 'SC', value: tLabel, family: 'timing', activeBit: sc % 16, active: isRunning },
        },
        {
          id: 'uc-dec',
          type: 'module',
          position: { x: 215, y: 20 },
          style: { width: 210, height: 86 },
          data: { title: 'Decodificador 3×8', value: `${dLabel} · I=${indirect ? 1 : 0}`, family: 'logic', subtitle: 'IR[14:12]', active: hasCycles && sc >= 2 },
        },
        ...ffDefs.map((ff, idx) => ({
          id: ff.id,
          type: 'module' as const,
          position: { x: 215 + (idx % 4) * 100, y: 145 + Math.floor(idx / 4) * 95 },
          style: { width: 64, height: 74 },
          data: {
            title: `FF ${ff.label}`,
            value: ff.label,
            family: 'control' as const,
            shape: 'ff' as const,
            active: hasCycles && ff.on,
          },
        })),
        {
          id: 'uc-matrix',
          type: 'module',
          position: { x: 645, y: 20 },
          style: { width: 210, height: 92 },
          data: { title: 'Matriz de Control', value: state?.h ? `${tLabel} · ${dLabel}` : 'HLT (H=0)', family: 'control', subtitle: 'IRM · IRR · IES · Stack', active: isRunning },
        },
        {
          id: 'uc-bus-out',
          type: 'module',
          position: { x: 645, y: 155 },
          style: { width: 230, height: 96 },
          data: { title: 'Salidas', value: `S=${busSel.toString(2).padStart(3, '0')} · M_R=${state?.mem_read ? 1 : 0} · M_W=${state?.mem_write ? 1 : 0} · S_SP=${state?.s_sp ? 1 : 0}`, family: 'bus', active: hasCycles && (busSel !== 0 || Boolean(state?.s_sp)) },
        },
      ],
      edges: [
        makeControlEdge('uc-e1', 'uc-sc', 'uc-matrix', isRunning, tLabel),
        makeControlEdge('uc-e2', 'uc-dec', 'uc-matrix', hasCycles && sc >= 2, dLabel),
        ...ffDefs.map((ff) => makeControlEdge(`uc-e-${ff.id}`, ff.id, 'uc-matrix', hasCycles && ff.on)),
        makeControlEdge('uc-e4', 'uc-matrix', 'uc-bus-out', isRunning, 'L · C · I'),
      ],
    }
  }

  if (id === 'bus') {
    const channels = getBusChannelValues(state)
    const selLow = busSel & 0b11
    const selHigh = (busSel >> 2) & 1
    const lowGroupVal = channels[selLow].val16
    const highGroupVal = channels[4 + selLow].val16

    const inputNodes: Node<ModuleData>[] = channels.map((ch, idx) => ({
      id: `bus-ch-${ch.key}`,
      type: 'module',
      position: { x: 20, y: 20 + idx * 84 },
      data: {
        title: ch.label,
        value: hex(ch.val16, 4),
        family: ch.sel === 0 ? 'control' : ch.sel === 7 ? 'memory' : 'register',
        active: busSel === ch.sel,
      },
    }))

    const selNode: Node<ModuleData> = {
      id: 'bus-sel-pin',
      type: 'module',
      position: { x: 215, y: 20 },
      data: {
        title: 'S[2:0]',
        value: `${busSel.toString(2).padStart(3, '0')}`,
        family: 'control',
        shape: 'splitter',
        active: busSel !== 0,
      },
    }

    const bus8Specs: Array<{
      id: 'bus8-0l' | 'bus8-0h' | 'bus8-1l' | 'bus8-1h'
      y: number
      group: 0 | 1
      byteVal: number
    }> = [
      { id: 'bus8-0l', y: 115, group: 0, byteVal: lowGroupVal & 0xff },
      { id: 'bus8-0h', y: 215, group: 0, byteVal: (lowGroupVal >> 8) & 0xff },
      { id: 'bus8-1l', y: 370, group: 1, byteVal: highGroupVal & 0xff },
      { id: 'bus8-1h', y: 470, group: 1, byteVal: (highGroupVal >> 8) & 0xff },
    ]

    const bus8Nodes: Node<ModuleData>[] = bus8Specs.map((b) => ({
      id: b.id,
      type: 'module',
      position: { x: 220, y: b.y },
      data: {
        title: BUS8_META[b.id].label,
        value: hex(b.byteVal, 2),
        family: 'bus',
        active: selHigh === b.group && busSel !== 0,
      },
    }))

    const joinNodes: Node<ModuleData>[] = [
      {
        id: 'bus-join-0',
        type: 'module',
        position: { x: 425, y: 165 },
        data: {
          title: 'Splitter 0..3',
          value: hex(lowGroupVal, 4),
          family: 'bus',
          shape: 'splitter',
          active: selHigh === 0 && busSel !== 0,
        },
      },
      {
        id: 'bus-join-1',
        type: 'module',
        position: { x: 425, y: 420 },
        data: {
          title: 'Splitter 4..7',
          value: hex(highGroupVal, 4),
          family: 'bus',
          shape: 'splitter',
          active: selHigh === 1,
        },
      },
    ]

    const finalMux: Node<ModuleData> = {
      id: 'bus-mux-final',
      type: 'module',
      position: { x: 605, y: 290 },
      data: {
        title: 'MUX 2×1 (16b)',
        value: `S2=${selHigh} → ${hex(state?.bus_val ?? 0, 4)}`,
        family: 'logic',
        shape: 'mux',
        active: busSel !== 0,
      },
    }

    const outPin: Node<ModuleData> = {
      id: 'bus-out-pin',
      type: 'module',
      position: { x: 785, y: 290 },
      data: {
        title: 'Bus Común',
        value: hex(state?.bus_val ?? 0, 4),
        family: 'bus',
        active: busSel !== 0,
      },
    }

    const edges: Edge[] = [
      ...channels.slice(0, 4).flatMap((ch) => [
        { id: `bus-e-${ch.key}-l`, source: `bus-ch-${ch.key}`, target: 'bus8-0l', type: 'step' as const, animated: busSel === ch.sel && busSel !== 0 },
        { id: `bus-e-${ch.key}-h`, source: `bus-ch-${ch.key}`, target: 'bus8-0h', type: 'step' as const, animated: busSel === ch.sel && busSel !== 0 },
      ]),
      ...channels.slice(4, 8).flatMap((ch) => [
        { id: `bus-e-${ch.key}-l`, source: `bus-ch-${ch.key}`, target: 'bus8-1l', type: 'step' as const, animated: busSel === ch.sel },
        { id: `bus-e-${ch.key}-h`, source: `bus-ch-${ch.key}`, target: 'bus8-1h', type: 'step' as const, animated: busSel === ch.sel },
      ]),
      { id: 'bus-e-sel-0l', source: 'bus-sel-pin', target: 'bus8-0l', label: 'S[1:0]', type: 'step', animated: selHigh === 0 && busSel !== 0 },
      { id: 'bus-e-sel-mux', source: 'bus-sel-pin', target: 'bus-mux-final', label: `S2=${selHigh}`, type: 'step', animated: busSel !== 0 },
      { id: 'bus-e-j0l', source: 'bus8-0l', target: 'bus-join-0', label: '[7:0]', type: 'step', animated: selHigh === 0 && busSel !== 0 },
      { id: 'bus-e-j0h', source: 'bus8-0h', target: 'bus-join-0', label: '[15:8]', type: 'step', animated: selHigh === 0 && busSel !== 0 },
      { id: 'bus-e-j1l', source: 'bus8-1l', target: 'bus-join-1', label: '[7:0]', type: 'step', animated: selHigh === 1 },
      { id: 'bus-e-j1h', source: 'bus8-1h', target: 'bus-join-1', label: '[15:8]', type: 'step', animated: selHigh === 1 },
      { id: 'bus-e-m0', source: 'bus-join-0', target: 'bus-mux-final', label: '0..3', type: 'step', animated: selHigh === 0 && busSel !== 0 },
      { id: 'bus-e-m1', source: 'bus-join-1', target: 'bus-mux-final', label: '4..7', type: 'step', animated: selHigh === 1 },
      { id: 'bus-e-out', source: 'bus-mux-final', target: 'bus-out-pin', label: '16b', type: 'step', animated: busSel !== 0 },
    ]

    return {
      id,
      label: STATIC_LABELS.bus,
      nodes: [...inputNodes, selNode, ...bus8Nodes, ...joinNodes, finalMux, outPin],
      edges,
    }
  }

  if (id === 'alu') {
    const isAluExec = sc === 5 && opcode <= 2
    return {
      id,
      label: STATIC_LABELS.alu,
      nodes: [
        { id: 'alu-in-ac', type: 'module', position: { x: 20, y: 30 }, data: { title: 'AC', value: hex(state?.ac ?? 0, 4), family: 'register', active: isAluExec } },
        { id: 'alu-in-dr', type: 'module', position: { x: 20, y: 130 }, data: { title: 'DR', value: hex(state?.dr ?? 0, 4), family: 'register', active: isAluExec } },
        { id: 'alu-in-inpr', type: 'module', position: { x: 20, y: 230 }, data: { title: 'INPR', value: hex(state?.inpr ?? 0, 2), family: 'register' } },
        { id: 'alu-sum', type: 'module', position: { x: 225, y: 55 }, data: { title: 'Sumador 16b', value: `E=${state?.e ? 1 : 0}`, family: 'logic', active: sc === 5 && opcode === 1 } },
        { id: 'alu-log', type: 'module', position: { x: 225, y: 175 }, data: { title: 'AND / LDA / SHF', value: `OP=${opcode}`, family: 'logic', active: sc === 5 && (opcode === 0 || opcode === 2) } },
        { id: 'alu-out', type: 'module', position: { x: 430, y: 115 }, data: { title: 'AC / E', value: `${hex(state?.ac ?? 0, 4)} · E=${state?.e ? 1 : 0}`, family: 'register', active: isAluExec } },
      ],
      edges: [
        { id: 'alu-e1', source: 'alu-in-ac', target: 'alu-sum', type: 'step', animated: isAluExec },
        { id: 'alu-e2', source: 'alu-in-dr', target: 'alu-sum', type: 'step', animated: isAluExec },
        { id: 'alu-e3', source: 'alu-in-ac', target: 'alu-log', type: 'step', animated: isAluExec },
        { id: 'alu-e4', source: 'alu-in-dr', target: 'alu-log', type: 'step', animated: isAluExec },
        { id: 'alu-e5', source: 'alu-in-inpr', target: 'alu-log', type: 'step' },
        { id: 'alu-e6', source: 'alu-sum', target: 'alu-out', type: 'step', animated: sc === 5 && opcode === 1 },
        { id: 'alu-e7', source: 'alu-log', target: 'alu-out', type: 'step', animated: sc === 5 && (opcode === 0 || opcode === 2) },
      ],
    }
  }

  const ar = state?.ar ?? 0
  const sp = state?.sp ?? 0
  const limit = state?.stack_limit ?? 0xf00
  const progLimit = Math.max(0, limit - 1)
  const inStack = sp !== 0 && ar >= limit
  const memActive = Boolean(state?.mem_read || state?.mem_write)
  return {
    id: 'memory',
    label: STATIC_LABELS.memory,
    nodes: [
      { id: 'ram-ar', type: 'module', position: { x: 20, y: 30 }, data: { title: 'Dirección AR[11:0]', value: hex(ar, 3), family: 'register', active: memActive } },
      { id: 'ram-dec', type: 'module', position: { x: 255, y: 30 }, data: { title: 'Decodificador 12×4096', value: `Sel ${hex(ar, 3)}`, family: 'logic', active: memActive } },
      { id: 'ram-ctrl', type: 'module', position: { x: 20, y: 155 }, data: { title: 'Control M_R / M_W', value: state?.mem_read ? 'M_R=1 (Lectura)' : state?.mem_write ? 'M_W=1 (Escritura)' : 'Reposo', family: 'control', active: memActive } },
      { id: 'ram-bus-in', type: 'module', position: { x: 20, y: 280 }, data: { title: 'Entrada desde Bus', value: state?.mem_write ? hex(state.bus_val ?? 0, 4) : '—', family: 'bus', active: Boolean(state?.mem_write) } },
      { id: 'ram-array', type: 'module', position: { x: 490, y: 120 }, data: { title: 'RAM 4096 × 16', value: `M[${hex(ar, 3)}]`, family: 'memory', active: memActive } },
      { id: 'ram-prog-zone', type: 'module', position: { x: 490, y: 245 }, data: { title: 'Programa / Datos', value: `000h..${hex(progLimit, 3)}`, family: 'memory', active: memActive && !inStack } },
      { id: 'ram-stack-zone', type: 'module', position: { x: 490, y: 350 }, data: { title: 'Zona de Pila', value: `${hex(limit, 3)}..FFFh · SP=${hex(sp, 3)}`, family: 'stack', active: Boolean(state?.s_sp) || (memActive && inStack) } },
      { id: 'ram-bus', type: 'module', position: { x: 745, y: 120 }, data: { title: 'Salida al Bus (S=111)', value: busSel === 7 ? hex(state?.bus_val ?? 0, 4) : '—', family: 'bus', active: busSel === 7 } },
    ],
    edges: [
      { id: 'ram-e-ardec', source: 'ram-ar', target: 'ram-dec', type: 'step', animated: memActive },
      { id: 'ram-e-decarr', source: 'ram-dec', target: 'ram-array', label: hex(ar, 3), type: 'step', animated: memActive },
      { id: 'ram-e-ctrl', source: 'ram-ctrl', target: 'ram-array', type: 'step', animated: memActive },
      { id: 'ram-e-in', source: 'ram-bus-in', target: 'ram-array', label: '16b', type: 'step', animated: Boolean(state?.mem_write) },
      { id: 'ram-e-prog', source: 'ram-array', target: 'ram-prog-zone', type: 'step', animated: memActive && !inStack },
      { id: 'ram-e-stk', source: 'ram-array', target: 'ram-stack-zone', type: 'step', animated: Boolean(state?.s_sp) || (memActive && inStack) },
      { id: 'ram-e-out', source: 'ram-array', target: 'ram-bus', label: 'M[AR]', type: 'step', animated: busSel === 7 },
    ],
  }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:07:40 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:45:26 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:50:59 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:55:37 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:42:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:10:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:45:00 -05:00
