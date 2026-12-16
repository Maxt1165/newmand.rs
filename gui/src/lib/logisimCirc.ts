export type CircFacing = 'east' | 'west' | 'north' | 'south'

export type CircComponentKind =
  | 'Pin'
  | 'Clock'
  | 'Constant'
  | 'Splitter'
  | 'AND Gate'
  | 'OR Gate'
  | 'NOT Gate'
  | 'XOR Gate'
  | 'NAND Gate'
  | 'NOR Gate'
  | 'Decoder'
  | 'Multiplexer'
  | 'Adder'
  | 'Counter'
  | 'J-K Flip-Flop'
  | 'RAM'
  | 'LED'
  | 'Subcircuit'

export type CircComponent = {
  id: string
  kind: CircComponentKind
  subcircuitName?: string
  x: number
  y: number
  facing?: CircFacing
  label?: string
  width?: number
  radix?: 2 | 10 | 16
  isOutput?: boolean
  inputs?: number
  size?: number
  select?: number
  fanout?: number
  incoming?: number
  appear?: 'left' | 'right' | 'center'
  /** Mapeo bit -> índice de salida en Splitter (ej. bit0 -> 11) */
  bitMap?: number[]
  constValue?: number
  max?: number
  addrWidth?: number
  dataWidth?: number
}

export type CircText = {
  x: number
  y: number
  text: string
  color?: string
  bold?: boolean
  fontSize?: number
}

export type CircWire = readonly [x1: number, y1: number, x2: number, y2: number]

export type CircDiagram = {
  name: string
  components: CircComponent[]
  wires: CircWire[]
  texts: CircText[]
}

export type CircPinPort = {
  name: string
  x: number
  y: number
  dir: 'in' | 'out'
  width: number
  bitIndex?: number
}

export type CircNetValue = {
  value: number
  width: number
  active: boolean
}

export type CircEvalState = {
  pointValues: Map<string, CircNetValue>
  compValues: Map<string, CircNetValue>
  junctions: Array<{ x: number; y: number; key: string }>
}

export type SubcircuitBoxSpec = {
  dx: number
  dy: number
  width: number
  height: number
  displayTitle?: string
}

export const SUBCIRCUIT_BOX_SPECS: Record<string, SubcircuitBoxSpec> = {
  UC: { dx: -30, dy: -10, width: 30, height: 170, displayTitle: 'UC' },
  RegLCI12Bits: { dx: -50, dy: -20, width: 50, height: 40, displayTitle: 'Reg12' },
  RegLCI16Bits: { dx: -50, dy: -20, width: 50, height: 40, displayTitle: 'Reg16' },
  ALU16Bits: { dx: -60, dy: -15, width: 60, height: 35, displayTitle: 'ALU' },
  Bus16Bits: { dx: -30, dy: -40, width: 30, height: 90, displayTitle: 'BUS' },
  DecodificadorTexto: { dx: 0, dy: -14, width: 92, height: 28, displayTitle: 'IR' },
  ModALU4Bits: { dx: -60, dy: -30, width: 60, height: 90, displayTitle: 'ALU4bits' },
  Bus8Bits: { dx: -30, dy: -20, width: 30, height: 50, displayTitle: 'Bus8' },
  ModReg4Bits: { dx: -50, dy: -10, width: 50, height: 50, displayTitle: 'Reg4' },
}

export function ptKey(x: number, y: number): string {
  return `${x},${y}`
}

function parseLoc(loc: string | null): { x: number; y: number } {
  if (!loc) return { x: 0, y: 0 }
  const m = /\((-?\d+)\s*,\s*(-?\d+)\)/.exec(loc)
  if (!m) return { x: 0, y: 0 }
  return { x: Number(m[1]), y: Number(m[2]) }
}

const KNOWN_KINDS = new Set<CircComponentKind>([
  'Pin',
  'Clock',
  'Constant',
  'Splitter',
  'AND Gate',
  'OR Gate',
  'NOT Gate',
  'XOR Gate',
  'NAND Gate',
  'NOR Gate',
  'Decoder',
  'Multiplexer',
  'Adder',
  'Counter',
  'J-K Flip-Flop',
  'RAM',
  'LED',
])

export function parseLogisimCircXml(xml: string, circuitName: string): CircDiagram {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, 'text/xml')
  const circuits = Array.from(doc.getElementsByTagName('circuit'))
  const target =
    circuits.find((c) => c.getAttribute('name') === circuitName) ?? circuits[0]

  const components: CircComponent[] = []
  const texts: CircText[] = []
  const wires: CircWire[] = []

  if (!target) {
    return { name: circuitName, components, wires, texts }
  }

  let compSeq = 0
  for (const child of Array.from(target.children)) {
    if (child.tagName === 'wire') {
      const from = parseLoc(child.getAttribute('from'))
      const to = parseLoc(child.getAttribute('to'))
      wires.push([from.x, from.y, to.x, to.y])
      continue
    }

    if (child.tagName !== 'comp') continue
    const name = child.getAttribute('name') ?? ''
    const { x, y } = parseLoc(child.getAttribute('loc'))
    const attrs = new Map<string, string>()
    for (const a of Array.from(child.children)) {
      if (a.tagName === 'a') {
        const k = a.getAttribute('name')
        const v = a.getAttribute('val')
        if (k !== null && v !== null) attrs.set(k, v)
      }
    }

    if (name === 'Text') {
      const font = attrs.get('font') ?? ''
      const sizeMatch = /(\d+)$/.exec(font)
      texts.push({
        x,
        y,
        text: attrs.get('text') ?? '',
        color: attrs.get('color'),
        bold: font.toLowerCase().includes('bold'),
        fontSize: sizeMatch ? Number(sizeMatch[1]) : 11,
      })
      continue
    }

    const isKnown = KNOWN_KINDS.has(name as CircComponentKind)
    const kind: CircComponentKind = isKnown ? (name as CircComponentKind) : 'Subcircuit'
    const facing = (attrs.get('facing') as CircFacing | undefined) ?? undefined
    const label = attrs.get('label')
    const width = attrs.has('width') ? Number(attrs.get('width')) : undefined
    const radixRaw = attrs.get('radix')
    const radix = radixRaw === '16' ? 16 : radixRaw === '10' ? 10 : radixRaw === '2' ? 2 : undefined
    const isOutput = attrs.get('type') === 'output'
    const inputs = attrs.has('inputs') ? Number(attrs.get('inputs')) : undefined
    const size = attrs.has('size') ? Number(attrs.get('size')) : undefined
    const select = attrs.has('select') ? Number(attrs.get('select')) : undefined
    const fanout = attrs.has('fanout') ? Number(attrs.get('fanout')) : undefined
    const incoming = attrs.has('incoming') ? Number(attrs.get('incoming')) : undefined
    const appear = attrs.get('appear') as CircComponent['appear'] | undefined
    const max = attrs.has('max') ? parseInt(attrs.get('max') ?? '15', 16) : undefined
    const constValue = attrs.has('value') ? parseInt(attrs.get('value') ?? '0', 16) : undefined
    const addrWidth = attrs.has('addrWidth') ? Number(attrs.get('addrWidth')) : undefined
    const dataWidth = attrs.has('dataWidth') ? Number(attrs.get('dataWidth')) : undefined

    let bitMap: number[] | undefined
    if (kind === 'Splitter') {
      const inc = incoming ?? fanout ?? 2
      const fo = fanout ?? 2
      const hasCustomBits = Array.from(attrs.keys()).some((k) => /^bit\d+$/.test(k))
      if (hasCustomBits) {
        bitMap = Array.from({ length: inc }, (_, i) => {
          const v = attrs.get(`bit${i}`)
          if (v !== undefined) return Number(v)
          return i < fo ? i : 0
        })
      }
    }

    const id = `${kind.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${compSeq++}-${x}-${y}`
    components.push({
      id,
      kind,
      ...(kind === 'Subcircuit' ? { subcircuitName: name } : {}),
      x,
      y,
      facing,
      label,
      width,
      radix,
      isOutput,
      inputs,
      size,
      select,
      fanout,
      incoming,
      appear,
      bitMap,
      constValue,
      max,
      addrWidth,
      dataWidth,
    })
  }

  return { name: circuitName, components, wires, texts }
}

export function getComponentPins(comp: CircComponent): CircPinPort[] {
  const facing = comp.facing ?? 'east'
  const { x, y } = comp

  if (comp.kind === 'Pin' || comp.kind === 'Clock') {
    const w = comp.width ?? 1
    return [{ name: 'pin', x, y, dir: comp.isOutput ? 'in' : 'out', width: w }]
  }

  if (comp.kind === 'Constant') {
    return [{ name: 'out', x, y, dir: 'out', width: comp.width ?? 1 }]
  }

  if (comp.kind === 'LED') {
    return [{ name: 'in', x, y, dir: 'in', width: 1 }]
  }

  if (comp.kind === 'NOT Gate') {
    const size = comp.size ?? 30
    const inPt =
      facing === 'east'
        ? { x: x - size, y }
        : facing === 'west'
          ? { x: x + size, y }
          : facing === 'south'
            ? { x, y: y - size }
            : { x, y: y + size }
    return [
      { name: 'out', x, y, dir: 'out', width: 1 },
      { name: 'in0', x: inPt.x, y: inPt.y, dir: 'in', width: 1 },
    ]
  }

  if (
    comp.kind === 'AND Gate' ||
    comp.kind === 'OR Gate' ||
    comp.kind === 'XOR Gate' ||
    comp.kind === 'NAND Gate' ||
    comp.kind === 'NOR Gate'
  ) {
    const size = comp.size ?? 50
    const count = comp.inputs ?? 2
    const offsets: number[] =
      count === 2
        ? [-10, 10]
        : count === 3
          ? [-10, 0, 10]
          : count === 4
            ? [-20, -10, 10, 20]
            : [-20, -10, 0, 10, 20]

    const ports: CircPinPort[] = [{ name: 'out', x, y, dir: 'out', width: 1 }]
    offsets.forEach((off, idx) => {
      const pt =
        facing === 'east'
          ? { x: x - size, y: y + off }
          : facing === 'west'
            ? { x: x + size, y: y + off }
            : facing === 'south'
              ? { x: x + off, y: y - size }
              : { x: x + off, y: y + size }
      ports.push({ name: `in${idx}`, x: pt.x, y: pt.y, dir: 'in', width: 1 })
    })
    return ports
  }

  if (comp.kind === 'Decoder') {
    const select = comp.select ?? 3
    const n = 1 << select
    const ports: CircPinPort[] = [{ name: 'sel', x, y, dir: 'in', width: select }]
    for (let i = 0; i < n; i++) {
      ports.push({ name: `out${i}`, x: x + 20, y: y - (n - i) * 10, dir: 'out', width: 1, bitIndex: i })
    }
    return ports
  }

  if (comp.kind === 'Multiplexer') {
    const select = comp.select ?? 1
    const w = comp.width ?? 1
    const n = 1 << select
    if (select === 1) {
      return [
        { name: 'out', x, y, dir: 'out', width: w },
        { name: 'in0', x: x - 30, y: y - 10, dir: 'in', width: w, bitIndex: 0 },
        { name: 'in1', x: x - 30, y: y + 10, dir: 'in', width: w, bitIndex: 1 },
        { name: 'sel', x: x - 20, y: y + 20, dir: 'in', width: 1 },
      ]
    }
    const ports: CircPinPort[] = [
      { name: 'out', x, y, dir: 'out', width: w },
      { name: 'sel', x: x - 20, y: y + 20, dir: 'in', width: select },
    ]
    for (let i = 0; i < n; i++) {
      ports.push({ name: `in${i}`, x: x - 40, y: y - 20 + i * 10, dir: 'in', width: w, bitIndex: i })
    }
    return ports
  }

  if (comp.kind === 'Adder') {
    const w = comp.width ?? 1
    return [
      { name: 'sum', x, y, dir: 'out', width: w },
      { name: 'a', x: x - 40, y: y - 10, dir: 'in', width: w },
      { name: 'b', x: x - 40, y: y + 10, dir: 'in', width: w },
      { name: 'cin', x: x - 20, y: y - 20, dir: 'in', width: 1 },
      { name: 'cout', x: x - 20, y: y + 20, dir: 'out', width: 1 },
    ]
  }

  if (comp.kind === 'Counter') {
    const w = comp.width ?? 4
    return [
      { name: 'q', x, y, dir: 'out', width: w },
      { name: 'clk', x: x - 20, y: y + 20, dir: 'in', width: 1 },
      { name: 'clr', x: x - 10, y: y + 20, dir: 'in', width: 1 },
    ]
  }

  if (comp.kind === 'J-K Flip-Flop') {
    return [
      { name: 'q', x: x + 50, y: y + 10, dir: 'out', width: 1 },
      { name: 'qn', x: x + 50, y: y + 50, dir: 'out', width: 1 },
      { name: 'j', x: x - 10, y: y + 10, dir: 'in', width: 1 },
      { name: 'k', x: x - 10, y: y + 30, dir: 'in', width: 1 },
      { name: 'clk', x: x - 10, y: y + 50, dir: 'in', width: 1 },
    ]
  }

  if (comp.kind === 'RAM') {
    const dw = comp.dataWidth ?? 16
    return [
      { name: 'dout', x: x + 240, y: y + 90, dir: 'out', width: dw },
      { name: 'addr', x, y: y + 10, dir: 'in', width: comp.addrWidth ?? 12 },
      { name: 'we', x, y: y + 50, dir: 'in', width: 1 },
      { name: 'oe', x, y: y + 60, dir: 'in', width: 1 },
      { name: 'clk', x, y: y + 70, dir: 'in', width: 1 },
      { name: 'din', x, y: y + 90, dir: 'in', width: dw },
    ]
  }

  if (comp.kind === 'Splitter') {
    const fanout = comp.fanout ?? 2
    const incoming = comp.incoming ?? fanout
    const appear = comp.appear ?? 'left'
    const ports: CircPinPort[] = [{ name: 'bus', x, y, dir: 'in', width: incoming }]

    // Calcular ancho de cada salida del splitter según bitMap (o 1b por defecto)
    const outWidths = Array.from({ length: fanout }, () => 0)
    if (comp.bitMap) {
      for (const dest of comp.bitMap) {
        if (dest >= 0 && dest < fanout) outWidths[dest] += 1
      }
    }

    for (let i = 0; i < fanout; i++) {
      let bx = x
      let by = y
      if (facing === 'east') {
        bx = x + 20
        if (appear === 'center') {
          by = y + (i - Math.floor(fanout / 2)) * 10
        } else if (appear === 'right') {
          by = y + (i + 1) * 10
        } else {
          by = y - (fanout - i) * 10
        }
      } else if (facing === 'west') {
        bx = x - 20
        if (appear === 'center') {
          by = y + (i - Math.floor(fanout / 2)) * 10
        } else if (appear === 'right') {
          by = y - (i + 1) * 10
        } else {
          by = y + (i + 1) * 10
        }
      } else if (facing === 'north') {
        by = y - 20
        if (appear === 'right') {
          bx = x + (fanout - i) * 10
        } else if (appear === 'center') {
          bx = x + (i - Math.floor(fanout / 2)) * 10
        } else {
          bx = x - (i + 1) * 10
        }
      } else {
        by = y + 20
        if (appear === 'center') {
          bx = x + (i - Math.floor(fanout / 2)) * 10
        } else {
          bx = x + (i + 1) * 10
        }
      }
      const bw = comp.bitMap ? Math.max(1, outWidths[i]) : 1
      ports.push({ name: `bit${i}`, x: bx, y: by, dir: 'out', width: bw, bitIndex: i })
    }
    return ports
  }

  return []
}

export function computeJunctions(wires: CircWire[]): Array<{ x: number; y: number; key: string }> {
  const counts = new Map<string, { x: number; y: number; count: number }>()
  const touch = (x: number, y: number) => {
    const key = ptKey(x, y)
    const entry = counts.get(key)
    if (entry) entry.count += 1
    else counts.set(key, { x, y, count: 1 })
  }
  for (const [x1, y1, x2, y2] of wires) {
    touch(x1, y1)
    touch(x2, y2)
  }
  const result: Array<{ x: number; y: number; key: string }> = []
  for (const [key, entry] of counts.entries()) {
    if (entry.count >= 3) {
      result.push({ x: entry.x, y: entry.y, key })
    }
  }
  return result
}

export type CircEvalOverrides = {
  /** Valores inyectados por id de componente o por etiqueta/coordenada "x,y" */
  inputs: Record<string, number>
  /** Puntos de red forzados directamente (útil para salidas de subcircuitos en PC, ALU16, Bus16, RegLCI) */
  forcedPoints?: Array<{ x: number; y: number; value: number; width: number }>
  /** Valores visibles en texto para bloques de subcircuito (ej. "AR=004h") */
  subcircuitLabels?: Record<string, string>
  /** Si es false, las señales 1b se muestran en reposo */
  powered?: boolean
}

export function evaluateCircDiagram(
  diagram: CircDiagram,
  overrides: CircEvalOverrides,
): CircEvalState {
  const parent = new Map<string, string>()
  const find = (k: string): string => {
    let p = parent.get(k)
    if (!p) {
      parent.set(k, k)
      return k
    }
    while (p !== parent.get(p)) {
      p = parent.get(p) ?? p
    }
    let cur = k
    while (cur !== p) {
      const next = parent.get(cur) ?? p
      parent.set(cur, p)
      cur = next
    }
    return p
  }
  const union = (a: string, b: string) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }

  const allPoints = new Set<string>()
  for (const [x1, y1, x2, y2] of diagram.wires) {
    const k1 = ptKey(x1, y1)
    const k2 = ptKey(x2, y2)
    allPoints.add(k1)
    allPoints.add(k2)
    union(k1, k2)
  }

  for (const pKey of allPoints) {
    const [pxStr, pyStr] = pKey.split(',')
    const px = Number(pxStr)
    const py = Number(pyStr)
    for (const [x1, y1, x2, y2] of diagram.wires) {
      if (x1 === x2 && px === x1 && py > Math.min(y1, y2) && py < Math.max(y1, y2)) {
        union(pKey, ptKey(x1, y1))
      } else if (y1 === y2 && py === y1 && px > Math.min(x1, x2) && px < Math.max(x1, x2)) {
        union(pKey, ptKey(x1, y1))
      }
    }
  }

  const compPins = new Map<string, CircPinPort[]>()
  for (const comp of diagram.components) {
    const pins = getComponentPins(comp)
    compPins.set(comp.id, pins)
    for (const p of pins) {
      const k = ptKey(p.x, p.y)
      allPoints.add(k)
      find(k)
    }
  }

  const netVal = new Map<string, number>()
  const netWidth = new Map<string, number>()

  const setNet = (x: number, y: number, value: number, width: number) => {
    const r = find(ptKey(x, y))
    const mask = width >= 31 ? 0x7fffffff : (1 << width) - 1
    netVal.set(r, value & mask)
    netWidth.set(r, Math.max(netWidth.get(r) ?? 1, width))
  }
  const getNet = (x: number, y: number): number | undefined => {
    const r = find(ptKey(x, y))
    return netVal.get(r)
  }

  const lookupInput = (comp: CircComponent): number | undefined => {
    if (comp.id in overrides.inputs) return overrides.inputs[comp.id]
    const xy = ptKey(comp.x, comp.y)
    if (xy in overrides.inputs) return overrides.inputs[xy]
    if (comp.label && comp.label in overrides.inputs) return overrides.inputs[comp.label]
    return undefined
  }

  // Sembrar pines de entrada, constantes, contadores, flip-flops y puntos forzados
  for (const comp of diagram.components) {
    const pins = compPins.get(comp.id) ?? []
    if ((comp.kind === 'Pin' && !comp.isOutput) || comp.kind === 'Clock') {
      const val = lookupInput(comp) ?? 0
      const w = comp.width ?? 1
      if (pins[0]) setNet(pins[0].x, pins[0].y, val, w)
    } else if (comp.kind === 'Constant') {
      if (pins[0]) setNet(pins[0].x, pins[0].y, comp.constValue ?? 0, comp.width ?? 1)
    } else if (comp.kind === 'Counter') {
      const val = lookupInput(comp) ?? 0
      const w = comp.width ?? 4
      if (pins[0]) setNet(pins[0].x, pins[0].y, val, w)
    } else if (comp.kind === 'J-K Flip-Flop') {
      const val = lookupInput(comp) ?? 0
      if (pins[0]) setNet(pins[0].x, pins[0].y, val ? 1 : 0, 1)
      if (pins[1]) setNet(pins[1].x, pins[1].y, val ? 0 : 1, 1)
    } else if (comp.kind === 'Pin' && comp.isOutput) {
      const w = comp.width ?? 1
      if (pins[0]) {
        const r = find(ptKey(pins[0].x, pins[0].y))
        netWidth.set(r, Math.max(netWidth.get(r) ?? 1, w))
      }
    }
  }

  if (overrides.forcedPoints) {
    for (const fp of overrides.forcedPoints) {
      allPoints.add(ptKey(fp.x, fp.y))
      setNet(fp.x, fp.y, fp.value, fp.width)
    }
  }

  // Propagación iterativa a punto fijo
  const splitterMode = new Map<string, 'split' | 'combine'>()
  for (let pass = 0; pass < 10; pass++) {
    for (const comp of diagram.components) {
      const pins = compPins.get(comp.id) ?? []

      if (comp.kind === 'Splitter') {
        const busPin = pins[0]
        const bitPins = pins.slice(1)
        const busVal = getNet(busPin.x, busPin.y)
        const anyBitDriven = bitPins.some((bp) => getNet(bp.x, bp.y) !== undefined)

        let mode = splitterMode.get(comp.id)
        if (!mode) {
          if (busVal !== undefined) {
            mode = 'split'
            splitterMode.set(comp.id, mode)
          } else if (anyBitDriven) {
            mode = 'combine'
            splitterMode.set(comp.id, mode)
          }
        }

        if (mode === 'split' && busVal !== undefined) {
          if (comp.bitMap) {
            const vals = Array.from({ length: bitPins.length }, () => 0)
            const shifts = Array.from({ length: bitPins.length }, () => 0)
            for (let b = 0; b < comp.bitMap.length; b++) {
              const dest = comp.bitMap[b]
              if (dest >= 0 && dest < bitPins.length) {
                const bit = (busVal >> b) & 1
                vals[dest] |= bit << shifts[dest]
                shifts[dest] += 1
              }
            }
            bitPins.forEach((bp, idx) => setNet(bp.x, bp.y, vals[idx], bp.width))
          } else {
            for (const bp of bitPins) {
              const bit = (busVal >> (bp.bitIndex ?? 0)) & 1
              setNet(bp.x, bp.y, bit, 1)
            }
          }
        } else if (mode === 'combine') {
          if (comp.bitMap) {
            let combined = 0
            const shifts = Array.from({ length: bitPins.length }, () => 0)
            for (let b = 0; b < comp.bitMap.length; b++) {
              const src = comp.bitMap[b]
              if (src >= 0 && src < bitPins.length) {
                const srcVal = getNet(bitPins[src].x, bitPins[src].y) ?? 0
                const bit = (srcVal >> shifts[src]) & 1
                combined |= bit << b
                shifts[src] += 1
              }
            }
            setNet(busPin.x, busPin.y, combined, busPin.width)
          } else {
            let combined = 0
            for (const bp of bitPins) {
              const b = (getNet(bp.x, bp.y) ?? 0) & 1
              combined |= b << (bp.bitIndex ?? 0)
            }
            setNet(busPin.x, busPin.y, combined, busPin.width)
          }
        }
      } else if (comp.kind === 'Decoder') {
        const selPin = pins[0]
        const selVal = getNet(selPin.x, selPin.y) ?? 0
        for (const outPin of pins.slice(1)) {
          setNet(outPin.x, outPin.y, outPin.bitIndex === selVal ? 1 : 0, 1)
        }
      } else if (comp.kind === 'Multiplexer') {
        const outPin = pins[0]
        const selPin = pins.find((p) => p.name === 'sel')
        const inPins = pins.filter((p) => p.name.startsWith('in'))
        const selVal = selPin ? (getNet(selPin.x, selPin.y) ?? 0) : 0
        const chosen = inPins[selVal] ?? inPins[0]
        const val = chosen ? (getNet(chosen.x, chosen.y) ?? 0) : 0
        setNet(outPin.x, outPin.y, val, outPin.width)
      } else if (comp.kind === 'Adder') {
        const sumPin = pins[0]
        const aPin = pins[1]
        const bPin = pins[2]
        const cinPin = pins[3]
        const coutPin = pins[4]
        const a = (getNet(aPin.x, aPin.y) ?? 0) & 1
        const b = (getNet(bPin.x, bPin.y) ?? 0) & 1
        const c = (getNet(cinPin.x, cinPin.y) ?? 0) & 1
        const total = a + b + c
        setNet(sumPin.x, sumPin.y, total & 1, 1)
        setNet(coutPin.x, coutPin.y, (total >> 1) & 1, 1)
      } else if (comp.kind === 'NOT Gate') {
        const outPin = pins[0]
        const inPin = pins[1]
        const v = getNet(inPin.x, inPin.y) ?? 0
        setNet(outPin.x, outPin.y, v ? 0 : 1, 1)
      } else if (comp.kind === 'AND Gate' || comp.kind === 'NAND Gate') {
        const outPin = pins[0]
        const inPins = pins.slice(1)
        const connected = inPins.filter((p) => getNet(p.x, p.y) !== undefined)
        const andVal = connected.length > 0 && connected.every((p) => (getNet(p.x, p.y) ?? 0) !== 0) ? 1 : 0
        setNet(outPin.x, outPin.y, comp.kind === 'NAND Gate' ? (andVal ? 0 : 1) : andVal, 1)
      } else if (comp.kind === 'OR Gate' || comp.kind === 'NOR Gate') {
        const outPin = pins[0]
        const inPins = pins.slice(1)
        const orVal = inPins.some((p) => (getNet(p.x, p.y) ?? 0) !== 0) ? 1 : 0
        setNet(outPin.x, outPin.y, comp.kind === 'NOR Gate' ? (orVal ? 0 : 1) : orVal, 1)
      } else if (comp.kind === 'XOR Gate') {
        const outPin = pins[0]
        const inPins = pins.slice(1)
        const xorVal = inPins.reduce((acc, p) => acc ^ ((getNet(p.x, p.y) ?? 0) ? 1 : 0), 0)
        setNet(outPin.x, outPin.y, xorVal, 1)
      }
    }
  }

  const powered = overrides.powered ?? true
  const pointValues = new Map<string, CircNetValue>()
  for (const pKey of allPoints) {
    const r = find(pKey)
    const value = netVal.get(r) ?? 0
    const width = netWidth.get(r) ?? 1
    pointValues.set(pKey, {
      value,
      width,
      active: powered && width === 1 && value !== 0,
    })
  }

  const compValues = new Map<string, CircNetValue>()
  for (const comp of diagram.components) {
    const pins = compPins.get(comp.id) ?? []
    if (pins[0]) {
      const r = find(ptKey(pins[0].x, pins[0].y))
      const value = netVal.get(r) ?? 0
      const width = pins[0].width
      compValues.set(comp.id, {
        value,
        width,
        active: powered && value !== 0,
      })
    }
  }

  return {
    pointValues,
    compValues,
    junctions: computeJunctions(diagram.wires),
  }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:55:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:08:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:45:00 -05:00
