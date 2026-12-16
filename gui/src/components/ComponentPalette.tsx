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
  title: 'Reloj',
  family: 'clock',
  defaultValue: 'CLK: 0',
  subtitle: 'Pulso manual',
}

const emptyModeGroups: Array<{ id: string; label: string; items: PaletteItem[] }> = [
  {
    id: 'combinacionales',
    label: 'Combinacionales',
    items: [
      { idPrefix: 'adder-subtractor4', title: 'Sumador-restador 4 bits', family: 'adder_subtractor4', defaultValue: 'M=0 suma · M=1 resta' },
      { idPrefix: 'full-adder', title: 'Sumador completo 1 bit', family: 'full_adder', defaultValue: 'S=A⊕B⊕Ci' },
      { idPrefix: 'half-adder', title: 'Semisumador 1 bit', family: 'half_adder', defaultValue: 'S=A⊕B · C=A·B' },
      { idPrefix: 'encoder4x2-priority', title: 'Codificador prioritario 4:2', family: 'encoder4x2-priority', defaultValue: 'Prioridad X3' },
      { idPrefix: 'encoder4x2', title: 'Codificador 4:2', family: 'encoder4x2', defaultValue: 'X0-X3 → B1B0' },
      { idPrefix: 'decoder3x8', title: 'Decodificador 3:8', family: 'decoder3x8', defaultValue: '1 salida activa' },
      { idPrefix: 'decoder2x4', title: 'Decodificador 2:4', family: 'decoder2x4', defaultValue: '1 salida activa' },
      { idPrefix: 'demux4', title: 'DEMUX 1:4', family: 'demux4', defaultValue: '1 salida activa' },
      { idPrefix: 'demux2', title: 'DEMUX 1:2', family: 'demux2', defaultValue: '1 salida activa' },
      { idPrefix: 'mux4', title: 'MUX 4:1', family: 'mux4', defaultValue: 'Y = Dsel' },
      { idPrefix: 'mux2', title: 'MUX 2:1', family: 'mux2', defaultValue: 'Y = Dsel' },
    ],
  },
  {
    id: 'secuenciales',
    label: 'Secuenciales',
    items: [
      { idPrefix: 'latch-sr-nand', title: 'Latch SR NAND', family: 'latch_sr_nand', defaultValue: 'Q=0 · activo bajo' },
      { idPrefix: 'latch-sr-nor', title: 'Latch SR NOR', family: 'latch_sr_nor', defaultValue: 'Q=0 · activo alto' },
      { idPrefix: 'flipflop-sr', title: 'Flip-flop SR', family: 'flipflop_sr', defaultValue: 'Flanco ↑' },
      { idPrefix: 'flipflop-d', title: 'Flip-flop D', family: 'flipflop_d', defaultValue: 'Flanco ↑' },
      { idPrefix: 'flipflop-jk', title: 'Flip-flop JK', family: 'flipflop_jk', defaultValue: 'Flanco ↑' },
      { idPrefix: 'flipflop-t', title: 'Flip-flop T', family: 'flipflop_t', defaultValue: 'Flanco ↑' },
      { idPrefix: 'register4', title: 'Registro simple 4 bits', family: 'register4', defaultValue: 'RESET activo bajo' },
      { idPrefix: 'register-load4', title: 'Registro carga paralela 4 bits', family: 'register_load4', defaultValue: 'L=1 carga · L=0 conserva' },
      { idPrefix: 'counter-async4', title: 'Contador asíncrono 4 bits', family: 'counter_async4', defaultValue: '0 → 15' },
      { idPrefix: 'counter-sync4', title: 'Contador síncrono 4 bits', family: 'counter_sync4', defaultValue: 'E=1 cuenta' },
    ],
  },
  {
    id: 'modulos-libres',
    label: 'Módulos',
    items: [
      { idPrefix: 'reg16', title: 'Reg 16b', family: 'register', defaultValue: '0000h', subtitle: 'L · C · I' },
      { idPrefix: 'reg12', title: 'Reg 12b', family: 'register', defaultValue: '000h', subtitle: 'L · C · I' },
      { idPrefix: 'alu-ext', title: 'ALU', family: 'logic', defaultValue: '0000h', subtitle: 'AND · ADD · SHF' },
      { idPrefix: 'sp-ext', title: 'Pila / SP', family: 'stack', defaultValue: 'SP=000h', subtitle: 'Stack + MUX' },
    ],
  },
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
  userCircuits?: CircuitDefinitionDto[]
  activeModuleId?: 'pc-root' | CpuSubcircuitId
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
  onSelectModule,
  onAdd,
  onCreateSubcircuit,
  onClearCanvas,
}: Props) {
  const [openGates, setOpenGates] = useState(true)
  const [openIo, setOpenIo] = useState(true)
  const [openModules, setOpenModules] = useState(true)
  const [openSubgroups, setOpenSubgroups] = useState<Record<string, boolean>>({
    alu: false,
    bus: false,
    registros: false,
    combinacionales: false,
    secuenciales: false,
    'modulos-libres': false,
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

  return (
    <aside className="component-palette" aria-label="Paleta de componentes">
      {topControls && <div className="palette-top-bar">{topControls}</div>}
      <div className="palette-scroll">
        <div className="palette-head">
          <strong>Componentes</strong>
          {mode === 'empty' && (
            <div className="palette-mode-actions">
              <button
                type="button"
                onClick={onCreateSubcircuit}
                title="Encapsular el circuito actual (o la selección) como caja negra reutilizable"
              >
                Crear caja negra
              </button>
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
                    title={mode === 'empty' ? `${item.title} (clic o arrastra al lienzo)` : item.title}
                    aria-label={item.title}
                    onPointerDown={(e) => startPaletteDrag(e, item)}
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
              <>
                <div className="palette-items palette-items-2col">
                  {ioItems.map((item) => (
                    <button
                      key={item.idPrefix}
                      type="button"
                      className="palette-btn palette-icon-btn"
                      title={mode === 'empty' ? `${item.title} (clic o arrastra al lienzo)` : item.title}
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
                {mode === 'empty' && (
                  <div className="palette-items">
                    <button
                      type="button"
                      className="palette-btn"
                      title={`${clockItem.title} (clic o arrastra al lienzo)`}
                      aria-label={clockItem.title}
                      onPointerDown={(e) => startPaletteDrag(e, clockItem)}
                    >
                      {clockItem.title}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {mode === 'empty' && (
            <>
              {emptyModeGroups.map((group) => {
                const isOpen = Boolean(openSubgroups[group.id])
                return (
                  <div className="palette-group" key={group.id}>
                    <button
                      type="button"
                      className="palette-group-toggle"
                      aria-expanded={isOpen}
                      onClick={() => toggleSubgroup(group.id)}
                    >
                      <span>{group.label}</span>
                      <span className={`palette-dot ${!isOpen ? 'on' : ''}`} aria-hidden="true" />
                    </button>
                    {isOpen && (
                      <div className="palette-items">
                        {group.items.map((item) => (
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
                      </div>
                    )}
                  </div>
                )
              })}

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
