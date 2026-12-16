import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react'
import {
  evaluateCircDiagram,
  getComponentPins,
  ptKey,
  SUBCIRCUIT_BOX_SPECS,
  type CircComponent,
  type CircDiagram,
  type CircEvalOverrides,
  type CircFacing,
  type CircNetValue,
} from '../lib/logisimCirc'

type Props = {
  diagram: CircDiagram
  overrides: CircEvalOverrides
  theme?: 'light' | 'dark'
  onToggleInput?: (comp: CircComponent) => void
  onSelectSubcircuit?: (comp: CircComponent) => void
  canNavigate?: (comp: CircComponent) => boolean
}

const PIN_LABEL_MAP: Record<string, string> = {
  clear: 'Limpiar',
  load: 'Cargar',
  inc: 'Incrementar',
  clk: 'CLK',
}

const PIN_DESCRIPTION_MAP: Record<string, string> = {
  A: 'A — AND lógico (AC ∧ DR)',
  S: 'S — Suma aritmética (AC + DR)',
  T: 'T — Transferir operando (DR → AC)',
  N: 'N — Negación / Complemento (¬AC)',
  clear: 'Limpiar — Pone el registro en 0',
  load: 'Cargar — Carga el dato desde el Bus',
  inc: 'Incrementar — Suma 1 al registro',
  clk: 'CLK — Señal de reloj',
}

function displayPinLabel(label?: string): string | undefined {
  if (!label) return undefined
  return PIN_LABEL_MAP[label.toLowerCase()] ?? label
}

function pinDescription(label?: string): string | undefined {
  if (!label) return undefined
  return PIN_DESCRIPTION_MAP[label] ?? PIN_DESCRIPTION_MAP[label.toLowerCase()]
}

function facingAngle(facing: CircFacing = 'east'): number {
  switch (facing) {
    case 'east':
      return 0
    case 'south':
      return 90
    case 'west':
      return 180
    case 'north':
      return -90
  }
}

function formatPinValue(comp: CircComponent, val: number): string {
  const w = comp.width ?? 1
  if (w === 1) return val ? '1' : '0'
  if (comp.radix === 16) {
    const digits = Math.ceil(w / 4)
    return `${val.toString(16).toUpperCase().padStart(digits, '0')}h`
  }
  return `${val.toString(2).padStart(w, '0')}b`
}

function GateSymbol({
  comp,
  stroke,
  fill,
  textFill,
}: {
  comp: CircComponent
  stroke: string
  fill: string
  textFill: string
}) {
  const facing = comp.facing ?? 'east'
  const angle = facingAngle(facing)
  const size = comp.size ?? (comp.kind === 'NOT Gate' ? 30 : 50)
  const inputs = comp.inputs ?? 2

  if (comp.kind === 'NOT Gate') {
    return (
      <g transform={`translate(${comp.x},${comp.y}) rotate(${angle})`}>
        <polygon points={`${-size},-8 -8,0 ${-size},8`} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <circle cx={-4} cy={0} r={4} fill={fill} stroke={stroke} strokeWidth={1.8} />
      </g>
    )
  }

  const halfH = size === 30 ? 15 : 25

  if (comp.kind === 'AND Gate' || comp.kind === 'NAND Gate') {
    const endX = comp.kind === 'NAND Gate' ? -8 : 0
    const bodyW = size + endX
    const bodyD = `M ${-size},${-halfH} H ${-size + bodyW / 2} A ${bodyW / 2},${halfH} 0 0 1 ${-size + bodyW / 2},${halfH} H ${-size} Z`
    return (
      <g>
        <g transform={`translate(${comp.x},${comp.y}) rotate(${angle})`}>
          <path d={bodyD} fill={fill} stroke={stroke} strokeWidth={1.8} />
          {comp.kind === 'NAND Gate' && (
            <circle cx={-4} cy={0} r={4} fill={fill} stroke={stroke} strokeWidth={1.8} />
          )}
        </g>
        {comp.label && (
          <text
            x={facing === 'west' ? comp.x + size / 2 : comp.x - size / 2 - 2}
            y={comp.y + 3.5}
            textAnchor="middle"
            fontSize={9}
            fontWeight={700}
            fontFamily="var(--nm-font-mono)"
            fill={textFill}
          >
            {comp.label}
          </text>
        )}
      </g>
    )
  }

  // OR / NOR / XOR Gate
  const qx = -size + size * 0.24
  const bodyD = `M ${-size},${-halfH} Q ${qx},0 ${-size},${halfH} Q ${-size * 0.35},${halfH} 0,0 Q ${-size * 0.35},${-halfH} ${-size},${-halfH} Z`
  const needsExtraWing = inputs >= 5 && size === 30
  return (
    <g transform={`translate(${comp.x},${comp.y}) rotate(${angle})`}>
      {needsExtraWing && (
        <>
          <line x1={-size} y1={-20} x2={-size} y2={-halfH} stroke={stroke} strokeWidth={1.8} />
          <line x1={-size} y1={halfH} x2={-size} y2={20} stroke={stroke} strokeWidth={1.8} />
        </>
      )}
      <path d={bodyD} fill={fill} stroke={stroke} strokeWidth={1.8} />
    </g>
  )
}

function DecoderSymbol({
  comp,
  stroke,
  fill,
  textFill,
}: {
  comp: CircComponent
  stroke: string
  fill: string
  textFill: string
}) {
  const select = comp.select ?? 3
  const n = 1 << select
  const topY = comp.y - n * 10 - 10
  const botY = comp.y
  const leftX = comp.x - 10
  const rightX = comp.x + 20
  const points = `${leftX},${topY + 10} ${rightX},${topY} ${rightX},${botY} ${leftX},${botY - 10}`
  const midY = (topY + botY) / 2
  return (
    <g>
      <polygon points={points} fill={fill} stroke={stroke} strokeWidth={1.8} />
      <text
        x={comp.x + 5}
        y={midY + 4}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        fontFamily="var(--nm-font-mono)"
        fill={textFill}
      >
        Decd
      </text>
      <text
        x={rightX - 6}
        y={comp.y - n * 10 + 3}
        textAnchor="end"
        fontSize={8}
        fontFamily="var(--nm-font-mono)"
        fill={textFill}
      >
        0
      </text>
    </g>
  )
}

function MultiplexerSymbol({
  comp,
  stroke,
  fill,
  textFill,
}: {
  comp: CircComponent
  stroke: string
  fill: string
  textFill: string
}) {
  const select = comp.select ?? 1
  if (select === 1) {
    const pts = `${comp.x - 30},${comp.y - 20} ${comp.x},${comp.y - 10} ${comp.x},${comp.y + 10} ${comp.x - 30},${comp.y + 20}`
    return (
      <g>
        <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={1.8} />
        <text x={comp.x - 16} y={comp.y + 3.5} textAnchor="middle" fontSize={9} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>
          MUX
        </text>
      </g>
    )
  }
  const pts = `${comp.x - 40},${comp.y - 28} ${comp.x},${comp.y - 16} ${comp.x},${comp.y + 16} ${comp.x - 40},${comp.y + 24}`
  return (
    <g>
      <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={1.8} />
      <text x={comp.x - 20} y={comp.y + 3} textAnchor="middle" fontSize={9} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>
        MUX
      </text>
    </g>
  )
}

function AdderSymbol({
  comp,
  stroke,
  fill,
  textFill,
}: {
  comp: CircComponent
  stroke: string
  fill: string
  textFill: string
}) {
  return (
    <g>
      <rect x={comp.x - 40} y={comp.y - 20} width={40} height={40} rx={2} fill={fill} stroke={stroke} strokeWidth={1.8} />
      <text x={comp.x - 20} y={comp.y + 5} textAnchor="middle" fontSize={16} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>
        +
      </text>
    </g>
  )
}

function JkFlipFlopSymbol({
  comp,
  val,
  stroke,
  fill,
  textFill,
  activeStroke,
}: {
  comp: CircComponent
  val: number
  stroke: string
  fill: string
  textFill: string
  activeStroke: string
}) {
  const bx = comp.x
  const by = comp.y
  return (
    <g>
      {/* Pines de entrada J, K, CLK y salida Q, Qn */}
      <line x1={bx - 10} y1={by + 10} x2={bx} y2={by + 10} stroke={stroke} strokeWidth={1.6} />
      <line x1={bx - 10} y1={by + 30} x2={bx} y2={by + 30} stroke={stroke} strokeWidth={1.6} />
      <line x1={bx - 10} y1={by + 50} x2={bx} y2={by + 50} stroke={stroke} strokeWidth={1.6} />
      <line x1={bx + 40} y1={by + 10} x2={bx + 50} y2={by + 10} stroke={val ? activeStroke : stroke} strokeWidth={1.6} />
      <line x1={bx + 40} y1={by + 50} x2={bx + 50} y2={by + 50} stroke={!val ? activeStroke : stroke} strokeWidth={1.6} />
      <rect x={bx} y={by} width={40} height={60} rx={3} fill={fill} stroke={val ? activeStroke : stroke} strokeWidth={1.8} />
      <text x={bx + 4} y={by + 13} fontSize={9} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>J</text>
      <text x={bx + 4} y={by + 33} fontSize={9} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>K</text>
      <polyline points={`${bx},${by + 45} ${bx + 7},${by + 50} ${bx},${by + 55}`} fill="none" stroke={stroke} strokeWidth={1.4} />
      <text x={bx + 21} y={by + 34} textAnchor="middle" fontSize={12} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={val ? activeStroke : textFill}>
        {val ? '1' : '0'}
      </text>
      <text x={bx + 36} y={by + 13} textAnchor="end" fontSize={9} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>Q</text>
      <text x={bx + 36} y={by + 53} textAnchor="end" fontSize={9} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>Q̄</text>
    </g>
  )
}

function SplitterSymbol({
  comp,
  stroke,
  textFill,
}: {
  comp: CircComponent
  stroke: string
  textFill: string
}) {
  const pins = getComponentPins(comp)
  const busPin = pins[0]
  const bitPins = pins.slice(1)
  if (!busPin || bitPins.length === 0) return null
  const facing = comp.facing ?? 'east'

  const first = bitPins[0]
  const last = bitPins[bitPins.length - 1]

  if (facing === 'north' || facing === 'south') {
    const spineY = facing === 'north' ? busPin.y - 12 : busPin.y + 12
    const minX = Math.min(busPin.x, first.x, last.x)
    const maxX = Math.max(busPin.x, first.x, last.x)
    return (
      <g>
        <line x1={busPin.x} y1={busPin.y} x2={busPin.x} y2={spineY} stroke={stroke} strokeWidth={3} />
        <line x1={minX} y1={spineY} x2={maxX} y2={spineY} stroke={stroke} strokeWidth={3.2} />
        {bitPins.map((bp) => (
          <line key={bp.name} x1={bp.x} y1={spineY} x2={bp.x} y2={bp.y} stroke={stroke} strokeWidth={1.6} />
        ))}
      </g>
    )
  }

  const spineX = facing === 'east' ? busPin.x + 12 : busPin.x - 12
  const minY = Math.min(first.y, last.y)
  const maxY = Math.max(first.y, last.y)
  return (
    <g>
      <line x1={busPin.x} y1={busPin.y} x2={spineX} y2={busPin.y} stroke={stroke} strokeWidth={3} />
      <line x1={spineX} y1={minY} x2={spineX} y2={maxY} stroke={stroke} strokeWidth={3.2} />
      {bitPins.map((bp) => (
        <line key={bp.name} x1={spineX} y1={bp.y} x2={bp.x} y2={bp.y} stroke={stroke} strokeWidth={1.6} />
      ))}
      <text
        x={spineX + (facing === 'east' ? 2 : -2)}
        y={minY - 3}
        textAnchor={facing === 'east' ? 'start' : 'end'}
        fontSize={8}
        fontFamily="var(--nm-font-mono)"
        fill={textFill}
      >
        0
      </text>
      <text
        x={spineX + (facing === 'east' ? 2 : -2)}
        y={maxY + 9}
        textAnchor={facing === 'east' ? 'start' : 'end'}
        fontSize={8}
        fontFamily="var(--nm-font-mono)"
        fill={textFill}
      >
        {bitPins.length - 1}
      </text>
    </g>
  )
}

function CounterSymbol({
  comp,
  val,
  stroke,
  fill,
  textFill,
}: {
  comp: CircComponent
  val: number
  stroke: string
  fill: string
  textFill: string
}) {
  const bx = comp.x - 30
  const by = comp.y - 20
  return (
    <g>
      <rect x={bx} y={by} width={30} height={40} rx={2} fill={fill} stroke={stroke} strokeWidth={1.8} />
      <text x={bx + 15} y={by + 13} textAnchor="middle" fontSize={11} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>
        {val.toString(16).toUpperCase()}
      </text>
      <text x={bx + 5} y={by + 25} fontSize={8} fontFamily="var(--nm-font-mono)" fill={textFill}>D</text>
      <text x={bx + 25} y={by + 25} textAnchor="end" fontSize={8} fontFamily="var(--nm-font-mono)" fill={textFill}>Q</text>
      <polyline points={`${bx + 7},${by + 40} ${bx + 10},${by + 34} ${bx + 13},${by + 40}`} fill="none" stroke={stroke} strokeWidth={1.4} />
      <text x={bx + 20} y={by + 37} textAnchor="middle" fontSize={8} fontFamily="var(--nm-font-mono)" fill={textFill}>0</text>
    </g>
  )
}

function RamSymbol({
  comp,
  stroke,
  fill,
  textFill,
  accent,
  clickable,
  onClick,
}: {
  comp: CircComponent
  stroke: string
  fill: string
  textFill: string
  accent: string
  clickable: boolean
  onClick?: () => void
}) {
  return (
    <g
      className={clickable ? 'circ-clickable-block' : undefined}
      onPointerDown={(e) => {
        if (clickable) e.stopPropagation()
      }}
      onClick={clickable ? onClick : undefined}
    >
      <title>RAM 4096 × 16</title>
      <rect x={comp.x} y={comp.y} width={240} height={110} rx={5} fill={fill} stroke={clickable ? accent : stroke} strokeWidth={2} />
      <text x={comp.x + 135} y={comp.y + 52} textAnchor="middle" fontSize={11} fontWeight={700} fontFamily="var(--nm-font-mono)" fill={textFill}>
        RAM 4096 × 16
      </text>
      <text x={comp.x + 6} y={comp.y + 14} fontSize={8.5} fontFamily="var(--nm-font-mono)" fill={textFill}>Dirección</text>
      <text x={comp.x + 6} y={comp.y + 53} fontSize={8.5} fontFamily="var(--nm-font-mono)" fill={textFill}>Escritura</text>
      <text x={comp.x + 6} y={comp.y + 63} fontSize={8.5} fontFamily="var(--nm-font-mono)" fill={textFill}>Lectura</text>
      <text x={comp.x + 6} y={comp.y + 73} fontSize={8.5} fontFamily="var(--nm-font-mono)" fill={textFill}>CLK</text>
      <text x={comp.x + 6} y={comp.y + 93} fontSize={8.5} fontFamily="var(--nm-font-mono)" fill={textFill}>Entrada</text>
      <text x={comp.x + 234} y={comp.y + 93} textAnchor="end" fontSize={8.5} fontFamily="var(--nm-font-mono)" fill={textFill}>Salida</text>
    </g>
  )
}

function SubcircuitSymbol({
  comp,
  liveLabel,
  stroke,
  fill,
  textFill,
  accent,
  clickable,
  onClick,
}: {
  comp: CircComponent
  liveLabel?: string
  stroke: string
  fill: string
  textFill: string
  accent: string
  clickable: boolean
  onClick?: () => void
}) {
  const spec = SUBCIRCUIT_BOX_SPECS[comp.subcircuitName ?? ''] ?? {
    dx: -40,
    dy: -20,
    width: 40,
    height: 40,
    displayTitle: comp.subcircuitName ?? 'MOD',
  }
  const bx = comp.x + spec.dx
  const by = comp.y + spec.dy
  const title = comp.label ?? spec.displayTitle ?? comp.subcircuitName ?? 'MOD'
  const tall = spec.height >= 80 && spec.width <= 40

  return (
    <g
      className={clickable ? 'circ-clickable-block' : undefined}
      onPointerDown={(e) => {
        if (clickable) e.stopPropagation()
      }}
      onClick={clickable ? onClick : undefined}
    >
      <title>{clickable ? `${title} (clic para inspeccionar subcircuito)` : title}</title>
      <rect
        x={bx}
        y={by}
        width={spec.width}
        height={spec.height}
        rx={4}
        fill={fill}
        stroke={clickable ? accent : stroke}
        strokeWidth={1.8}
      />
      {tall ? (
        <text
          x={bx + spec.width / 2}
          y={by + spec.height / 2}
          textAnchor="middle"
          fontSize={11}
          fontWeight={700}
          fontFamily="var(--nm-font-mono)"
          fill={textFill}
          transform={`rotate(-90 ${bx + spec.width / 2} ${by + spec.height / 2})`}
        >
          {title}
        </text>
      ) : (
        <>
          <text
            x={bx + spec.width / 2}
            y={by + (liveLabel ? spec.height / 2 - 2 : spec.height / 2 + 4)}
            textAnchor="middle"
            fontSize={11}
            fontWeight={700}
            fontFamily="var(--nm-font-mono)"
            fill={textFill}
          >
            {title}
          </text>
          {liveLabel && (
            <text
              x={bx + spec.width / 2}
              y={by + spec.height / 2 + 11}
              textAnchor="middle"
              fontSize={9}
              fontWeight={700}
              fontFamily="var(--nm-font-mono)"
              fill={accent}
            >
              {liveLabel}
            </text>
          )}
        </>
      )}
    </g>
  )
}

function PinSymbol({
  comp,
  net,
  stroke,
  fill,
  textFill,
  labelFill,
  onClick,
  onInspect,
  clickable,
}: {
  comp: CircComponent
  net?: CircNetValue
  stroke: string
  fill: string
  textFill: string
  labelFill: string
  onClick?: () => void
  onInspect?: (desc: string | null) => void
  clickable?: boolean
}) {
  const facing = comp.facing ?? 'east'
  const w = comp.width ?? 1
  const val = net?.value ?? 0
  const isOne = w === 1 && Boolean(net?.active)
  const isClock = comp.kind === 'Clock'
  const txt = isClock ? (isOne ? '1' : '0') : formatPinValue(comp, val)
  const boxW = Math.max(24, txt.length * 7.2 + 12)
  const boxH = 18
  const shownLabel = displayPinLabel(comp.label)
  const desc = pinDescription(comp.label)

  const stopAndClick = clickable
    ? {
        className: 'circ-clickable-pin',
        onPointerDown: (e: ReactPointerEvent<SVGGElement>) => e.stopPropagation(),
        onMouseEnter: () => {
          if (desc) onInspect?.(desc)
        },
        onMouseLeave: () => {
          if (desc) onInspect?.(null)
        },
        onClick: () => {
          if (desc) onInspect?.(desc)
          onClick?.()
        },
      }
    : desc
      ? {
          onMouseEnter: () => onInspect?.(desc),
          onMouseLeave: () => onInspect?.(null),
        }
      : {}

  if (facing === 'north' || facing === 'south') {
    const bw = Math.max(22, w > 1 ? txt.length * 7 + 8 : 22)
    const bh = 26
    const dir = facing === 'north' ? 1 : -1
    const tipY = comp.y
    const neckY = comp.y + dir * 7
    const endY = comp.y + dir * bh
    const isLongNorth = facing === 'north' && Boolean(shownLabel && shownLabel.length >= 6)
    return (
      <g {...stopAndClick}>
        {(clickable || desc) && (
          <title>{desc ?? `${shownLabel ?? 'Pin'} (clic para alternar)`}</title>
        )}
        <polygon
          points={`${comp.x},${tipY} ${comp.x + bw / 2},${neckY} ${comp.x + bw / 2},${endY} ${comp.x - bw / 2},${endY} ${comp.x - bw / 2},${neckY}`}
          fill={isOne ? 'var(--nm-signal-on)' : fill}
          stroke={isOne ? 'var(--nm-wire-active)' : clickable ? 'var(--nm-accent)' : stroke}
          strokeWidth={1.8}
        />
        <text
          x={comp.x}
          y={comp.y + dir * 18 + (dir < 0 ? 4 : 1)}
          textAnchor="middle"
          fontSize={10}
          fontWeight={700}
          fontFamily="var(--nm-font-mono)"
          fill={isOne ? 'var(--nm-accent-text)' : textFill}
        >
          {txt}
        </text>
        {shownLabel && (
          <text
            x={comp.x}
            y={endY + dir * (isLongNorth ? 11 : 13)}
            textAnchor={isLongNorth ? 'end' : 'middle'}
            fontSize={isLongNorth ? 10 : 12}
            fontWeight={700}
            fontFamily="var(--nm-font-mono)"
            fill={labelFill}
            transform={isLongNorth ? `rotate(-35 ${comp.x} ${endY + 11})` : undefined}
          >
            {shownLabel}
          </text>
        )}
      </g>
    )
  }

  if (facing === 'west') {
    const pts = `${comp.x},${comp.y} ${comp.x + 7},${comp.y - boxH / 2} ${comp.x + boxW},${comp.y - boxH / 2} ${comp.x + boxW},${comp.y + boxH / 2} ${comp.x + 7},${comp.y + boxH / 2}`
    return (
      <g {...stopAndClick}>
        {(clickable || desc) && (
          <title>{desc ?? `${shownLabel ?? (isClock ? 'CLK' : 'Pin')} (clic para alternar)`}</title>
        )}
        <polygon
          points={pts}
          fill={isOne ? 'var(--nm-signal-on)' : fill}
          stroke={isOne ? 'var(--nm-wire-active)' : clickable ? 'var(--nm-accent)' : stroke}
          strokeWidth={1.8}
        />
        <text
          x={comp.x + 7 + (boxW - 7) / 2}
          y={comp.y + 3.5}
          textAnchor="middle"
          fontSize={10}
          fontWeight={700}
          fontFamily="var(--nm-font-mono)"
          fill={isOne ? 'var(--nm-accent-text)' : textFill}
        >
          {txt}
        </text>
        {(shownLabel || isClock) && (
          <text
            x={comp.x + boxW + 7}
            y={comp.y + 4}
            textAnchor="start"
            fontSize={12}
            fontWeight={700}
            fontFamily="var(--nm-font-mono)"
            fill={labelFill}
          >
            {shownLabel ?? 'CLK'}
          </text>
        )}
      </g>
    )
  }

  const pts = `${comp.x},${comp.y} ${comp.x - 7},${comp.y - boxH / 2} ${comp.x - boxW},${comp.y - boxH / 2} ${comp.x - boxW},${comp.y + boxH / 2} ${comp.x - 7},${comp.y + boxH / 2}`
  return (
    <g {...stopAndClick}>
      {(clickable || desc) && (
        <title>{desc ?? `${shownLabel ?? (isClock ? 'CLK' : 'Pin')} (clic para alternar)`}</title>
      )}
      <polygon
        points={pts}
        fill={isOne ? 'var(--nm-signal-on)' : fill}
        stroke={isOne ? 'var(--nm-wire-active)' : clickable ? 'var(--nm-accent)' : stroke}
        strokeWidth={1.8}
      />
      <text
        x={comp.x - 7 - (boxW - 7) / 2}
        y={comp.y + 3.5}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        fontFamily="var(--nm-font-mono)"
        fill={isOne ? 'var(--nm-accent-text)' : textFill}
      >
        {txt}
      </text>
      {(shownLabel || isClock) && (
        <text
          x={comp.x - boxW - 7}
          y={comp.y + 4}
          textAnchor="end"
          fontSize={12}
          fontWeight={700}
          fontFamily="var(--nm-font-mono)"
          fill={labelFill}
        >
          {shownLabel ?? 'CLK'}
        </text>
      )}
    </g>
  )
}

export function CircSchematicView({
  diagram,
  overrides,
  theme = 'dark',
  onToggleInput,
  onSelectSubcircuit,
  canNavigate,
}: Props) {
  const isLight = theme === 'light'

  const evalState = useMemo(
    () => evaluateCircDiagram(diagram, overrides),
    [diagram, overrides],
  )

  const bounds = useMemo(() => {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    const include = (x: number, y: number) => {
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
    for (const [x1, y1, x2, y2] of diagram.wires) {
      include(x1, y1)
      include(x2, y2)
    }
    for (const c of diagram.components) {
      include(c.x - 60, c.y - 30)
      include(c.x + (c.kind === 'RAM' ? 250 : 90), c.y + (c.kind === 'RAM' ? 120 : 50))
    }
    return {
      x: minX - 24,
      y: minY - 24,
      w: Math.max(200, maxX - minX + 48),
      h: Math.max(200, maxY - minY + 48),
    }
  }, [diagram])

  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [pinInfo, setPinInfo] = useState<string | null>(null)
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null)

  useEffect(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
    setPinInfo(null)
  }, [diagram])

  const handleWheel = useCallback((e: ReactWheelEvent<SVGSVGElement>) => {
    e.preventDefault()
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12
    setZoom((z) => Math.max(0.45, Math.min(3.5, z * factor)))
  }, [])

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (e.button !== 0) return
      dragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    [pan],
  )

  const handlePointerMove = useCallback((e: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setPan({ x: dragRef.current.panX + dx, y: dragRef.current.panY + dy })
  }, [])

  const handlePointerUp = useCallback((e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragRef.current) {
      dragRef.current = null
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // ignore
      }
    }
  }, [])

  const resetView = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  const colors = {
    dot: 'var(--nm-border)',
    wireOff: 'var(--nm-wire)',
    wireOn: 'var(--nm-wire-active)',
    bus: isLight ? 'var(--nm-text)' : 'var(--nm-muted)',
    compStroke: 'var(--nm-border-strong)',
    compFill: 'var(--nm-surface)',
    text: 'var(--nm-text)',
    blueText: 'var(--nm-accent)',
    accent: 'var(--nm-accent)',
    ledOn: 'var(--nm-warn)',
  }

  const getWireStroke = (net?: CircNetValue): { stroke: string; width: number } => {
    if (net && net.width > 1) {
      return { stroke: colors.bus, width: 3.1 }
    }
    if (net?.active) {
      return { stroke: colors.wireOn, width: 2.4 }
    }
    return { stroke: colors.wireOff, width: 1.9 }
  }

  return (
    <div className="circ-schematic-viewport" aria-label={`Esquema lógico ${diagram.name}`}>
      <svg
        className="circ-schematic-svg"
        viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`}
        preserveAspectRatio="xMidYMid meet"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <defs>
          <pattern id="circ-grid-dots" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="0" cy="0" r="0.9" fill={colors.dot} />
          </pattern>
        </defs>
        <rect
          x={bounds.x - 1000}
          y={bounds.y - 1000}
          width={bounds.w + 2000}
          height={bounds.h + 2000}
          fill="url(#circ-grid-dots)"
        />
        <g
          transform={`translate(${pan.x / zoom}, ${pan.y / zoom}) translate(${bounds.x + bounds.w / 2}, ${bounds.y + bounds.h / 2}) scale(${zoom}) translate(${-(bounds.x + bounds.w / 2)}, ${-(bounds.y + bounds.h / 2)})`}
        >
          {/* Cables ortogonales con color de señal en vivo */}
          <g className="circ-wires-layer">
            {diagram.wires.map(([x1, y1, x2, y2], idx) => {
              const net = evalState.pointValues.get(ptKey(x1, y1))
              const { stroke, width } = getWireStroke(net)
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={stroke}
                  strokeWidth={width}
                  strokeLinecap="round"
                />
              )
            })}
          </g>

          {/* Puntos de unión en T */}
          <g className="circ-junctions-layer">
            {evalState.junctions.map((j) => {
              const net = evalState.pointValues.get(j.key)
              const { stroke } = getWireStroke(net)
              return <circle key={j.key} cx={j.x} cy={j.y} r={3} fill={stroke} />
            })}
          </g>

          {/* Componentes individuales */}
          <g className="circ-components-layer">
            {diagram.components.map((comp) => {
              const net = evalState.compValues.get(comp.id)
              if (
                comp.kind === 'AND Gate' ||
                comp.kind === 'OR Gate' ||
                comp.kind === 'NOT Gate' ||
                comp.kind === 'XOR Gate' ||
                comp.kind === 'NAND Gate' ||
                comp.kind === 'NOR Gate'
              ) {
                return (
                  <GateSymbol
                    key={comp.id}
                    comp={comp}
                    stroke={net?.active ? colors.wireOn : colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                  />
                )
              }
              if (comp.kind === 'Decoder') {
                return (
                  <DecoderSymbol
                    key={comp.id}
                    comp={comp}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                  />
                )
              }
              if (comp.kind === 'Multiplexer') {
                return (
                  <MultiplexerSymbol
                    key={comp.id}
                    comp={comp}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                  />
                )
              }
              if (comp.kind === 'Adder') {
                return (
                  <AdderSymbol
                    key={comp.id}
                    comp={comp}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                  />
                )
              }
              if (comp.kind === 'J-K Flip-Flop') {
                return (
                  <JkFlipFlopSymbol
                    key={comp.id}
                    comp={comp}
                    val={net?.value ?? 0}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                    activeStroke={colors.wireOn}
                  />
                )
              }
              if (comp.kind === 'Splitter') {
                return (
                  <SplitterSymbol
                    key={comp.id}
                    comp={comp}
                    stroke={colors.bus}
                    textFill={colors.text}
                  />
                )
              }
              if (comp.kind === 'Counter') {
                return (
                  <CounterSymbol
                    key={comp.id}
                    comp={comp}
                    val={net?.value ?? 0}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                  />
                )
              }
              if (comp.kind === 'Constant') {
                return (
                  <text
                    key={comp.id}
                    x={comp.x}
                    y={comp.y - 4}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={700}
                    fontFamily="var(--nm-font-mono)"
                    fill={colors.text}
                  >
                    {comp.constValue ?? 0}
                  </text>
                )
              }
              if (comp.kind === 'LED') {
                const on = Boolean(net?.active)
                return (
                  <g key={comp.id}>
                    <circle
                      cx={comp.x + 10}
                      cy={comp.y}
                      r={7}
                      fill={on ? colors.ledOn : colors.compFill}
                      stroke={on ? colors.ledOn : colors.compStroke}
                      strokeWidth={1.8}
                    />
                    {comp.label && (
                      <text
                        x={comp.x + 22}
                        y={comp.y + 4}
                        fontSize={11}
                        fontWeight={700}
                        fontFamily="var(--nm-font-mono)"
                        fill={on ? colors.ledOn : colors.text}
                      >
                        {comp.label}
                      </text>
                    )}
                  </g>
                )
              }
              if (comp.kind === 'RAM') {
                const clickable = Boolean(onSelectSubcircuit && canNavigate?.(comp))
                return (
                  <RamSymbol
                    key={comp.id}
                    comp={comp}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                    accent={colors.accent}
                    clickable={clickable}
                    onClick={clickable ? () => onSelectSubcircuit?.(comp) : undefined}
                  />
                )
              }
              if (comp.kind === 'Subcircuit') {
                const clickable = Boolean(onSelectSubcircuit && canNavigate?.(comp))
                const liveLabel = overrides.subcircuitLabels?.[ptKey(comp.x, comp.y)]
                return (
                  <SubcircuitSymbol
                    key={comp.id}
                    comp={comp}
                    liveLabel={liveLabel}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                    accent={colors.accent}
                    clickable={clickable}
                    onClick={clickable ? () => onSelectSubcircuit?.(comp) : undefined}
                  />
                )
              }
              if (comp.kind === 'Pin' || comp.kind === 'Clock') {
                const canClick = Boolean(
                  onToggleInput && !comp.isOutput && (comp.width ?? 1) === 1,
                )
                return (
                  <PinSymbol
                    key={comp.id}
                    comp={comp}
                    net={net}
                    stroke={colors.compStroke}
                    fill={colors.compFill}
                    textFill={colors.text}
                    labelFill={colors.blueText}
                    clickable={canClick}
                    onInspect={setPinInfo}
                    onClick={canClick ? () => onToggleInput?.(comp) : undefined}
                  />
                )
              }
              return null
            })}
          </g>

          {/* Solo estructuras del circuito (sin etiquetas textuales flotantes por fuera) */}
        </g>
      </svg>

      {pinInfo && (
        <div className="circ-pin-info-pill" role="status">
          {pinInfo}
        </div>
      )}

      <div className="circ-zoom-controls" role="group" aria-label="Controles de zoom">
        <button type="button" title="Acercar" onClick={() => setZoom((z) => Math.min(3.5, z * 1.2))}>
          +
        </button>
        <button type="button" title="Alejar" onClick={() => setZoom((z) => Math.max(0.45, z / 1.2))}>
          −
        </button>
        <button type="button" title="Ajustar vista" onClick={resetView}>
          ⊞
        </button>
      </div>
    </div>
  )
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:57:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:14:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:35:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:40:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:45:00 -05:00
