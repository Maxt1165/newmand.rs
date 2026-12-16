import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { AnsiGateSymbol, AnsiPinSymbol, type ModuleData } from './ModuleNode'
import type { CpuSubcircuitId } from '../data/cpuSubcircuits'
import type { CircuitDefinitionDto } from '../ipc'

export type PaletteItem = {
  idPrefix: string
  title: string
  family: ModuleData['family']
  defaultValue: string
  subtitle?: string
  gateKind?: ModuleData['gateKind']
  definitionId?: string
  customPorts?: ModuleData['customPorts']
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

const clockItem: PaletteItem = {
  idPrefix: 'clock',
  title: 'CLK',
  family: 'clock',
  defaultValue: 'CLK: 0',
  subtitle: 'Pulso manual',
}

type PaletteSection = {
  id: string
  label: string
  items?: PaletteItem[]
  groups?: PaletteSection[]
}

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
      { id: 'alu', label: 'ALU16bits', hint: 'Nivel 1 ALU (16 bits)' },
      { id: 'alu4', label: 'ALU4bits', hint: 'Nivel 2 ALU (4 bits)' },
      { id: 'alu1', label: 'ALU1bit', hint: 'Nivel 3 ALU (1 bit)' },
    ],
  },
  {
    id: 'bus',
    label: 'Bus',
    items: [
      { id: 'bus', label: 'Bus16bits', hint: 'Nivel 1 Bus (16 bits)' },
      { id: 'bus8-0l', label: 'Bus8bits', hint: 'Nivel 2 Bus (8 bits)' },
      { id: 'bus8-0h', label: 'Bus8bits', hint: 'Nivel 2 Bus (8 bits)' },
      { id: 'bus8-1l', label: 'Bus8bits', hint: 'Nivel 2 Bus (8 bits)' },
      { id: 'bus8-1h', label: 'Bus8bits', hint: 'Nivel 2 Bus (8 bits)' },
    ],
  },
  {
    id: 'registros',
    label: 'Registros',
    items: [
      { id: 'ar', label: 'AR', hint: 'RegLCI12bits' },
      { id: 'pc', label: 'PC', hint: 'RegLCI12bits' },
      { id: 'dr', label: 'DR', hint: 'RegLCI16bits' },
      { id: 'ac', label: 'AC', hint: 'RegLCI16bits' },
      { id: 'ir', label: 'IR', hint: 'RegLCI16bits' },
      { id: 'tr', label: 'TR', hint: 'RegLCI16bits' },
      { id: 'stack', label: 'SP', hint: 'Puntero de Pila' },
      { id: 'modreg-ar-0', label: 'Reg 4bits', hint: 'Nivel 2 Registros (ModReg4bits)' },
    ],
  },
]

const emptyModeGroups: PaletteSection[] = [
  {
    id: 'combinacionales',
    label: 'Combinacionales',
    groups: [
      {
        id: 'sumadores',
        label: 'Sumadores',
        items: [
          { idPrefix: 'half-adder', title: 'Sum 1bit', family: 'half_adder', defaultValue: 'S=A⊕B · C=A·B' },
          { idPrefix: 'full-adder', title: 'Sum comp 1bit', family: 'full_adder', defaultValue: 'S=A⊕B⊕Ci' },
          { idPrefix: 'adder-subtractor4', title: 'Sum-Res 4bits', family: 'adder_subtractor4', defaultValue: 'M=0 suma · M=1 resta' },
        ],
      },
      {
        id: 'cod-dec',
        label: 'Codificadores y decodificadores',
        items: [
          { idPrefix: 'encoder4x2', title: 'Cod 4:2', family: 'encoder4x2', defaultValue: 'X0-X3 → B1B0' },
          { idPrefix: 'encoder4x2-priority', title: 'Cod prio 4:2', family: 'encoder4x2-priority', defaultValue: 'Prioridad X3' },
          { idPrefix: 'decoder2x4', title: 'Dec 2:4', family: 'decoder2x4', defaultValue: '1 salida activa' },
          { idPrefix: 'decoder3x8', title: 'Dec 3:8', family: 'decoder3x8', defaultValue: '1 salida activa' },
        ],
      },
      {
        id: 'mux-demux',
        label: 'MUX y DEMUX',
        items: [
          { idPrefix: 'mux2', title: 'MUX 2:1', family: 'mux2', defaultValue: 'Y = Dsel' },
          { idPrefix: 'mux4', title: 'MUX 4:1', family: 'mux4', defaultValue: 'Y = Dsel' },
          { idPrefix: 'demux2', title: 'DEMUX 1:2', family: 'demux2', defaultValue: '1 salida activa' },
          { idPrefix: 'demux4', title: 'DEMUX 1:4', family: 'demux4', defaultValue: '1 salida activa' },
        ],
      },
    ],
  },
  {
    id: 'secuenciales',
    label: 'Secuenciales',
    groups: [
      {
        id: 'flip-flops',
        label: 'Flip-Flops',
        items: [
          { idPrefix: 'latch-sr-nand', title: 'FF-SR NAND', family: 'latch_sr_nand', defaultValue: 'Q=0 · activo bajo' },
          { idPrefix: 'latch-sr-nor', title: 'FF-SR NOR', family: 'latch_sr_nor', defaultValue: 'Q=0 · activo alto' },
          { idPrefix: 'flipflop-sr', title: 'FF-SR', family: 'flipflop_sr', defaultValue: 'Flanco ↑' },
          { idPrefix: 'flipflop-d', title: 'FF-D', family: 'flipflop_d', defaultValue: 'Flanco ↑' },
          { idPrefix: 'flipflop-jk', title: 'FF-JK', family: 'flipflop_jk', defaultValue: 'Flanco ↑' },
          { idPrefix: 'flipflop-t', title: 'FF-T', family: 'flipflop_t', defaultValue: 'Flanco ↑' },
        ],
      },
      {
        id: 'registros-libres',
        label: 'Registros',
        items: [
          { idPrefix: 'register4', title: 'Reg simple 4bits', family: 'register4', defaultValue: 'RESET activo bajo' },
          { idPrefix: 'register-load4', title: 'Reg carga paralela 4bits', family: 'register_load4', defaultValue: 'L=1 carga · L=0 conserva' },
        ],
      },
      {
        id: 'contador',
        label: 'Contador',
        items: [
          { idPrefix: 'counter-async4', title: 'Contador asíncrono 4bits', family: 'counter_async4', defaultValue: '0 → 15' },
          { idPrefix: 'counter-sync4', title: 'Contador síncrono 4bits', family: 'counter_sync4', defaultValue: 'E=1 cuenta' },
        ],
      },
    ],
  },
]

type Props = {
  mode: 'empty' | 'cpu'
  topControls?: ReactNode
  statusNote?: string
  userCircuits?: CircuitDefinitionDto[]
  activeModuleId?: 'pc-root' | CpuSubcircuitId
  keyboardValue?: string
  printerValue?: string
  onKeyboardChange?: (value: string) => void
  onSelectModule?: (moduleId: 'pc-root' | CpuSubcircuitId) => void
  onAdd: (item: PaletteItem, clientPos?: { clientX: number; clientY: number }) => void
  onCreateSubcircuit?: () => void
  onClearCanvas: () => void
}

export function ComponentPalette({
  mode,
  topControls,
  statusNote,
  userCircuits = [],
  activeModuleId = 'pc-root',
  keyboardValue = '',
  printerValue = '',
  onKeyboardChange,
  onSelectModule,
  onAdd,
  onCreateSubcircuit,
  onClearCanvas,
}: Props) {
  const [openGates, setOpenGates] = useState(true)
  const [openIo, setOpenIo] = useState(true)
  const [openSubgroups, setOpenSubgroups] = useState<Record<string, boolean>>({
    alu: false,
    bus: false,
    registros: false,
    combinacionales: false,
    sumadores: false,
    'cod-dec': false,
    'mux-demux': false,
    secuenciales: false,
    'flip-flops': false,
    'registros-libres': false,
    contador: false,
    'mis-circuitos': true,
  })
  const [dragState, setDragState] = useState<{
    item: PaletteItem
    startX: number
    startY: number
    x: number
    y: number
    dragging: boolean
  } | null>(null)
  const dragStateRef = useRef(dragState)
  dragStateRef.current = dragState

  useEffect(() => {
    if (!dragState) return
    const onPointerMove = (event: PointerEvent) => {
      setDragState((prev) => {
        if (!prev) return null
        const dist = Math.hypot(event.clientX - prev.startX, event.clientY - prev.startY)
        return {
          ...prev,
          x: event.clientX,
          y: event.clientY,
          dragging: prev.dragging || dist > 6,
        }
      })
    }
    const onPointerUp = (event: PointerEvent) => {
      const current = dragStateRef.current
      setDragState(null)
      if (!current) return
      if (!current.dragging) {
        onAdd(current.item)
        return
      }
      const el = document.elementFromPoint(event.clientX, event.clientY)
      if (el?.closest('.react-flow')) {
        onAdd(current.item, { clientX: event.clientX, clientY: event.clientY })
      }
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [Boolean(dragState), onAdd])

  function startPaletteDrag(event: ReactPointerEvent<HTMLButtonElement>, item: PaletteItem) {
    if (event.button !== 0) return
    if (mode !== 'empty') {
      onAdd(item)
      return
    }
    event.preventDefault()
    setDragState({
      item,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
    })
  }

  function toggleSubgroup(id: string) {
    setOpenSubgroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function renderPaletteSection(section: PaletteSection): ReactNode {
    const isOpen = Boolean(openSubgroups[section.id])
    return (
      <div className="palette-group" key={section.id}>
        <button
          type="button"
          className="palette-group-toggle"
          aria-expanded={isOpen}
          onClick={() => toggleSubgroup(section.id)}
        >
          <span>{section.label}</span>
          <span className={`palette-dot ${!isOpen ? 'on' : ''}`} aria-hidden="true" />
        </button>
        {isOpen && (
          <div className="palette-hierarchy">
            {section.items?.map((item) => (
              <button
                key={item.idPrefix}
                type="button"
                className="palette-btn"
                title={`${item.title} (clic o arrastra al lienzo)`}
                aria-label={item.title}
                onPointerDown={(e) => startPaletteDrag(e, item)}
              >
                {item.title}
              </button>
            ))}
            {section.groups?.map(renderPaletteSection)}
          </div>
        )}
      </div>
    )
  }

  return (
    <aside className={`component-palette ${mode === 'cpu' ? 'palette-cpu' : ''}`} aria-label="Paleta de componentes">
      {topControls && <div className="palette-top-bar">{topControls}</div>}
      <div className="palette-scroll">
        {mode === 'empty' && (
          <div className="palette-head">
            <div className="palette-mode-actions">
              <button
                type="button"
                onClick={onCreateSubcircuit}
                title="Crear caja negra"
                aria-label="Crear caja negra"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M12 7v10M7 12h10" />
                </svg>
              </button>
              <button
                type="button"
                onClick={onClearCanvas}
                title="Limpiar lienzo"
                aria-label="Limpiar lienzo"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 10v7M14 10v7" />
                </svg>
              </button>
            </div>
            <strong>Componentes</strong>
          </div>
        )}
        <div className="palette-groups">
          {mode === 'cpu' && (
            <div className="palette-group palette-io-panel">
              <div className="palette-io-field">
                <label className="palette-io-label" htmlFor="cpu-keyboard-input">Teclado</label>
                <input
                  id="cpu-keyboard-input"
                  className="palette-io-input"
                  type="text"
                  value={keyboardValue}
                  onChange={(e) => onKeyboardChange?.(e.target.value)}
                  placeholder="Escribe aquí"
                />
              </div>
              <div className="palette-io-field">
                <span className="palette-io-label">Impresora</span>
                <div className="palette-io-output" aria-label="Salida de impresora">
                  {printerValue || '—'}
                </div>
              </div>
            </div>
          )}

          {mode === 'empty' && (
            <>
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
                  <div className="palette-items palette-items-gates">
                    {gateItems.map((item) => (
                      <button
                        key={item.idPrefix}
                        type="button"
                        className="palette-btn palette-btn-icon"
                        title={`${item.title} (clic o arrastra al lienzo)`}
                        aria-label={item.title}
                        onPointerDown={(e) => startPaletteDrag(e, item)}
                      >
                        <AnsiGateSymbol kind={item.gateKind!} className="palette-ansi-svg" />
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
                  <>
                    <div className="palette-items palette-items-io">
                      {ioItems.map((item) => (
                        <button
                          key={item.idPrefix}
                          type="button"
                          className="palette-btn palette-btn-icon"
                          title={`${item.title} (clic o arrastra al lienzo)`}
                          aria-label={item.title}
                          onPointerDown={(e) => startPaletteDrag(e, item)}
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
                    <div className="palette-items palette-items-io">
                      <button
                        type="button"
                        className="palette-btn palette-btn-clock"
                        title={`${clockItem.title} (clic o arrastra al lienzo)`}
                        aria-label={clockItem.title}
                        onPointerDown={(e) => startPaletteDrag(e, clockItem)}
                      >
                        {clockItem.title}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
          {mode === 'empty' && (
            <>
{emptyModeGroups.map(renderPaletteSection)}

              {userCircuits.length > 0 && (
                <div className="palette-group">
                  <button
                    type="button"
                    className="palette-group-toggle"
                    aria-expanded={Boolean(openSubgroups['mis-circuitos'])}
                    onClick={() => toggleSubgroup('mis-circuitos')}
                  >
                    <span>Mis circuitos</span>
                    <span
                      className={`palette-dot ${!openSubgroups['mis-circuitos'] ? 'on' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {openSubgroups['mis-circuitos'] && (
                    <div className="palette-items">
                      {userCircuits.map((definition) => {
                        const subItem: PaletteItem = {
                          idPrefix: `subcircuit-${definition.id}`,
                          title: definition.nombre,
                          family: 'subcircuit',
                          defaultValue: 'Caja negra',
                          definitionId: definition.id,
                          customPorts: {
                            inputs: definition.entradas.map((port, index) => ({
                              id: `in${index}`,
                              label: port.nombre,
                            })),
                            outputs: definition.salidas.map((port, index) => ({
                              id: `out${index}`,
                              label: port.nombre,
                            })),
                          },
                        }
                        return (
                          <button
                            key={definition.id}
                            type="button"
                            className="palette-btn"
                            title={`${definition.nombre} (clic o arrastra al lienzo)`}
                            aria-label={definition.nombre}
                            onPointerDown={(e) => startPaletteDrag(e, subItem)}
                          >
                            {definition.nombre}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {mode === 'cpu' && (
            <div className="palette-group">
              <div className="palette-group-title">Computadora</div>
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
            </div>
          )}
        </div>
      </div>
      {statusNote && (
        <p className="palette-status-note" title={statusNote}>
          {statusNote}
        </p>
      )}
      {dragState?.dragging && (
        <div
          className="palette-drag-ghost"
          style={{ left: dragState.x, top: dragState.y }}
          aria-hidden="true"
        >
          {dragState.item.gateKind ? (
            <AnsiGateSymbol kind={dragState.item.gateKind} className="palette-ansi-svg" />
          ) : dragState.item.family === 'pin' ? (
            <AnsiPinSymbol
              direction={dragState.item.idPrefix === 'pin-out' ? 'out' : 'in'}
              value="0"
              compact
              className="palette-ansi-svg"
            />
          ) : (
            <span>{dragState.item.title}</span>
          )}
        </div>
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
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:26:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:39:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:40:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:45:00 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:30:12 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:42:12 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:50:49 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:56:04 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 04:00:29 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 04:04:25 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 04:07:04 -05:00
