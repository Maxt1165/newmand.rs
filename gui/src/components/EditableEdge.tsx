import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getStraightPath,
  useEdges,
  useNodes,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
} from '@xyflow/react'
import type { ModuleData } from './ModuleNode'
import {
  getNodeRect,
  getPolylineMidpoint,
  moveOrthogonalSegment,
  resolveEdgePolyline,
  simplifyOrthogonalPoly,
  snapEndpointToCircuit,
  splitOrthogonalSegment,
  type Waypoint,
  type WireAnchor,
} from '../lib/orthogonalWire'

export type { Waypoint, WireAnchor }

export type EditableEdgeData = {
  waypoints?: Waypoint[]
  editable?: boolean
  routeMode?: 'step' | 'smoothstep' | 'straight' | 'default'
  sourceAnchor?: WireAnchor
  targetAnchor?: WireAnchor
  labelOffset?: { dx: number; dy: number }
}

export type WireEditorContextValue = {
  pushHistory: () => void
  wiringMode: boolean
}

export const WireEditorContext = createContext<WireEditorContextValue>({
  pushHistory: () => {},
  wiringMode: false,
})

export function EditableEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  style,
  markerEnd,
  markerStart,
  selected,
  data,
}: EdgeProps<Edge<EditableEdgeData>>) {
  const { screenToFlowPosition, setEdges, setNodes } = useReactFlow()
  const { pushHistory, wiringMode } = useContext(WireEditorContext)
  const nodes = useNodes<Node<ModuleData>>()
  const edges = useEdges()
  const [hovered, setHovered] = useState(false)
  const [pinPreview, setPinPreview] = useState<{ pt: Waypoint; kind: 'pin' | 'junction' | 'free' } | null>(null)

  const editable = Boolean(data?.editable)
  const routeMode = data?.routeMode ?? 'step'
  const isOrthoMode = routeMode === 'step' || routeMode === 'smoothstep'

  const { rectMap, rects } = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getNodeRect>>()
    const list: Array<ReturnType<typeof getNodeRect>> = []
    for (const n of nodes) {
      const r = getNodeRect(n)
      map.set(n.id, r)
      list.push(r)
    }
    return { rectMap: map, rects: list }
  }, [nodes])

  const selfEdge = useMemo(() => edges.find((e) => e.id === id), [edges, id])

  const resolved = useMemo(() => {
    if (!selfEdge) {
      return {
        poly: [
          { x: sourceX, y: sourceY },
          { x: targetX, y: targetY },
        ],
        start: { x: sourceX, y: sourceY },
        end: { x: targetX, y: targetY },
      }
    }
    return resolveEdgePolyline(selfEdge, rectMap)
  }, [selfEdge, rectMap, sourceX, sourceY, targetX, targetY])

  const { poly, start, end } = resolved

  let edgePath = ''
  let baseLabelPos = getPolylineMidpoint(poly)

  if (isOrthoMode) {
    if (routeMode === 'smoothstep' && poly.length >= 3) {
      // Rounded corners along orthogonal polyline
      const parts: string[] = [`M ${poly[0].x} ${poly[0].y}`]
      const r = 6
      for (let i = 1; i < poly.length - 1; i++) {
        const prev = poly[i - 1]
        const cur = poly[i]
        const next = poly[i + 1]
        const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y)
        const d2 = Math.hypot(next.x - cur.x, next.y - cur.y)
        const rad = Math.min(r, d1 / 2, d2 / 2)
        if (rad < 1) {
          parts.push(`L ${cur.x} ${cur.y}`)
        } else {
          const p1x = cur.x - ((cur.x - prev.x) / d1) * rad
          const p1y = cur.y - ((cur.y - prev.y) / d1) * rad
          const p2x = cur.x + ((next.x - cur.x) / d2) * rad
          const p2y = cur.y + ((next.y - cur.y) / d2) * rad
          parts.push(`L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${cur.x} ${cur.y} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`)
        }
      }
      parts.push(`L ${poly[poly.length - 1].x} ${poly[poly.length - 1].y}`)
      edgePath = parts.join(' ')
    } else {
      edgePath = poly.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
    }
  } else if (routeMode === 'straight') {
    const [path, lx, ly] = getStraightPath({
      sourceX: start.x,
      sourceY: start.y,
      targetX: end.x,
      targetY: end.y,
    })
    edgePath = path
    baseLabelPos = { x: lx, y: ly }
  } else {
    const [path, lx, ly] = getBezierPath({
      sourceX: start.x,
      sourceY: start.y,
      sourcePosition,
      targetX: end.x,
      targetY: end.y,
      targetPosition,
    })
    edgePath = path
    baseLabelPos = { x: lx, y: ly }
  }

  const labelOffset = data?.labelOffset ?? { dx: 0, dy: 0 }
  const labelX = baseLabelPos.x + labelOffset.dx
  const labelY = baseLabelPos.y + labelOffset.dy

  const selectThisEdge = useCallback(() => {
    setEdges((current) =>
      current.map((e) => (e.selected === (e.id === id) ? e : { ...e, selected: e.id === id })),
    )
    setNodes((current) =>
      current.map((n) => (n.selected ? { ...n, selected: false } : n)),
    )
  }, [id, setEdges, setNodes])

  const handleSegmentPointerDown = useCallback(
    (segIndex: number, event: ReactPointerEvent<SVGLineElement>) => {
      if (!editable || wiringMode || event.button !== 0) return
      event.stopPropagation()
      event.preventDefault()
      selectThisEdge()

      const initialPoly = poly.map((p) => ({ ...p }))
      let moved = false
      let latestPoly = initialPoly

      const onMove = (moveEvent: PointerEvent) => {
        if (!moved) {
          pushHistory()
          moved = true
        }
        const flowPos = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY })
        latestPoly = moveOrthogonalSegment(initialPoly, segIndex, flowPos)
        const nextBends = latestPoly.slice(1, -1)
        setEdges((current) =>
          current.map((e) =>
            e.id === id
              ? { ...e, data: { ...(e.data as EditableEdgeData | undefined), waypoints: nextBends } }
              : e,
          ),
        )
      }

      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        if (moved) {
          const simplified = simplifyOrthogonalPoly(latestPoly)
          setEdges((current) =>
            current.map((e) =>
              e.id === id
                ? {
                    ...e,
                    data: { ...(e.data as EditableEdgeData | undefined), waypoints: simplified.slice(1, -1) },
                  }
                : e,
            ),
          )
        }
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
    },
    [editable, wiringMode, poly, selectThisEdge, pushHistory, screenToFlowPosition, setEdges, id],
  )

  const handleSegmentDoubleClick = useCallback(
    (segIndex: number, event: ReactMouseEvent<SVGLineElement>) => {
      if (!editable || wiringMode) return
      event.stopPropagation()
      pushHistory()
      const flowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      const nextPoly = simplifyOrthogonalPoly(splitOrthogonalSegment(poly, segIndex, flowPos))
      setEdges((current) =>
        current.map((e) =>
          e.id === id
            ? { ...e, data: { ...(e.data as EditableEdgeData | undefined), waypoints: nextPoly.slice(1, -1) } }
            : e,
        ),
      )
    },
    [editable, wiringMode, pushHistory, screenToFlowPosition, poly, setEdges, id],
  )

  const handleEndpointPointerDown = useCallback(
    (which: 'source' | 'target', event: ReactPointerEvent<SVGRectElement>) => {
      if (!editable || wiringMode || event.button !== 0) return
      event.stopPropagation()
      event.preventDefault()
      selectThisEdge()

      const otherPolys = edges
        .filter((e) => e.id !== id)
        .map((e) => ({ id: e.id, poly: resolveEdgePolyline(e, rectMap).poly }))

      let moved = false

      const onMove = (moveEvent: PointerEvent) => {
        if (!moved) {
          pushHistory()
          moved = true
        }
        const flowPos = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY })
        const snapped = snapEndpointToCircuit(flowPos, rects, otherPolys)
        setPinPreview({ pt: snapped.point, kind: snapped.snapKind })

        setEdges((current) =>
          current.map((e) => {
            if (e.id !== id) return e
            const prevData = (e.data as EditableEdgeData | undefined) ?? {}
            const nextNodeId =
              snapped.anchor.kind === 'node'
                ? snapped.anchor.nodeId
                : which === 'source'
                  ? e.source
                  : e.target
            return {
              ...e,
              ...(which === 'source' ? { source: nextNodeId } : { target: nextNodeId }),
              data: {
                ...prevData,
                waypoints: [],
                ...(which === 'source'
                  ? { sourceAnchor: snapped.anchor }
                  : { targetAnchor: snapped.anchor }),
              },
            }
          }),
        )
      }

      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        setPinPreview(null)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
    },
    [editable, wiringMode, selectThisEdge, edges, id, rectMap, pushHistory, screenToFlowPosition, rects, setEdges],
  )

  const handleLabelPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!editable || wiringMode || event.button !== 0) return
      event.stopPropagation()
      event.preventDefault()
      selectThisEdge()

      const startFlow = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      const initOffset = data?.labelOffset ?? { dx: 0, dy: 0 }
      let moved = false

      const onMove = (moveEvent: PointerEvent) => {
        if (!moved) {
          pushHistory()
          moved = true
        }
        const curFlow = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY })
        const dx = Math.round(initOffset.dx + (curFlow.x - startFlow.x))
        const dy = Math.round(initOffset.dy + (curFlow.y - startFlow.y))
        setEdges((current) =>
          current.map((e) =>
            e.id === id
              ? { ...e, data: { ...(e.data as EditableEdgeData | undefined), labelOffset: { dx, dy } } }
              : e,
          ),
        )
      }

      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
    },
    [editable, wiringMode, selectThisEdge, screenToFlowPosition, data?.labelOffset, pushHistory, setEdges, id],
  )

  const showControls = editable && !wiringMode && (selected || hovered)

  return (
    <g
      className="editable-edge-group nopan"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={style}
        interactionWidth={16}
      />

      {/* Logisim T-junction dots when an endpoint branches from another wire */}
      {start.junction && <circle cx={start.x} cy={start.y} r={3.5} className="logisim-junction-dot" />}
      {end.junction && <circle cx={end.x} cy={end.y} r={3.5} className="logisim-junction-dot" />}

      {/* Orthogonal draggable segments (ns-resize for horizontal, ew-resize for vertical) */}
      {editable &&
        !wiringMode &&
        isOrthoMode &&
        poly.slice(0, -1).map((a, idx) => {
          const b = poly[idx + 1]
          const isHoriz = a.y === b.y
          return (
            <line
              key={`${id}-seg-${idx}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="transparent"
              strokeWidth={14}
              className={`logisim-wire-seg nopan nodrag ${isHoriz ? 'seg-h' : 'seg-v'}`}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => handleSegmentPointerDown(idx, e)}
              onDoubleClick={(e) => handleSegmentDoubleClick(idx, e)}
            >
              <title>Arrastra este tramo · Doble clic para dividir en escalón</title>
            </line>
          )
        })}

      {/* Crisp Logisim 8x8 endpoint handles (no giant circles!) */}
      {showControls && (
        <>
          <rect
            x={start.x - 4}
            y={start.y - 4}
            width={8}
            height={8}
            rx={1.5}
            className="logisim-endpoint-handle source-end nopan nodrag"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => handleEndpointPointerDown('source', e)}
          >
            <title>Arrastra el origen a cualquier borde de bloque o cable</title>
          </rect>
          <rect
            x={end.x - 4}
            y={end.y - 4}
            width={8}
            height={8}
            rx={1.5}
            className="logisim-endpoint-handle target-end nopan nodrag"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => handleEndpointPointerDown('target', e)}
          >
            <title>Arrastra la punta a cualquier borde de bloque o cable</title>
          </rect>
        </>
      )}

      {/* Green Logisim pin highlight while snapping an endpoint */}
      {pinPreview && (
        <circle
          cx={pinPreview.pt.x}
          cy={pinPreview.pt.y}
          r={4.5}
          className={`logisim-pin-snap snap-${pinPreview.kind}`}
        />
      )}

      {label && (
        <EdgeLabelRenderer>
          <div
            className={`editable-edge-label nodrag nopan ${editable && !wiringMode ? 'draggable-label' : ''}`}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            onMouseDown={(e) => {
              if (editable && !wiringMode) e.stopPropagation()
            }}
            onPointerDown={handleLabelPointerDown}
            title={editable ? 'Arrastra para mover etiqueta' : undefined}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  )
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:26:48 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Carbon (Medium) | Fecha: 2026-12-15 21:43:00 -05:00
