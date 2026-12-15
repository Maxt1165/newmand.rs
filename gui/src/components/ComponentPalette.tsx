import type { ReactNode } from 'react'
import { AnsiGateSymbol, AnsiPinSymbol, type ModuleData } from './ModuleNode'

export type PaletteItem = {
  idPrefix: string
  title: string
  family: ModuleData['family']
  defaultValue: string
  subtitle?: string
  gateKind?: ModuleData['gateKind']
}

const groups: Array<{ label: string; items: PaletteItem[] }> = [
  {
    label: 'Compuertas',
    items: [
      { idPrefix: 'and', title: 'AND', family: 'gate', defaultValue: '0 & 0 → 0', gateKind: 'AND' },
      { idPrefix: 'or', title: 'OR', family: 'gate', defaultValue: '0 | 0 → 0', gateKind: 'OR' },
      { idPrefix: 'not', title: 'NOT', family: 'gate', defaultValue: '!0 → 1', gateKind: 'NOT' },
      { idPrefix: 'xor', title: 'XOR', family: 'gate', defaultValue: '0 ^ 0 → 0', gateKind: 'XOR' },
      { idPrefix: 'nand', title: 'NAND', family: 'gate', defaultValue: '!(0 & 0) → 1', gateKind: 'NAND' },
      { idPrefix: 'nor', title: 'NOR', family: 'gate', defaultValue: '!(0 | 0) → 1', gateKind: 'NOR' },
    ],
  },
  {
    label: 'E/S',
    items: [
      { idPrefix: 'pin-in', title: 'Pin IN', family: 'pin', defaultValue: '0', subtitle: 'Entrada' },
      { idPrefix: 'pin-out', title: 'Pin OUT', family: 'pin', defaultValue: '0', subtitle: 'Salida' },
    ],
  },
  {
    label: 'Módulos',
    items: [
      { idPrefix: 'reg16', title: 'Reg 16b', family: 'register', defaultValue: '0000h', subtitle: 'L · C · I' },
      { idPrefix: 'reg12', title: 'Reg 12b', family: 'register', defaultValue: '000h', subtitle: 'L · C · I' },
      { idPrefix: 'alu-ext', title: 'ALU', family: 'logic', defaultValue: '0000h', subtitle: 'AND · ADD · SHF' },
      { idPrefix: 'sp-ext', title: 'Pila / SP', family: 'stack', defaultValue: 'SP=000h', subtitle: 'Stack + MUX' },
    ],
  },
]

type Props = {
  mode: 'empty' | 'cpu'
  topControls?: ReactNode
  statusNote?: string
  onAdd: (item: PaletteItem) => void
  onClearCanvas: () => void
}

export function ComponentPalette({ mode, topControls, statusNote, onAdd, onClearCanvas }: Props) {
  return (
    <aside className="component-palette" aria-label="Paleta de componentes">
      {topControls && <div className="palette-top-bar">{topControls}</div>}
      <div className="palette-scroll">
        <div className="palette-head">
          <strong>Componentes</strong>
          {mode === 'empty' && (
            <div className="palette-mode-actions">
              <button type="button" onClick={onClearCanvas} title="Vaciar lienzo para diseño libre">
                Limpiar lienzo
              </button>
            </div>
          )}
        </div>
        <div className="palette-groups">
          {groups.map((group) => {
            const iconGroup = group.items.every((item) => item.family === 'gate' || item.family === 'pin')
            return (
              <div className="palette-group" key={group.label}>
                <small>{group.label}</small>
                <div className={`palette-items ${iconGroup ? 'palette-items-icons' : ''}`}>
                  {group.items.map((item) => {
                    const isGate = item.family === 'gate' && item.gateKind
                    const isPin = item.family === 'pin'
                    return (
                      <button
                        key={item.idPrefix}
                        type="button"
                        className={`palette-btn ${isGate || isPin ? 'palette-icon-btn' : ''}`}
                        title={item.title}
                        aria-label={item.title}
                        onClick={() => onAdd(item)}
                      >
                        {isGate && item.gateKind ? (
                          <AnsiGateSymbol kind={item.gateKind} className="palette-ansi-svg" />
                        ) : isPin ? (
                          <AnsiPinSymbol
                            direction={item.idPrefix === 'pin-out' ? 'out' : 'in'}
                            value="0"
                            compact
                            className="palette-ansi-svg"
                          />
                        ) : (
                          item.title
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {statusNote && (
        <p className="palette-status-note" title={statusNote}>
          {statusNote}
        </p>
      )}
    </aside>
  )
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:04:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:46:53 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:42:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 14:18:00 -05:00
