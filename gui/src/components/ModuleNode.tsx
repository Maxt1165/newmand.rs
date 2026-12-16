import { memo, useEffect, useState } from 'react'
import { Handle, NodeResizer, Position, type Node, type NodeProps } from '@xyflow/react'

export type ModuleData = {
  title: string
  value: string
  family:
    | 'register'
    | 'memory'
    | 'logic'
    | 'bus'
    | 'control'
    | 'stack'
    | 'gate'
    | 'pin'
    | 'clock'
    | 'timing'
    | 'note'
    | 'mux2'
    | 'mux4'
    | 'demux2'
    | 'demux4'
    | 'decoder2x4'
    | 'decoder3x8'
    | 'encoder4x2'
    | 'encoder4x2-priority'
    | 'subcircuit'
    | 'half_adder'
    | 'full_adder'
    | 'adder_subtractor4'
    | 'latch_sr_nand'
    | 'latch_sr_nor'
    | 'flipflop_sr'
    | 'flipflop_d'
    | 'flipflop_jk'
    | 'flipflop_t'
    | 'register4'
    | 'register_load4'
    | 'counter_async4'
    | 'counter_sync4'
  subtitle?: string
  gateKind?: 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR'
  shape?: 'default' | 'mux' | 'ff' | 'splitter'
  activeBit?: number
  active?: boolean
  error?: boolean
  compactCpu?: boolean
  fixedSize?: boolean
  canResize?: boolean
  canInlineEdit?: boolean
  onInlineRename?: (nodeId: string, nextTitle: string) => void
  toggleable?: boolean
  toggled?: boolean
  toggleDisabled?: boolean
  onToggle?: (nodeId: string) => void
  definitionId?: string
  customPorts?: {
    inputs: Array<{ id: string; label: string }>
    outputs: Array<{ id: string; label: string }>
  }
  pinDirection?: 'in' | 'out'
}

function isPinOut(title: string): boolean {
  const upper = title.toUpperCase()
  return upper.includes('OUT') || upper.includes('SAL')
}

export function AnsiGateSymbol({
  kind,
  className = 'ansi-gate-svg',
}: {
  kind: NonNullable<ModuleData['gateKind']>
  className?: string
}) {
  return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true">
      {kind === 'AND' && (
        <>
          <line x1="2" y1="12" x2="14" y2="12" stroke="currentColor" strokeWidth="2.2" />
          <line x1="2" y1="28" x2="14" y2="28" stroke="currentColor" strokeWidth="2.2" />
          <path d="M14 6 H32 A14 14 0 0 1 32 34 H14 Z" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <line x1="46" y1="20" x2="62" y2="20" stroke="currentColor" strokeWidth="2.2" />
        </>
      )}
      {kind === 'OR' && (
        <>
          <line x1="2" y1="12" x2="15" y2="12" stroke="currentColor" strokeWidth="2.2" />
          <line x1="2" y1="28" x2="15" y2="28" stroke="currentColor" strokeWidth="2.2" />
          <path
            d="M12 6 Q22 20 12 34 Q34 34 48 20 Q34 6 12 6 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <line x1="48" y1="20" x2="62" y2="20" stroke="currentColor" strokeWidth="2.2" />
        </>
      )}
      {kind === 'XOR' && (
        <>
          <line x1="2" y1="12" x2="11" y2="12" stroke="currentColor" strokeWidth="2.2" />
          <line x1="2" y1="28" x2="11" y2="28" stroke="currentColor" strokeWidth="2.2" />
          <path d="M8 6 Q18 20 8 34" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path
            d="M15 6 Q25 20 15 34 Q37 34 50 20 Q37 6 15 6 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <line x1="50" y1="20" x2="62" y2="20" stroke="currentColor" strokeWidth="2.2" />
        </>
      )}
      {kind === 'NOT' && (
        <>
          <line x1="2" y1="20" x2="14" y2="20" stroke="currentColor" strokeWidth="2.2" />
          <path d="M14 7 L40 20 L14 33 Z" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="44" cy="20" r="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <line x1="48" y1="20" x2="62" y2="20" stroke="currentColor" strokeWidth="2.2" />
        </>
      )}
      {kind === 'NAND' && (
        <>
          <line x1="2" y1="12" x2="12" y2="12" stroke="currentColor" strokeWidth="2.2" />
          <line x1="2" y1="28" x2="12" y2="28" stroke="currentColor" strokeWidth="2.2" />
          <path d="M12 6 H28 A14 14 0 0 1 28 34 H12 Z" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="46" cy="20" r="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <line x1="50" y1="20" x2="62" y2="20" stroke="currentColor" strokeWidth="2.2" />
        </>
      )}
      {kind === 'NOR' && (
        <>
          <line x1="2" y1="12" x2="13" y2="12" stroke="currentColor" strokeWidth="2.2" />
          <line x1="2" y1="28" x2="13" y2="28" stroke="currentColor" strokeWidth="2.2" />
          <path
            d="M10 6 Q20 20 10 34 Q30 34 42 20 Q30 6 10 6 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <circle cx="46" cy="20" r="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <line x1="50" y1="20" x2="62" y2="20" stroke="currentColor" strokeWidth="2.2" />
        </>
      )}
    </svg>
  )
}

export function AnsiPinSymbol({
  direction,
  value = '0',
  active = false,
  compact = false,
  className = 'ansi-pin-svg',
}: {
  direction: 'in' | 'out'
  value?: '0' | '1'
  active?: boolean
  compact?: boolean
  className?: string
}) {
  const isOne = value === '1' || active
  return (
    <svg className={className} viewBox="0 0 60 32" aria-hidden="true">
      {direction === 'in' ? (
        <>
          <path d="M6 6 H38 L50 16 L38 26 H6 Z" fill="var(--nm-surface)" stroke="currentColor" strokeWidth="2.2" />
          <line x1="50" y1="16" x2="58" y2="16" stroke="currentColor" strokeWidth="2.4" />
          <ellipse
            cx="24"
            cy="16"
            rx={compact ? 6.5 : 8}
            ry={compact ? 7 : 9}
            fill={isOne ? '#16a34a' : '#14532d'}
          />
          <text
            x="24"
            y="16"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontSize={compact ? '10' : '12'}
            fontFamily="ui-monospace, monospace"
            fontWeight="700"
          >
            {compact ? '0' : value}
          </text>
        </>
      ) : (
        <>
          <line x1="2" y1="16" x2="10" y2="16" stroke="currentColor" strokeWidth="2.4" />
          <path d="M10 6 H42 L54 16 L42 26 H10 Z" fill="var(--nm-surface)" stroke="currentColor" strokeWidth="2.2" />
          <text
            x="29"
            y="16"
            textAnchor="middle"
            dominantBaseline="central"
            fill={isOne ? '#16a34a' : 'currentColor'}
            fontSize={compact ? '10' : '12'}
            fontFamily="ui-monospace, monospace"
            fontWeight="700"
          >
            {compact ? '0' : value}
          </text>
        </>
      )}
    </svg>
  )
}

function ModuleNode({ id, data, selected }: NodeProps<Node<ModuleData>>) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(data.title)

  useEffect(() => {
    setDraft(data.title)
  }, [data.title])

  const ports: Record<string, { inputs: string[]; outputs: string[] }> = {
    mux2: { inputs: ['d0', 'd1', 'sel'], outputs: ['y'] },
    mux4: { inputs: ['d0', 'd1', 'd2', 'd3', 's1', 's0'], outputs: ['y'] },
    demux2: { inputs: ['d', 'sel'], outputs: ['y0', 'y1'] },
    demux4: { inputs: ['d', 's1', 's0'], outputs: ['y0', 'y1', 'y2', 'y3'] },
    decoder2x4: { inputs: ['a1', 'a0'], outputs: ['y0', 'y1', 'y2', 'y3'] },
    decoder3x8: { inputs: ['a2', 'a1', 'a0'], outputs: Array.from({ length: 8 }, (_, i) => `y${i}`) },
    encoder4x2: { inputs: ['x0', 'x1', 'x2', 'x3'], outputs: ['b1', 'b0'] },
    'encoder4x2-priority': { inputs: ['x0', 'x1', 'x2', 'x3'], outputs: ['b1', 'b0'] },
    clock: { inputs: [], outputs: ['out'] },
    half_adder: { inputs: ['a', 'b'], outputs: ['s', 'c'] },
    full_adder: { inputs: ['a', 'b', 'ci'], outputs: ['s', 'co'] },
    adder_subtractor4: {
      inputs: ['a0', 'a1', 'a2', 'a3', 'b0', 'b1', 'b2', 'b3', 'm'],
      outputs: ['s0', 's1', 's2', 's3', 'co'],
    },
    latch_sr_nand: { inputs: ['r_n', 's_n'], outputs: ['q', 'q_bar'] },
    latch_sr_nor: { inputs: ['r', 's'], outputs: ['q', 'q_bar'] },
    flipflop_sr: { inputs: ['s', 'r', 'clk'], outputs: ['q', 'q_bar'] },
    flipflop_d: { inputs: ['d', 'clk'], outputs: ['q', 'q_bar'] },
    flipflop_jk: { inputs: ['j', 'k', 'clk'], outputs: ['q', 'q_bar'] },
    flipflop_t: { inputs: ['t', 'clk'], outputs: ['q', 'q_bar'] },
    register4: { inputs: ['e0', 'e1', 'e2', 'e3', 'reset_n', 'clk'], outputs: ['q0', 'q1', 'q2', 'q3'] },
    register_load4: { inputs: ['e0', 'e1', 'e2', 'e3', 'load', 'clk'], outputs: ['q0', 'q1', 'q2', 'q3'] },
    counter_async4: { inputs: ['clk'], outputs: ['q0', 'q1', 'q2', 'q3'] },
    counter_sync4: { inputs: ['enable', 'clk'], outputs: ['q0', 'q1', 'q2', 'q3'] },
  }

  const portSet =
    ports[data.family] ??
    (data.family === 'subcircuit' && data.customPorts
      ? {
          inputs: data.customPorts.inputs.map((port) => port.id),
          outputs: data.customPorts.outputs.map((port) => port.id),
        }
      : undefined)
  if (portSet) {
    return (
      <div className={`ansi-node combinational-node ${selected ? 'selected' : ''}`} title={data.title}>
        <strong className="combinational-title">{data.title}</strong>
        <div
          className="combinational-ports"
          style={{ minHeight: `${Math.max(portSet.inputs.length, portSet.outputs.length) * 16}px` }}
        >
          <div className="combinational-port-column">
            {portSet.inputs.map((port, index) => (
              <div
                className="combinational-port"
                key={port}
                style={{ top: `${((index + 1) / (portSet.inputs.length + 1)) * 100}%` }}
              >
                <Handle id={port} type="target" position={Position.Left} />
                <small>{data.customPorts?.inputs.find((candidate) => candidate.id === port)?.label ?? port}</small>
              </div>
            ))}
          </div>
          <div className="combinational-port-column">
            {portSet.outputs.map((port, index) => (
              <div
                className="combinational-port output"
                key={port}
                style={{ top: `${((index + 1) / (portSet.outputs.length + 1)) * 100}%` }}
              >
                <small>{data.customPorts?.outputs.find((candidate) => candidate.id === port)?.label ?? port}</small>
                <Handle id={port} type="source" position={Position.Right} />
              </div>
            ))}
          </div>
        </div>
        <code className="combinational-value">{data.value}</code>
      </div>
    )
  }

  if (data.family === 'gate' && data.gateKind) {
    return (
      <div
        className={`ansi-node ansi-gate ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
        title={data.title}
      >
        <span className="ansi-hover-label">{data.title}</span>
        {data.gateKind === 'NOT' ? (
          <Handle id="in" type="target" position={Position.Left} style={{ top: '50%' }} />
        ) : (
          <>
            <Handle id="in0" type="target" position={Position.Left} style={{ top: '30%' }} />
            <Handle id="in1" type="target" position={Position.Left} style={{ top: '70%' }} />
          </>
        )}
        <AnsiGateSymbol kind={data.gateKind} />
        <Handle id="out" type="source" position={Position.Right} />
      </div>
    )
  }

  if (data.family === 'pin') {
    const dir = data.pinDirection ?? (isPinOut(data.title) ? 'out' : 'in')
    const displayVal: '0' | '1' = data.value === '1' ? '1' : '0'
    return (
      <div
        className={`ansi-node ansi-pin family-pin ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
        title={data.title}
      >
        <span className="ansi-hover-label">{data.title}</span>
        {dir === 'out' && <Handle id="in" type="target" position={Position.Left} />}
        <AnsiPinSymbol direction={dir} value={displayVal} active={Boolean(data.active)} />
        {dir === 'in' && <Handle id="out" type="source" position={Position.Right} />}
      </div>
    )
  }

  if (data.toggleable) {
    return (
      <div
        className={`clk-pin-node ${data.toggled ? 'on' : ''} ${selected ? 'selected' : ''}`}
        title={data.toggleDisabled ? 'Cambia a Modo Interacción para alternar esta señal' : data.title}
      >
        <span className="clk-pin-label">{data.title}</span>
        <button
          type="button"
          className={`module-toggle-btn ${data.toggled ? 'on' : ''}`}
          aria-pressed={Boolean(data.toggled)}
          disabled={Boolean(data.toggleDisabled)}
          onClick={(e) => {
            e.stopPropagation()
            if (data.toggleDisabled) return
            data.onToggle?.(id)
          }}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <span className="module-toggle-dot" aria-hidden="true" />
          {data.toggled ? 'ON' : 'OFF'}
        </button>
        <Handle type="source" position={Position.Right} />
      </div>
    )
  }

  if (data.shape === 'ff') {
    return (
      <div
        className={`jk-ff-node ${data.canResize || data.fixedSize ? 'sized-node' : ''} ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
        title={data.title}
      >
        <NodeResizer isVisible={Boolean(selected && data.canResize)} minWidth={56} minHeight={56} />
        <Handle id="j" type="target" position={Position.Left} style={{ top: '22%' }} />
        <Handle id="clk" type="target" position={Position.Left} style={{ top: '50%' }} />
        <Handle id="k" type="target" position={Position.Left} style={{ top: '78%' }} />
        <svg className="jk-ff-clk-wedge" viewBox="0 0 8 12" aria-label="CLK">
          <polyline points="0,1 7,6 0,11" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <div className="jk-ff-col jk-ff-left">
          <span>J</span>
          <span>K</span>
        </div>
        <div className="jk-ff-center">
          <code>{data.value}</code>
        </div>
        <div className="jk-ff-col jk-ff-right">
          <span>Q</span>
          <span>Q̄</span>
        </div>
        <Handle type="source" position={Position.Right} style={{ top: '28%' }} />
      </div>
    )
  }

  const allowInlineEdit = Boolean(
    data.canInlineEdit && (data.family === 'note' || (data.compactCpu && (data.family === 'register' || data.family === 'stack'))),
  )

  function commitRename() {
    setEditing(false)
    const trimmed = draft.trim()
    if (trimmed && trimmed !== data.title) {
      data.onInlineRename?.(id, trimmed)
    } else {
      setDraft(data.title)
    }
  }

  if (data.family === 'note') {
    return (
      <div className={`note-node ${selected ? 'selected' : ''}`}>
        <NodeResizer isVisible={Boolean(selected && data.canResize)} minWidth={60} minHeight={28} />
        {editing && allowInlineEdit ? (
          <input
            className="module-inline-input"
            value={draft}
            autoFocus
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename()
              if (e.key === 'Escape') {
                setDraft(data.title)
                setEditing(false)
              }
            }}
          />
        ) : (
          <span
            className="note-node-text"
            title={allowInlineEdit ? 'Doble clic para editar texto' : undefined}
            onDoubleClick={(e) => {
              if (!allowInlineEdit) return
              e.stopPropagation()
              setDraft(data.title)
              setEditing(true)
            }}
          >
            {data.title}
          </span>
        )}
      </div>
    )
  }

  const shapeClass = data.shape && data.shape !== 'default' ? `shape-${data.shape}` : ''

  return (
    <article
      className={`module-node family-${data.family} ${shapeClass} ${data.compactCpu ? 'compact-cpu' : ''} ${data.canResize || data.fixedSize ? 'sized-node' : ''} ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
    >
      <NodeResizer isVisible={Boolean(selected && data.canResize)} minWidth={64} minHeight={36} />
      {data.compactCpu ? (
        <Handle id="left" type="target" position={Position.Left} />
      ) : (
        <>
          <Handle id="left-1" type="target" position={Position.Left} style={{ top: '25%' }} />
          <Handle id="left" type="target" position={Position.Left} style={{ top: '50%' }} />
          <Handle id="left-2" type="target" position={Position.Left} style={{ top: '75%' }} />
        </>
      )}
      <Handle id="top" type="source" position={Position.Top} />
      {!data.compactCpu && (data.family === 'timing' || data.subtitle) && (
        <div className="module-node-head">
          {data.family === 'timing' && <small>Señales de temporización</small>}
          {data.family !== 'timing' && data.subtitle && <span className="module-sub">{data.subtitle}</span>}
        </div>
      )}
      {editing && allowInlineEdit ? (
        <input
          className="module-inline-input"
          value={draft}
          autoFocus
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitRename()
            if (e.key === 'Escape') {
              setDraft(data.title)
              setEditing(false)
            }
          }}
        />
      ) : (
        <strong
          title={allowInlineEdit ? 'Doble clic para editar el nombre' : undefined}
          onDoubleClick={(e) => {
            if (!allowInlineEdit) return
            e.stopPropagation()
            setDraft(data.title)
            setEditing(true)
          }}
        >
          {data.title}
        </strong>
      )}
      {data.family === 'timing' ? (
        <div className="timing-leds timing-leds-4x4" aria-label="Señales T0 a T15">
          {Array.from({ length: 16 }, (_, bit) => (
            <span
              key={bit}
              className={`timing-led ${bit < 8 ? 'used' : 'unused'} ${data.activeBit === bit ? 'on' : ''}`}
            >
              T{bit}
            </span>
          ))}
        </div>
      ) : (
        !data.compactCpu && <code>{data.value}</code>
      )}
      {data.toggleable && (
        <button
          type="button"
          className={`module-toggle-btn ${data.toggled ? 'on' : ''}`}
          aria-pressed={Boolean(data.toggled)}
          disabled={Boolean(data.toggleDisabled)}
          title={data.toggleDisabled ? 'Cambia a Modo Interacción para alternar esta señal' : undefined}
          onClick={(e) => {
            e.stopPropagation()
            if (data.toggleDisabled) return
            data.onToggle?.(id)
          }}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <span className="module-toggle-dot" aria-hidden="true" />
          {data.toggled ? 'ON' : 'OFF'}
        </button>
      )}
      <Handle id="bottom" type="source" position={Position.Bottom} />
      {data.compactCpu ? (
        <Handle id="right" type="source" position={Position.Right} />
      ) : (
        <>
          <Handle id="right-1" type="source" position={Position.Right} style={{ top: '25%' }} />
          <Handle id="right" type="source" position={Position.Right} style={{ top: '50%' }} />
          <Handle id="right-2" type="source" position={Position.Right} style={{ top: '75%' }} />
        </>
      )}
    </article>
  )
}

export default memo(ModuleNode)

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:04:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:34:34 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-15 19:25:47 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:07:40 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:17:16 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:45:26 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:53:19 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:37:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:35:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:16:44 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:30:57 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:42:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:26:00 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:56:04 -05:00
