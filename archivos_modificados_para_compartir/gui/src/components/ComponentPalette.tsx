import type { ReactNode } from 'react'
import { AnsiGateSymbol, AnsiPinSymbol, type ModuleData } from './ModuleNode'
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
      { idPrefix: 'clock', title: 'Reloj', family: 'clock', defaultValue: 'CLK: 0', subtitle: 'Pulso manual' },
    ],
  },
  {
    label: 'Circuitos combinacionales',
    items: [
      { idPrefix: 'mux2', title: 'MUX 2:1', family: 'mux2', defaultValue: 'Y = Dsel' },
      { idPrefix: 'mux4', title: 'MUX 4:1', family: 'mux4', defaultValue: 'Y = Dsel' },
      { idPrefix: 'demux2', title: 'DEMUX 1:2', family: 'demux2', defaultValue: '1 salida activa' },
      { idPrefix: 'demux4', title: 'DEMUX 1:4', family: 'demux4', defaultValue: '1 salida activa' },
      { idPrefix: 'decoder2x4', title: 'Decodificador 2:4', family: 'decoder2x4', defaultValue: '1 salida activa' },
      { idPrefix: 'decoder3x8', title: 'Decodificador 3:8', family: 'decoder3x8', defaultValue: '1 salida activa' },
      { idPrefix: 'encoder4x2', title: 'Codificador 4:2', family: 'encoder4x2', defaultValue: 'X0-X3 → B1B0' },
      { idPrefix: 'encoder4x2-priority', title: 'Codificador prioritario 4:2', family: 'encoder4x2-priority', defaultValue: 'Prioridad X3' },
      { idPrefix: 'half-adder', title: 'Semisumador 1 bit', family: 'half_adder', defaultValue: 'S=A⊕B · C=A·B' },
      { idPrefix: 'full-adder', title: 'Sumador completo 1 bit', family: 'full_adder', defaultValue: 'S=A⊕B⊕Ci' },
      { idPrefix: 'adder-subtractor4', title: 'Sumador-restador 4 bits', family: 'adder_subtractor4', defaultValue: 'M=0 suma · M=1 resta' },
    ],
  },
  {
    label: 'Circuitos secuenciales',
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
  userCircuits?: CircuitDefinitionDto[]
  onAdd: (item: PaletteItem) => void
  onClearCanvas: () => void
}

export function ComponentPalette({ mode, topControls, statusNote, userCircuits = [], onAdd, onClearCanvas }: Props) {
  const visibleGroups = [
    ...groups,
    ...(userCircuits.length > 0
      ? [{
          label: 'Mis circuitos',
          items: userCircuits.map((definition) => ({
            idPrefix: `subcircuit-${definition.id}`,
            title: definition.nombre,
            family: 'subcircuit' as const,
            defaultValue: 'Caja negra',
            definitionId: definition.id,
            customPorts: {
              inputs: definition.entradas.map((port, index) => ({ id: `in${index}`, label: port.nombre })),
              outputs: definition.salidas.map((port, index) => ({ id: `out${index}`, label: port.nombre })),
            },
          })),
        }]
      : []),
  ]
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
          {visibleGroups.map((group) => {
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
