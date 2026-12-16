import { memo, useEffect, useState } from 'react'
import { Handle, NodeResizer, Position, type Node, type NodeProps } from '@xyflow/react'

export type ModuleData = {
  title: string
  value: string
  family: 'register' | 'memory' | 'logic' | 'bus' | 'control' | 'stack' | 'gate' | 'pin' | 'timing' | 'note'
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

  if (data.family === 'gate' && data.gateKind) {
    return (
      <div
        className={`ansi-node ansi-gate ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
        title={data.title}
      >
        <span className="ansi-hover-label">{data.title}</span>
        {data.gateKind === 'NOT' ? (
          <Handle id="in" type="target" position={Position.Left} />
        ) : (
          <>
            <Handle id="a" type="target" position={Position.Left} style={{ top: '30%' }} />
            <Handle id="b" type="target" position={Position.Left} style={{ top: '70%' }} />
          </>
        )}
        <AnsiGateSymbol kind={data.gateKind} />
        <Handle type="source" position={Position.Right} />
      </div>
    )
  }

  if (data.family === 'pin') {
    const dir = isPinOut(data.title) ? 'out' : 'in'
    const displayVal: '0' | '1' = data.value === '1' ? '1' : '0'
    return (
      <div
        className={`ansi-node ansi-pin family-pin ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
        title={data.title}
      >
        <span className="ansi-hover-label">{data.title}</span>
        {dir === 'out' && <Handle type="target" position={Position.Left} />}
        <AnsiPinSymbol direction={dir} value={displayVal} active={Boolean(data.active)} />
        {dir === 'in' && <Handle type="source" position={Position.Right} />}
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
        <svg className="jk-ff-clk-wedge" viewBox="0 0 8 12" aria-label="Reloj">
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
