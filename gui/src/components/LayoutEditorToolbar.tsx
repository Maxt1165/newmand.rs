import type { Edge, Node } from '@xyflow/react'
import type { EditableEdgeData } from './EditableEdge'
import type { ModuleData } from './ModuleNode'

export type EdgeSide = 'left' | 'left-1' | 'left-2' | 'right' | 'right-1' | 'right-2' | 'top' | 'bottom'
export type ArrowMode = 'none' | 'end' | 'both'

export type EdgePatch = {
  label?: string
  strokeWidth?: number
  arrowMode?: ArrowMode
  routeMode?: 'step' | 'smoothstep' | 'straight' | 'default'
  sourceHandle?: EdgeSide
  targetHandle?: EdgeSide
  clearWaypoints?: boolean
}

type Props = {
  viewName: string
  selectedNode: Node<ModuleData> | null
  selectedEdge: Edge | null
  nodes: Node<ModuleData>[]
  edges: Edge[]
  onRenameNode: (nextTitle: string) => void
  onUpdateEdge: (patch: EdgePatch) => void
  onAddNote?: () => void
  wiringMode?: boolean
  onToggleWiringMode?: () => void
  onDeleteSelection: () => void
}

const STROKE_WIDTHS = [1, 1.5, 2, 2.5, 3, 4] as const
const EDGE_TYPES: Array<{ value: NonNullable<EdgePatch['routeMode']>; label: string }> = [
  { value: 'step', label: 'Escalón' },
  { value: 'smoothstep', label: 'Suave' },
  { value: 'straight', label: 'Recta' },
  { value: 'default', label: 'Curva' },
]
const EDGE_SIDES: Array<{ value: EdgeSide; label: string }> = [
  { value: 'right-1', label: 'Der ↑' },
  { value: 'right', label: 'Der' },
  { value: 'right-2', label: 'Der ↓' },
  { value: 'left-1', label: 'Izq ↑' },
  { value: 'left', label: 'Izq' },
  { value: 'left-2', label: 'Izq ↓' },
  { value: 'top', label: 'Arr' },
  { value: 'bottom', label: 'Abj' },
]

function getArrowMode(edge: Edge | null): ArrowMode {
  if (!edge) return 'end'
  if (edge.markerStart && edge.markerEnd) return 'both'
  if (edge.markerEnd) return 'end'
  return 'none'
}

function downloadLayoutSnapshot(viewName: string, nodes: Node<ModuleData>[], edges: Edge[]) {
  const payload = {
    vista: viewName,
    nodos: nodes.map((n) => ({
      id: n.id,
      title: n.data.title,
      family: n.data.family,
      x: Math.round(n.position.x),
      y: Math.round(n.position.y),
      width:
        typeof n.width === 'number'
          ? Math.round(n.width)
          : typeof n.style?.width === 'number'
            ? Math.round(n.style.width)
            : n.measured?.width ?? null,
      height:
        typeof n.height === 'number'
          ? Math.round(n.height)
          : typeof n.style?.height === 'number'
            ? Math.round(n.style.height)
            : n.measured?.height ?? null,
    })),
    cables: edges.map((e) => {
      const edgeData = e.data as EditableEdgeData | undefined
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
        sourceAnchor: edgeData?.sourceAnchor ?? null,
        targetAnchor: edgeData?.targetAnchor ?? null,
        label: typeof e.label === 'string' ? e.label : '',
        labelOffset: edgeData?.labelOffset ?? { dx: 0, dy: 0 },
        routeMode: edgeData?.routeMode ?? (e.type ?? 'step'),
        waypoints: edgeData?.waypoints ?? [],
        strokeWidth: typeof e.style?.strokeWidth === 'number' ? e.style.strokeWidth : 1.8,
        arrowMode: getArrowMode(e),
      }
    }),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `layout-${viewName}.json`
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export function LayoutEditorToolbar({
  viewName,
  selectedNode,
  selectedEdge,
  nodes,
  edges,
  onRenameNode,
  onUpdateEdge,
  onAddNote,
  wiringMode,
  onToggleWiringMode,
  onDeleteSelection,
}: Props) {
  const currentWidth =
    selectedEdge && typeof selectedEdge.style?.strokeWidth === 'number'
      ? selectedEdge.style.strokeWidth
      : 1.8
  const edgeData = selectedEdge?.data as EditableEdgeData | undefined
  const currentType = (edgeData?.routeMode ?? (selectedEdge?.type === 'editable' ? 'step' : selectedEdge?.type) ?? 'step') as NonNullable<EdgePatch['routeMode']>
  const currentSourceSide = (selectedEdge?.sourceHandle ?? 'right') as EdgeSide
  const currentTargetSide = (selectedEdge?.targetHandle ?? 'left') as EdgeSide
  const currentArrowMode = getArrowMode(selectedEdge)
  const waypointCount = edgeData?.waypoints?.length ?? 0

  return (
    <div className="canvas-edit-bar" role="toolbar" aria-label="Editar selección">
      {selectedNode && (
        <>
          <label>
            Nombre
            <input
              value={selectedNode.data.title}
              onChange={(event) => onRenameNode(event.target.value)}
            />
          </label>
          <span className="edit-coords">
            x:{Math.round(selectedNode.position.x)} y:{Math.round(selectedNode.position.y)}
          </span>
        </>
      )}

      {!selectedNode && selectedEdge && (
        <>
          <label>
            Etiqueta
            <input
              value={typeof selectedEdge.label === 'string' ? selectedEdge.label : ''}
              onChange={(event) => onUpdateEdge({ label: event.target.value })}
            />
          </label>
          <label>
            Grosor
            <select
              value={currentWidth}
              onChange={(event) => onUpdateEdge({ strokeWidth: Number(event.target.value) })}
            >
              {!STROKE_WIDTHS.includes(currentWidth as (typeof STROKE_WIDTHS)[number]) && (
                <option value={currentWidth}>{currentWidth}px</option>
              )}
              {STROKE_WIDTHS.map((w) => (
                <option key={w} value={w}>
                  {w}px
                </option>
              ))}
            </select>
          </label>
          <label>
            Trazo
            <select
              value={currentType}
              onChange={(event) =>
                onUpdateEdge({ routeMode: event.target.value as NonNullable<EdgePatch['routeMode']> })
              }
            >
              {EDGE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sale
            <select
              value={currentSourceSide}
              onChange={(event) =>
                onUpdateEdge({ sourceHandle: event.target.value as EdgeSide })
              }
            >
              {EDGE_SIDES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Llega
            <select
              value={currentTargetSide}
              onChange={(event) =>
                onUpdateEdge({ targetHandle: event.target.value as EdgeSide })
              }
            >
              {EDGE_SIDES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Flecha
            <select
              value={currentArrowMode}
              onChange={(event) => onUpdateEdge({ arrowMode: event.target.value as ArrowMode })}
            >
              <option value="none">Sin</option>
              <option value="end">Final</option>
              <option value="both">Doble</option>
            </select>
          </label>
          {waypointCount > 0 && (
            <button
              type="button"
              onClick={() => onUpdateEdge({ clearWaypoints: true })}
              title="Quitar todos los codos manuales de este cable"
            >
              Limpiar codos
            </button>
          )}
        </>
      )}

      {onToggleWiringMode && (
        <button
          type="button"
          className={wiringMode ? 'active-tool-btn' : ''}
          aria-pressed={Boolean(wiringMode)}
          onClick={onToggleWiringMode}
          title="Herramienta de cableado ortogonal estilo Logisim (Esc para salir)"
        >
          {wiringMode ? 'Cableando (Esc)' : '+ Cable'}
        </button>
      )}

      {onAddNote && (
        <button type="button" onClick={onAddNote} title="Agregar etiqueta de texto libre">
          + Texto
        </button>
      )}

      {(selectedNode || selectedEdge) && (
        <button type="button" className="danger-btn" onClick={onDeleteSelection}>
          Eliminar
        </button>
      )}

      <button
        type="button"
        onClick={() => downloadLayoutSnapshot(viewName, nodes, edges)}
        title="Exportar coordenadas, etiquetas y estilos actuales"
      >
        Exportar diseño
      </button>
    </div>
  )
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:35:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:00:55 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:22:01 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Carbon (Medium) | Fecha: 2026-12-15 21:45:30 -05:00
