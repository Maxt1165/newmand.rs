import { memo } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

export type ModuleData = {
  title: string
  value: string
  family: 'register' | 'memory' | 'logic' | 'bus' | 'control' | 'stack' | 'gate' | 'pin' | 'timing'
  subtitle?: string
  gateKind?: 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR'
  activeBit?: number
  active?: boolean
  error?: boolean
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

function ModuleNode({ data, selected }: NodeProps<Node<ModuleData>>) {
  if (data.family === 'gate' && data.gateKind) {
    return (
      <div
        className={`ansi-node ansi-gate ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
        title={data.title}
      >
        <span className="ansi-hover-label">{data.title}</span>
        <Handle type="target" position={Position.Left} />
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

  return (
    <article
      className={`module-node family-${data.family} ${data.active ? 'active' : ''} ${data.error ? 'error' : ''} ${selected ? 'selected' : ''}`}
    >
      <Handle type="target" position={Position.Left} />
      <div className="module-node-head">
        <small>{data.family.toUpperCase()}</small>
        {data.subtitle && <span className="module-sub">{data.subtitle}</span>}
      </div>
      <strong>{data.title}</strong>
      {data.family === 'timing' ? (
        <div className="timing-leds" aria-label="Pulsos T0 a T7">
          {Array.from({ length: 8 }, (_, bit) => (
            <span key={bit} className={`timing-led ${data.activeBit === bit ? 'on' : ''}`}>
              T{bit}
            </span>
          ))}
        </div>
      ) : (
        <code>{data.value}</code>
      )}
      <Handle type="source" position={Position.Right} />
    </article>
  )
}

export default memo(ModuleNode)

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:04:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:34:34 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
