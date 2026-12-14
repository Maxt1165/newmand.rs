import { memo } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

export type ModuleData = {
  title: string
  value: string
  family: 'register' | 'memory' | 'logic' | 'bus' | 'control' | 'stack' | 'gate' | 'pin' | 'timing'
  subtitle?: string
  gateKind?: 'AND' | 'OR' | 'NOT' | 'XOR'
  activeBit?: number
  active?: boolean
  error?: boolean
}

function GateSymbol({ kind }: { kind: NonNullable<ModuleData['gateKind']> }) {
  return (
    <svg className="gate-svg" viewBox="0 0 46 28" aria-hidden="true">
      {kind === 'AND' && (
        <path d="M6 4 H22 A10 10 0 0 1 22 24 H6 Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      )}
      {kind === 'OR' && (
        <path d="M6 4 Q14 14 6 24 Q24 24 34 14 Q24 4 6 4 Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      )}
      {kind === 'XOR' && (
        <>
          <path d="M3 4 Q11 14 3 24" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9 4 Q17 14 9 24 Q26 24 36 14 Q26 4 9 4 Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </>
      )}
      {kind === 'NOT' && (
        <>
          <path d="M6 4 L28 14 L6 24 Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="32" cy="14" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </>
      )}
    </svg>
  )
}

function ModuleNode({ data, selected }: NodeProps<Node<ModuleData>>) {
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
      ) : data.family === 'gate' && data.gateKind ? (
        <div className="gate-body">
          <GateSymbol kind={data.gateKind} />
          <code>{data.value}</code>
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
