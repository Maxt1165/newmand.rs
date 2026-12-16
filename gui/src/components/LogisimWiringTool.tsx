import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  ViewportPortal,
  useEdges,
  useNodes,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react'
import type { EditableEdgeData } from './EditableEdge'
import type { ModuleData } from './ModuleNode'
import {
  computeAutoOrthogonalPoly,
  getNodeRect,
  resolveEdgePolyline,
  resolveWireAnchor,
  snapEndpointToCircuit,
  type SnapResult,
} from '../lib/orthogonalWire'

type Props = {
  active: boolean
  onExit: () => void
  onPushHistory: () => void
  nextEdgeId: () => string
}

export function LogisimWiringTool({ active, onExit, onPushHistory, nextEdgeId }: Props) {
  const { screenToFlowPosition, setEdges, setNodes } = useReactFlow()
  const nodes = useNodes<Node<ModuleData>>()
  const edges = useEdges()
  const [hoverSnap, setHoverSnap] = useState<SnapResult | null>(null)
  const [draftStart, setDraftStart] = useState<SnapResult | null>(null)
  const downPosRef = useRef<{ x: number; y: number } | null>(null)
  const startedInThisPressRef = useRef(false)

  useEffect(() => {
    if (!active) {
      setDraftStart(null)
      setHoverSnap(null)
    }
  }, [active])

  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (draftStart) {
          setDraftStart(null)
        } else {
          onExit()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, draftStart, onExit])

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

  const allPolys = useMemo(
    () => edges.map((e) => ({ id: e.id, poly: resolveEdgePolyline(e, rectMap).poly })),
    [edges, rectMap],
  )

  const getSnap = useCallback(
    (clientX: number, clientY: number): SnapResult => {
      const flow = screenToFlowPosition({ x: clientX, y: clientY })
      return snapEndpointToCircuit(flow, rects, allPolys)
    },
    [screenToFlowPosition, rects, allPolys],
  )

  const commitWire = useCallback(
    (startSnap: SnapResult, endSnap: SnapResult) => {
      if (startSnap.point.x === endSnap.point.x && startSnap.point.y === endSnap.point.y) {
        return
      }
      const fallbackNodeId = nodes.find((n) => n.data.family !== 'note')?.id ?? nodes[0]?.id
      if (!fallbackNodeId) return

      onPushHistory()
      const newId = nextEdgeId()
      const sourceNodeId = startSnap.anchor.kind === 'node' ? startSnap.anchor.nodeId : fallbackNodeId
      const targetNodeId = endSnap.anchor.kind === 'node' ? endSnap.anchor.nodeId : fallbackNodeId

      const newEdge: Edge<EditableEdgeData> = {
        id: newId,
        source: sourceNodeId,
        target: targetNodeId,
        type: 'editable',
        selected: true,
        style: { strokeWidth: 1.8 },
        data: {
          editable: true,
          routeMode: 'step',
          waypoints: [],
          sourceAnchor: startSnap.anchor,
          targetAnchor: endSnap.anchor,
        },
      }

      setNodes((current) => current.map((n) => (n.selected ? { ...n, selected: false } : n)))
      setEdges((current) => [...current.map((e) => (e.selected ? { ...e, selected: false } : e)), newEdge])
      setDraftStart(null)
    },
    [nodes, onPushHistory, nextEdgeId, setNodes, setEdges],
  )

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      setHoverSnap(getSnap(event.clientX, event.clientY))
    },
    [getSnap],
  )

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return
      event.stopPropagation()
      event.preventDefault()
      const snapped = getSnap(event.clientX, event.clientY)
      setHoverSnap(snapped)
      downPosRef.current = { x: event.clientX, y: event.clientY }

      if (!draftStart) {
        setDraftStart(snapped)
        startedInThisPressRef.current = true
      } else {
        startedInThisPressRef.current = false
        commitWire(draftStart, snapped)
      }
    },
    [getSnap, draftStart, commitWire],
  )

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || !draftStart || !startedInThisPressRef.current) return
      const down = downPosRef.current
      if (!down) return
      const dragDist = Math.hypot(event.clientX - down.x, event.clientY - down.y)
      if (dragDist >= 8) {
        const endSnap = getSnap(event.clientX, event.clientY)
        commitWire(draftStart, endSnap)
      }
      startedInThisPressRef.current = false
    },
    [draftStart, getSnap, commitWire],
  )

  const previewPath = useMemo(() => {
    if (!draftStart || !hoverSnap) return ''
    const fallbackId = nodes[0]?.id ?? ''
    const s = resolveWireAnchor(draftStart.anchor, fallbackId, 'right', 0.5, rectMap)
    const t = resolveWireAnchor(hoverSnap.anchor, fallbackId, 'left', 0.5, rectMap)
    const poly = computeAutoOrthogonalPoly(s, t)
    return poly.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  }, [draftStart, hoverSnap, nodes, rectMap])

  if (!active) return null

  return (
    <>
      <div
        className="logisim-wiring-capture nopan nodrag"
        onMouseDown={(e) => e.stopPropagation()}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (draftStart) {
            setDraftStart(null)
          } else {
            onExit()
          }
        }}
      />
      <ViewportPortal>
        <svg className="logisim-wiring-portal" aria-hidden="true">
          {previewPath && <path d={previewPath} className="logisim-wire-preview" />}
          {draftStart && (
            <circle
              cx={draftStart.point.x}
              cy={draftStart.point.y}
              r={4}
              className="logisim-pin-snap snap-pin"
            />
          )}
          {hoverSnap && (
            <circle
              cx={hoverSnap.point.x}
              cy={hoverSnap.point.y}
              r={4.5}
              className={`logisim-pin-snap snap-${hoverSnap.snapKind}`}
            />
          )}
        </svg>
      </ViewportPortal>
    </>
  )
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Carbon (Medium) | Fecha: 2026-12-15 21:44:30 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:42:00 -05:00
