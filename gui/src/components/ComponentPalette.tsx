import { useState, type ReactNode } from 'react'
import { AnsiGateSymbol, AnsiPinSymbol, type ModuleData } from './ModuleNode'
import type { CpuSubcircuitId } from '../data/cpuSubcircuits'

export type PaletteItem = {
  idPrefix: string
  title: string
  family: ModuleData['family']
  defaultValue: string
  subtitle?: string
  gateKind?: ModuleData['gateKind']
}

const gateItems: PaletteItem[] = [
  { idPrefix: 'and', title: 'AND', family: 'gate', defaultValue: '0 & 0 → 0', gateKind: 'AND' },
  { idPrefix: 'nand', title: 'NAND', family: 'gate', defaultValue: '!(0 & 0) → 1', gateKind: 'NAND' },
  { idPrefix: 'or', title: 'OR', family: 'gate', defaultValue: '0 | 0 → 0', gateKind: 'OR' },
  { idPrefix: 'nor', title: 'NOR', family: 'gate', defaultValue: '!(0 | 0) → 1', gateKind: 'NOR' },
  { idPrefix: 'not', title: 'NOT', family: 'gate', defaultValue: '!0 → 1', gateKind: 'NOT' },
  { idPrefix: 'xor', title: 'XOR', family: 'gate', defaultValue: '0 ^ 0 → 0', gateKind: 'XOR' },
]

const ioItems: PaletteItem[] = [
  { idPrefix: 'pin-in', title: 'Pin IN', family: 'pin', defaultValue: '0', subtitle: 'Entrada' },
  { idPrefix: 'pin-out', title: 'Pin OUT', family: 'pin', defaultValue: '0', subtitle: 'Salida' },
]

type ModuleNavEntry = {
  id: 'pc-root' | CpuSubcircuitId
  label: string
  hint?: string
}

const topLevelCpuModules: ModuleNavEntry[] = [
  { id: 'pc-root', label: 'General', hint: 'Nivel superior (PC.circ)' },
  { id: 'control', label: 'UNDCTRL', hint: 'Unidad de Control (UC)' },
  { id: 'memory', label: 'RAM', hint: '4096 × 16 · Memoria' },
]

const moduleNavTree: Array<{
  id: string
  label: string
  items: ModuleNavEntry[]
}> = [
  {
    id: 'alu',
    label: 'ALU',
    items: [
      { id: 'alu', label: 'ALU16Bits', hint: 'Nivel 1 ALU (16 bits)' },
      { id: 'alu4', label: 'ALU4bits', hint: 'Nivel 2 ALU (4 bits)' },
      { id: 'alu1', label: 'ALU1Bit', hint: 'Nivel 3 ALU (1 bit)' },
    ],
  },
  {
    id: 'bus',
    label: 'Bus',
    items: [
      { id: 'bus', label: 'Bus16Bits', hint: 'Nivel 1 Bus (16 bits)' },
      { id: 'bus8-0l', label: 'Bus8Bits', hint: 'Nivel 2 Bus (8 bits)' },
    ],
  },
  {
    id: 'registros',
    label: 'Registros',
    items: [
      { id: 'ar', label: 'AR', hint: 'RegLCI12Bits' },
      { id: 'pc', label: 'PC', hint: 'RegLCI12Bits' },
      { id: 'dr', label: 'DR', hint: 'RegLCI16Bits' },
      { id: 'ac', label: 'AC', hint: 'RegLCI16Bits' },
      { id: 'ir', label: 'IR', hint: 'RegLCI16Bits' },
      { id: 'tr', label: 'TR', hint: 'RegLCI16Bits' },
      { id: 'stack', label: 'SP', hint: 'Puntero de Pila' },
      { id: 'modreg-ar-0', label: 'Registro 4 bits', hint: 'Nivel 2 Registros (ModReg4Bits)' },
    ],
  },
]

type Props = {
  mode: 'empty' | 'cpu'
  topControls?: ReactNode
  statusNote?: string
  activeModuleId?: 'pc-root' | CpuSubcircuitId
  onSelectModule?: (moduleId: 'pc-root' | CpuSubcircuitId) => void
  onAdd: (item: PaletteItem) => void
  onClearCanvas: () => void
}

export function ComponentPalette({
  mode,
  topControls,
  statusNote,
  activeModuleId = 'pc-root',
  onSelectModule,
  onAdd,
  onClearCanvas,
}: Props) {
  const [openGates, setOpenGates] = useState(true)
  const [openIo, setOpenIo] = useState(true)
  const [openModules, setOpenModules] = useState(true)
  const [openSubgroups, setOpenSubgroups] = useState<Record<string, boolean>>({
    alu: false,
    bus: false,
    registros: false,
  })

  function toggleSubgroup(id: string) {
    setOpenSubgroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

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
          <div className="palette-group">
            <button
              type="button"
              className="palette-group-toggle"
              aria-expanded={openGates}
              onClick={() => setOpenGates((v) => !v)}
            >
              <span>Compuertas</span>
              <span className={`palette-dot ${!openGates ? 'on' : ''}`} aria-hidden="true" />
            </button>
            {openGates && (
              <div className="palette-items palette-items-2col">
                {gateItems.map((item) => (
                  <button
                    key={item.idPrefix}
                    type="button"
                    className="palette-btn palette-icon-btn"
                    title={item.title}
                    aria-label={item.title}
                    onClick={() => onAdd(item)}
                  >
                    {item.gateKind && <AnsiGateSymbol kind={item.gateKind} className="palette-ansi-svg" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="palette-group">
            <button
              type="button"
              className="palette-group-toggle"
              aria-expanded={openIo}
              onClick={() => setOpenIo((v) => !v)}
            >
              <span>E/S</span>
              <span className={`palette-dot ${!openIo ? 'on' : ''}`} aria-hidden="true" />
            </button>
            {openIo && (
              <div className="palette-items palette-items-2col">
                {ioItems.map((item) => (
                  <button
                    key={item.idPrefix}
                    type="button"
                    className="palette-btn palette-icon-btn"
                    title={item.title}
                    aria-label={item.title}
                    onClick={() => onAdd(item)}
                  >
                    <AnsiPinSymbol
                      direction={item.idPrefix === 'pin-out' ? 'out' : 'in'}
                      value="0"
                      compact
                      className="palette-ansi-svg"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {mode === 'cpu' && (
            <div className="palette-group">
              <button
                type="button"
                className="palette-group-toggle"
                aria-expanded={openModules}
                onClick={() => setOpenModules((v) => !v)}
              >
                <span>Computadora</span>
                <span className={`palette-dot ${!openModules ? 'on' : ''}`} aria-hidden="true" />
              </button>
              {openModules && (
                <div className="palette-hierarchy">
                  <div className="palette-items">
                    {topLevelCpuModules.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        className={`palette-btn ${activeModuleId === entry.id ? 'active' : ''}`}
                        title={entry.hint ? `${entry.label} (${entry.hint})` : entry.label}
                        aria-label={entry.label}
                        onClick={() => onSelectModule?.(entry.id)}
                      >
                        {entry.label}
                      </button>
                    ))}
                  </div>
                  {moduleNavTree.map((sub) => {
                    const isOpen = Boolean(openSubgroups[sub.id])
                    return (
                      <div className="palette-subgroup" key={sub.id}>
                        <button
                          type="button"
                          className="palette-subgroup-toggle"
                          aria-expanded={isOpen}
                          onClick={() => toggleSubgroup(sub.id)}
                        >
                          <span>{sub.label}</span>
                          <span className={`palette-dot ${!isOpen ? 'on' : ''}`} aria-hidden="true" />
                        </button>
                        {isOpen && (
                          <div className="palette-items">
                            {sub.items.map((entry) => (
                              <button
                                key={entry.id}
                                type="button"
                                className={`palette-btn ${activeModuleId === entry.id ? 'active' : ''}`}
                                title={entry.hint ? `${entry.label} (${entry.hint})` : entry.label}
                                aria-label={entry.label}
                                onClick={() => onSelectModule?.(entry.id)}
                              >
                                {entry.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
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
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-15 19:25:47 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:07:40 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:11:59 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:45:26 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:50:59 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:00:55 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:16:44 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:16:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:27:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:45:00 -05:00
