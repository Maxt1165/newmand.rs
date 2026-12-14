import type { ModuleData } from './ModuleNode'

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
    label: 'Puertas',
    items: [
      { idPrefix: 'and', title: 'AND', family: 'gate', defaultValue: '0 & 0 → 0', gateKind: 'AND' },
      { idPrefix: 'or', title: 'OR', family: 'gate', defaultValue: '0 | 0 → 0', gateKind: 'OR' },
      { idPrefix: 'not', title: 'NOT', family: 'gate', defaultValue: '!0 → 1', gateKind: 'NOT' },
      { idPrefix: 'xor', title: 'XOR', family: 'gate', defaultValue: '0 ^ 0 → 0', gateKind: 'XOR' },
    ],
  },
  {
    label: 'E/S',
    items: [
      { idPrefix: 'pin-in', title: 'Pin IN', family: 'pin', defaultValue: '0x00', subtitle: 'Entrada' },
      { idPrefix: 'pin-out', title: 'Pin OUT', family: 'pin', defaultValue: '0x00', subtitle: 'Salida' },
    ],
  },
  {
    label: 'Módulos',
    items: [
      { idPrefix: 'reg16', title: 'Reg 16b', family: 'register', defaultValue: '0x0000', subtitle: 'L · C · I' },
      { idPrefix: 'reg12', title: 'Reg 12b', family: 'register', defaultValue: '0x000', subtitle: 'L · C · I' },
      { idPrefix: 'alu-ext', title: 'ALU', family: 'logic', defaultValue: '0x0000', subtitle: 'AND · ADD · SHF' },
      { idPrefix: 'sp-ext', title: 'Pila / SP', family: 'stack', defaultValue: 'SP=0x000', subtitle: 'Stack + MUX' },
    ],
  },
]

type Props = {
  mode: 'empty' | 'cpu'
  onAdd: (item: PaletteItem) => void
  onLoadCpu: () => void
  onClearCanvas: () => void
}

export function ComponentPalette({ mode, onAdd, onLoadCpu, onClearCanvas }: Props) {
  return (
    <aside className="component-palette" aria-label="Paleta de componentes">
      <div className="palette-head">
        <strong>Componentes</strong>
        <div className="palette-mode-actions">
          {mode === 'cpu' ? (
            <button type="button" onClick={onLoadCpu} title="Restaurar topología CPU Morris Mano + Stack">
              Restaurar CPU
            </button>
          ) : (
            <button type="button" onClick={onClearCanvas} title="Vaciar lienzo para diseño libre">
              Limpiar lienzo
            </button>
          )}
        </div>
      </div>
      {groups.map((group) => (
        <div className="palette-group" key={group.label}>
          <small>{group.label}</small>
          <div className="palette-items">
            {group.items.map((item) => (
              <button
                key={item.idPrefix}
                type="button"
                className="palette-btn"
                onClick={() => onAdd(item)}
              >
                {item.title}
              </button>
            ))}
          </div>
        </div>
      ))}
    </aside>
  )
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:04:00 -05:00
