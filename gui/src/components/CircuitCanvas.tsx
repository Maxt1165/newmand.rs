import {
  forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode,
} from 'react'
import {
  addEdge, Background, BackgroundVariant, ConnectionMode, Controls, MarkerType, MiniMap, ReactFlow,
  reconnectEdge, useEdgesState, useNodesState, type Connection, type Edge, type Node,
} from '@xyflow/react'
import { CircSchematicView } from './CircSchematicView'
import { EditableEdge, WireEditorContext, type EditableEdgeData } from './EditableEdge'
import { LayoutEditorToolbar, type EdgePatch } from './LayoutEditorToolbar'
import { LogisimWiringTool } from './LogisimWiringTool'
import ModuleNode, { type ModuleData } from './ModuleNode'
import { handleIdToSideAndRatio } from '../lib/orthogonalWire'
import { ptKey, type CircComponent } from '../lib/logisimCirc'
import type { PaletteItem } from './ComponentPalette'
import { toCircuitGraphDto } from '../circuitRon'
import { buildSubcircuitGraph, getSubcircuitLabel, type CpuSubcircuitId } from '../data/cpuSubcircuits'
import { generalStartingEdges, generalStartingNodes } from '../data/generalCpuLayout'
import { getCircViewSpec, type UserCircInputs } from '../data/circDiagrams'
import { evaluarCircuito, isTauriRuntime, type CircuitGraphDto } from '../ipc'
import { normalizeCoreError, type ErrorVisual, type EstadoSimulacion } from '../types/EstadoSimulacion'

export type CircuitCanvasHandle = {
  addFromPalette: (item: PaletteItem) => void
  clearCanvas: () => void
  selectSubcircuit: (id: CpuSubcircuitId | null) => void
}

const nodeTypes = { module: ModuleNode }
const edgeTypes = { editable: EditableEdge }

/**
 * Vista habilitada para edición libre estilo Logisim (ver docs/VaultMand/frontend/Editor visual de diagramas.md).
 * Cambiar a 'general' o a un CpuSubcircuitId ('control', 'bus', 'alu', 'memory', etc.) para editar; 'none' fija todo.
 */
const EDITABLE_LAYOUT_TARGET = 'none' as 'none' | 'general' | CpuSubcircuitId

const startingNodes: Node<ModuleData>[] = generalStartingNodes
const startingEdges: Edge[] = generalStartingEdges

function hex(value: number, width: number): string {
  return `${value.toString(16).toUpperCase().padStart(width, '0')}h`
}

function isInputPin(node: Node<ModuleData>): boolean {
  if (node.data.family !== 'pin') return false
  const title = node.data.title.toUpperCase()
  return !title.includes('OUT') && !title.includes('SAL')
}

function formatNodeValue(id: string, state: EstadoSimulacion, fallback: string): string {
  switch (id) {
    case 'timing':
      return `T${state.sc}`
    case 'control':
      return `C=${state.ciclos_totales}`
    case 'memory':
      return `AR=${hex(state.ar, 3)} · ${state.mem_read ? 'R' : state.mem_write ? 'W' : 'IDLE'}`
    case 'ar':
      return hex(state.ar, 3)
    case 'pc':
      return hex(state.pc, 3)
    case 'dr':
      return hex(state.dr, 4)
    case 'alu':
      return ''
    case 'ac':
      return hex(state.ac, 4)
    case 'ir':
      return `${hex(state.ir, 4)} · I=${state.i ? 1 : 0}`
    case 'tr':
      return hex(state.tr, 4)
    case 'stack':
      return `SP=${hex(state.sp, 3)} / ${hex(state.stack_limit, 3)}`
    case 'bus':
      return `S=${state.bus_sel.toString(2).padStart(3, '0')} · ${hex(state.bus_val, 4)}`
    default:
      return fallback
  }
}

function isNodeActive(id: string, state: EstadoSimulacion): boolean {
  switch (id) {
    case 'timing':
    case 'control':
      return state.h
    case 'memory':
      return state.mem_read || state.mem_write
    case 'bus':
      return state.bus_sel !== 0
    case 'ar':
      return state.bus_sel === 1 || state.s_sp || state.sc === 0
    case 'pc':
      return state.bus_sel === 2 || state.sc === 0
    case 'dr':
      return state.bus_sel === 3
    case 'ac':
      return state.bus_sel === 4
    case 'ir':
      return state.bus_sel === 5 || state.sc === 2
    case 'tr':
      return state.bus_sel === 6
    case 'stack':
      return state.s_sp
    default:
      return false
  }
}

function inferGateKind(etiqueta: string): ModuleData['gateKind'] {
  const upper = etiqueta.toUpperCase()
  if (upper.startsWith('NAND')) return 'NAND'
  if (upper.startsWith('NOR')) return 'NOR'
  if (upper.startsWith('XOR')) return 'XOR'
  if (upper.startsWith('AND')) return 'AND'
  if (upper.startsWith('NOT')) return 'NOT'
  if (upper.startsWith('OR')) return 'OR'
  return undefined
}

type Props = {
  initialPreset?: 'empty' | 'cpu'
  state?: EstadoSimulacion | null
  theme?: 'light' | 'dark'
  errorModule?: string
  loadedGraph?: CircuitGraphDto | null
  topBar?: ReactNode
  onGraphChange?: (nodes: Node<ModuleData>[], edges: Edge[]) => void
  onError?: (error: ErrorVisual | null) => void
  onSubcircuitChange?: (id: CpuSubcircuitId | null) => void
  onOpenMemory?: () => void
  onStepClock?: () => void
  onResetSimulation?: () => void
}

export const CircuitCanvas = forwardRef<CircuitCanvasHandle, Props>(function CircuitCanvas(
  {
    initialPreset = 'empty',
    state,
    theme = 'dark',
    errorModule,
    loadedGraph,
    topBar,
    onGraphChange,
    onError,
    onSubcircuitChange,
    onOpenMemory,
    onStepClock,
    onResetSimulation,
  },
  ref,
) {
  const [nodes, setNodes, onNodesChange] = useNodesState(
    initialPreset === 'cpu' ? startingNodes : [],
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    initialPreset === 'cpu' ? startingEdges : [],
  )
  const [canvasMode, setCanvasMode] = useState<'edit' | 'interact'>('edit')
  const [wiringMode, setWiringMode] = useState(false)
  const [subcircuitStack, setSubcircuitStack] = useState<CpuSubcircuitId[]>([])
  const [subcircuitClkOn, setSubcircuitClkOn] = useState<boolean | undefined>(undefined)
  const [userCircInputs, setUserCircInputs] = useState<UserCircInputs>({
    toggles: {},
    clkPulseCount: 0,
    resetActive: false,
  })
  const subcircuitStackRef = useRef(subcircuitStack)
  subcircuitStackRef.current = subcircuitStack
  const currentSubcircuitId = subcircuitStack.length > 0 ? subcircuitStack[subcircuitStack.length - 1] : null
  const loadedSubcircuitRef = useRef<CpuSubcircuitId | null>(null)
  const pcSnapshotRef = useRef<{ nodes: Node<ModuleData>[]; edges: Edge[] } | null>(null)
  const [pinInputs, setPinInputs] = useState<Record<string, boolean>>({})
  const [evalResult, setEvalResult] = useState<{
    nodos: Record<string, boolean>
    cables: Record<string, boolean>
  } | null>(null)
  const seqRef = useRef(1)
  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const pinInputsRef = useRef(pinInputs)
  nodesRef.current = nodes
  edgesRef.current = edges
  pinInputsRef.current = pinInputs
  const historyRef = useRef<
    Array<{
      nodes: Node<ModuleData>[]
      edges: Edge[]
      pinInputs: Record<string, boolean>
    }>
  >([])

  const pushHistory = useCallback(() => {
    historyRef.current = [
      ...historyRef.current.slice(-49),
      {
        nodes: nodesRef.current.map((n) => ({
          ...n,
          position: { ...n.position },
          style: n.style ? { ...n.style } : undefined,
          data: { ...n.data },
        })),
        edges: edgesRef.current.map((e) => ({
          ...e,
          data: e.data ? { ...(e.data as Record<string, unknown>) } : undefined,
        })),
        pinInputs: { ...pinInputsRef.current },
      },
    ]
  }, [])

  const handleUndo = useCallback(() => {
    const prev = historyRef.current.pop()
    if (!prev) return
    setNodes(prev.nodes)
    setEdges(prev.edges)
    setPinInputs(prev.pinInputs)
  }, [setNodes, setEdges])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
        const target = event.target as HTMLElement | null
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable ||
            target.closest('.cm-editor'))
        ) {
          return
        }
        if (historyRef.current.length > 0) {
          event.preventDefault()
          handleUndo()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleUndo])

  const selectedNode = useMemo(() => nodes.find((n) => n.selected) ?? null, [nodes])
  const selectedEdge = useMemo(() => edges.find((e) => e.selected) ?? null, [edges])

  // Evaluar lógica combinacional en vivo (sin reloj) cuando hay pines o puertas en el lienzo
  const graphSignature = useMemo(() => {
    if (currentSubcircuitId) return ''
    const combinational = nodes.filter((n) => n.data.family === 'pin' || n.data.family === 'gate')
    if (combinational.length === 0) return ''
    const nSig = combinational.map((n) => `${n.id}:${n.data.family}:${n.data.title}`).join('|')
    const eSig = edges.map((e) => `${e.id}:${e.source}->${e.target}`).join('|')
    const iSig = Object.entries(pinInputs)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v ? 1 : 0}`)
      .join(',')
    return `${nSig}##${eSig}##${iSig}`
  }, [currentSubcircuitId, nodes, edges, pinInputs])

  useEffect(() => {
    if (!graphSignature) {
      setEvalResult(null)
      return
    }
    if (!isTauriRuntime()) return
    const dto = toCircuitGraphDto(nodes, edges)
    let cancelled = false
    void evaluarCircuito(dto, pinInputs)
      .then((res) => {
        if (cancelled) return
        setEvalResult(res)
        onError?.(null)
      })
      .catch((err) => {
        if (cancelled) return
        onError?.(normalizeCoreError(err))
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphSignature])

  const renameNodeById = useCallback(
    (nodeId: string, nextTitle: string) => {
      pushHistory()
      setNodes((current) =>
        current.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, title: nextTitle } } : n)),
      )
    },
    [pushHistory, setNodes],
  )

  const navigateToBreadcrumb = useCallback(
    (index: number) => {
      setWiringMode(false)
      if (index < 0) {
        loadedSubcircuitRef.current = null
        setSubcircuitStack([])
        if (pcSnapshotRef.current) {
          setNodes(pcSnapshotRef.current.nodes)
          setEdges(pcSnapshotRef.current.edges)
          pcSnapshotRef.current = null
        }
        return
      }
      setSubcircuitStack((prev) => prev.slice(0, index + 1))
    },
    [setNodes, setEdges],
  )

  const selectSubcircuit = useCallback(
    (id: CpuSubcircuitId | null) => {
      if (initialPreset !== 'cpu') return
      setWiringMode(false)
      if (id === null) {
        navigateToBreadcrumb(-1)
        return
      }
      if (subcircuitStackRef.current.length === 0) {
        pcSnapshotRef.current = {
          nodes: nodesRef.current.map((n) => ({ ...n, position: { ...n.position }, data: { ...n.data } })),
          edges: edgesRef.current.map((e) => ({ ...e })),
        }
      }
      if (id.startsWith('bus8-')) {
        setSubcircuitStack(['bus', id])
      } else if (id.startsWith('modreg-')) {
        const reg = id.split('-')[1] as CpuSubcircuitId
        setSubcircuitStack([reg, id])
      } else {
        setSubcircuitStack([id])
      }
    },
    [initialPreset, navigateToBreadcrumb],
  )

  const toggleSubcircuitClk = useCallback(() => {
    setSubcircuitClkOn((prev) => !(prev ?? false))
  }, [])

  useEffect(() => {
    if (initialPreset === 'cpu') {
      onSubcircuitChange?.(currentSubcircuitId)
    }
  }, [initialPreset, currentSubcircuitId, onSubcircuitChange])

  useEffect(() => {
    if (initialPreset === 'cpu' && currentSubcircuitId) {
      const spec = buildSubcircuitGraph(currentSubcircuitId, state ?? null, subcircuitClkOn)
      const isSubcircuitTarget = currentSubcircuitId === EDITABLE_LAYOUT_TARGET
      const canInlineSub = isSubcircuitTarget && canvasMode === 'edit'

      if (isSubcircuitTarget && loadedSubcircuitRef.current === currentSubcircuitId) {
        const specNodesById = new Map(spec.nodes.map((n) => [n.id, n]))
        const specEdgesById = new Map(spec.edges.map((e) => [e.id, e]))
        setNodes((current) =>
          current.map((node) => {
            const specNode = specNodesById.get(node.id)
            if (!specNode) {
              return {
                ...node,
                data: {
                  ...node.data,
                  canResize: canInlineSub,
                  canInlineEdit: canInlineSub,
                  onInlineRename: renameNodeById,
                },
              }
            }
            return {
              ...node,
              data: {
                ...node.data,
                value: specNode.data.value,
                active: specNode.data.active,
                activeBit: specNode.data.activeBit,
                toggled: specNode.data.toggled,
                fixedSize: true,
                canResize: canInlineSub,
                canInlineEdit: canInlineSub,
                onInlineRename: renameNodeById,
                toggleDisabled: canvasMode === 'edit',
                onToggle:
                  specNode.data.toggleable && canvasMode === 'interact' ? toggleSubcircuitClk : undefined,
              },
            }
          }),
        )
        setEdges((current) =>
          current.map((edge) => {
            const specEdge = specEdgesById.get(edge.id)
            const nextData =
              edge.type === 'editable'
                ? { ...(edge.data as EditableEdgeData | undefined), editable: canInlineSub }
                : edge.data
            return {
              ...edge,
              data: nextData,
              animated: specEdge ? specEdge.animated : edge.animated,
            }
          }),
        )
        return
      }

      loadedSubcircuitRef.current = currentSubcircuitId
      setNodes(
        spec.nodes.map((n) => ({
          ...n,
          data: {
            ...n.data,
            fixedSize: isSubcircuitTarget ? true : n.data.fixedSize,
            canResize: canInlineSub,
            canInlineEdit: canInlineSub,
            onInlineRename: renameNodeById,
            toggleDisabled: canvasMode === 'edit',
            onToggle: n.data.toggleable && canvasMode === 'interact' ? toggleSubcircuitClk : undefined,
          },
        })),
      )
      setEdges(
        spec.edges.map((e) =>
          e.type === 'editable'
            ? { ...e, data: { ...(e.data as EditableEdgeData | undefined), editable: canInlineSub } }
            : e,
        ),
      )
      return
    }
    loadedSubcircuitRef.current = null
    const canInline =
      initialPreset === 'cpu' && !currentSubcircuitId && canvasMode === 'edit' && EDITABLE_LAYOUT_TARGET === 'general'
    setNodes((current) =>
      current.map((node) => {
        if (node.data.family === 'pin' || node.data.family === 'gate') {
          const val = evalResult?.nodos[node.id]
          const nextValue =
            val !== undefined
              ? `${val ? '1' : '0'}`
              : isInputPin(node)
                ? `${pinInputs[node.id] ? '1' : '0'}`
                : node.data.value
          return {
            ...node,
            data: {
              ...node.data,
              value: nextValue,
              active: Boolean(val),
              error: node.id === errorModule,
            },
          }
        }
        return {
          ...node,
          data: {
            ...node.data,
            value: state ? formatNodeValue(node.id, state, node.data.value) : node.data.value,
            activeBit: node.id === 'timing' && state ? state.sc % 16 : node.data.activeBit,
            active: state ? isNodeActive(node.id, state) : false,
            error: node.id === errorModule,
            canResize: canInline,
            canInlineEdit: canInline,
            onInlineRename: renameNodeById,
          },
        }
      }),
    )

    setEdges((current) =>
      current.map((edge) => {
        const nextData =
          edge.type === 'editable'
            ? { ...(edge.data as EditableEdgeData | undefined), editable: canInline }
            : edge.data
        const combActive = evalResult?.cables[edge.id]
        if (combActive !== undefined) {
          return { ...edge, data: nextData, animated: combActive }
        }
        if (!state) return { ...edge, data: nextData, animated: false }
        return {
          ...edge,
          data: nextData,
          animated:
            (edge.id === 'memory-bus' && state.mem_read) ||
            (edge.id === 'pc-bus' && state.bus_sel === 2) ||
            (edge.id === 'ac-bus' && state.bus_sel === 4) ||
            (edge.id === 'tr-bus' && state.bus_sel === 6) ||
            (edge.id === 'stack-ar' && state.s_sp) ||
            (edge.id === 'control-bus' && state.bus_sel !== 0),
        }
      }),
    )
  }, [
    state,
    evalResult,
    pinInputs,
    errorModule,
    initialPreset,
    currentSubcircuitId,
    subcircuitClkOn,
    canvasMode,
    renameNodeById,
    toggleSubcircuitClk,
    setNodes,
    setEdges,
  ])

  useEffect(() => {
    onGraphChange?.(nodes, edges)
  }, [nodes, edges, onGraphChange])

  useEffect(() => {
    if (!loadedGraph) return
    const families = new Set<ModuleData['family']>([
      'register', 'memory', 'logic', 'bus', 'control', 'stack', 'gate', 'pin', 'timing',
    ])
    setNodes(
      loadedGraph.nodos.map((node) => {
        const fam = families.has(node.tipo as ModuleData['family'])
          ? (node.tipo as ModuleData['family'])
          : 'register'
        return {
          id: node.id,
          type: 'module',
          position: { x: node.x, y: node.y },
          data: {
            title: node.etiqueta,
            value: fam === 'pin' ? '0' : '—',
            family: fam,
            gateKind: fam === 'gate' ? inferGateKind(node.etiqueta) : undefined,
          },
        }
      }),
    )
    setEdges(
      loadedGraph.conexiones.map((edge) => ({
        id: edge.id,
        source: edge.origen,
        target: edge.destino,
        type: 'step',
      })),
    )
    setPinInputs({})
  }, [loadedGraph, setNodes, setEdges])

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory()
      setEdges((current) =>
        addEdge(
          initialPreset === 'cpu'
            ? {
                ...connection,
                type: 'editable',
                markerEnd: { type: MarkerType.ArrowClosed },
                data: { editable: true, waypoints: [], routeMode: 'step' } satisfies EditableEdgeData,
              }
            : { ...connection, type: 'step' },
          current,
        ),
      )
    },
    [initialPreset, pushHistory, setEdges],
  )

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      pushHistory()
      setEdges((current) => reconnectEdge(oldEdge, newConnection, current))
    },
    [pushHistory, setEdges],
  )

  function handleAddFromPalette(item: PaletteItem) {
    pushHistory()
    const idx = seqRef.current++
    const id = `${item.idPrefix}-${idx}`
    const newNode: Node<ModuleData> = {
      id,
      type: 'module',
      position: { x: 180 + ((idx % 4) * 45), y: 80 + ((idx % 5) * 80) },
      data: {
        title: `${item.title} #${idx}`,
        value: item.family === 'pin' ? '0' : item.defaultValue,
        family: item.family,
        subtitle: item.subtitle,
        gateKind: item.gateKind,
      },
    }
    setNodes((current) => [...current, newNode])
    if (item.idPrefix === 'pin-in') {
      setPinInputs((prev) => ({ ...prev, [id]: false }))
    }
  }

  function handleLoadCpu() {
    pushHistory()
    setWiringMode(false)
    loadedSubcircuitRef.current = null
    setSubcircuitStack([])
    pcSnapshotRef.current = null
    setNodes(startingNodes)
    setEdges(startingEdges)
    setPinInputs({})
    onError?.(null)
  }

  function handleClearCanvas() {
    pushHistory()
    setNodes([])
    setEdges([])
    setPinInputs({})
    setEvalResult(null)
    onError?.(null)
  }

  useImperativeHandle(ref, () => ({
    addFromPalette: handleAddFromPalette,
    clearCanvas: handleClearCanvas,
    selectSubcircuit,
  }))

  function togglePin(nodeId: string) {
    setPinInputs((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }))
  }

  function renameSelectedNode(nextTitle: string) {
    if (!selectedNode) return
    pushHistory()
    setNodes((current) =>
      current.map((n) =>
        n.id === selectedNode.id ? { ...n, data: { ...n.data, title: nextTitle } } : n,
      ),
    )
  }

  function handleAddTextNote() {
    pushHistory()
    const idx = seqRef.current++
    const id = `note-${idx}`
    const newNode: Node<ModuleData> = {
      id,
      type: 'module',
      position: { x: 220 + ((idx % 4) * 30), y: 120 + ((idx % 4) * 30) },
      style: { width: 120, height: 34 },
      data: {
        title: 'Etiqueta',
        value: '',
        family: 'note',
        canResize: true,
        canInlineEdit: true,
        onInlineRename: renameNodeById,
      },
    }
    setNodes((current) => [...current, newNode])
  }

  function updateSelectedEdge(patch: EdgePatch) {
    if (!selectedEdge) return
    pushHistory()
    setEdges((current) =>
      current.map((e) => {
        if (e.id !== selectedEdge.id) return e
        const prevData = (e.data as EditableEdgeData | undefined) ?? { editable: true, waypoints: [], routeMode: 'step' }
        const srcSide = patch.sourceHandle ? handleIdToSideAndRatio(patch.sourceHandle) : null
        const tgtSide = patch.targetHandle ? handleIdToSideAndRatio(patch.targetHandle) : null
        const nextData: EditableEdgeData = {
          ...prevData,
          ...(patch.routeMode !== undefined ? { routeMode: patch.routeMode } : {}),
          ...(patch.clearWaypoints ? { waypoints: [] } : {}),
          ...(srcSide
            ? {
                waypoints: [],
                sourceAnchor: { kind: 'node', nodeId: e.source, side: srcSide.side, ratio: srcSide.ratio },
              }
            : {}),
          ...(tgtSide
            ? {
                waypoints: [],
                targetAnchor: { kind: 'node', nodeId: e.target, side: tgtSide.side, ratio: tgtSide.ratio },
              }
            : {}),
        }
        const arrowMarkers =
          patch.arrowMode === 'none'
            ? { markerStart: undefined, markerEnd: undefined }
            : patch.arrowMode === 'end'
              ? { markerStart: undefined, markerEnd: { type: MarkerType.ArrowClosed } }
              : patch.arrowMode === 'both'
                ? {
                    markerStart: { type: MarkerType.ArrowClosed },
                    markerEnd: { type: MarkerType.ArrowClosed },
                  }
                : {}
        return {
          ...e,
          ...(patch.label !== undefined ? { label: patch.label } : {}),
          ...(e.type !== 'editable' && patch.routeMode !== undefined ? { type: patch.routeMode } : {}),
          ...(e.type === 'editable' ? { data: nextData } : {}),
          ...(patch.sourceHandle !== undefined ? { sourceHandle: patch.sourceHandle } : {}),
          ...(patch.targetHandle !== undefined ? { targetHandle: patch.targetHandle } : {}),
          ...(patch.strokeWidth !== undefined
            ? { style: { ...e.style, strokeWidth: patch.strokeWidth } }
            : {}),
          ...arrowMarkers,
        }
      }),
    )
  }

  function deleteSelection() {
    if (selectedNode) {
      pushHistory()
      const id = selectedNode.id
      setNodes((current) => current.filter((n) => n.id !== id))
      setEdges((current) => current.filter((e) => e.source !== id && e.target !== id))
      setPinInputs((prev) => {
        const copy = { ...prev }
        delete copy[id]
        return copy
      })
      return
    }
    if (selectedEdge) {
      pushHistory()
      setEdges((current) => current.filter((e) => e.id !== selectedEdge.id))
    }
  }

  const isLight = theme === 'light'

  const isEditMode = canvasMode === 'edit'
  const isCpuEditTarget =
    initialPreset === 'cpu' &&
    ((!currentSubcircuitId && EDITABLE_LAYOUT_TARGET === 'general') ||
      (currentSubcircuitId !== null && currentSubcircuitId === EDITABLE_LAYOUT_TARGET))
  const isCpuFreeEdit = isEditMode && isCpuEditTarget
  const isCpuLockedLayout =
    initialPreset === 'cpu' &&
    (!currentSubcircuitId || currentSubcircuitId === EDITABLE_LAYOUT_TARGET) &&
    !isCpuFreeEdit
  const effectiveEdit = initialPreset === 'empty' ? isEditMode : isCpuFreeEdit
  const activeWiring = isCpuFreeEdit && wiringMode
  const circViewSpec = useMemo(
    () =>
      initialPreset === 'cpu'
        ? getCircViewSpec(currentSubcircuitId ?? 'pc-root', state ?? null, userCircInputs)
        : null,
    [initialPreset, currentSubcircuitId, state, userCircInputs],
  )
  const isCircSchematic = circViewSpec !== null

  const handleToggleCircInput = useCallback(
    (comp: CircComponent) => {
      const labelUp = (comp.label ?? '').toUpperCase()
      const key = ptKey(comp.x, comp.y)
      if (comp.kind === 'Clock' || labelUp === 'CLK') {
        if (onStepClock && state) {
          onStepClock()
          setUserCircInputs((prev) => ({
            ...prev,
            toggles: { ...prev.toggles, clk: prev.toggles['clk'] ? 0 : 1 },
            clkPulseCount: 0,
            resetActive: false,
          }))
          return
        }
        setUserCircInputs((prev) => {
          const nextClk = prev.toggles['clk'] ? 0 : 1
          return {
            ...prev,
            toggles: { ...prev.toggles, clk: nextClk },
            clkPulseCount: nextClk === 1 ? prev.clkPulseCount + 1 : prev.clkPulseCount,
            resetActive: false,
          }
        })
        return
      }
      if (labelUp === 'RESET' || labelUp === 'RST') {
        if (onResetSimulation && state) {
          onResetSimulation()
          setUserCircInputs((prev) => ({
            ...prev,
            resetActive: false,
            clkPulseCount: 0,
          }))
          return
        }
        setUserCircInputs((prev) => {
          const nextReset = !prev.resetActive
          return {
            ...prev,
            resetActive: nextReset,
            clkPulseCount: nextReset ? 0 : prev.clkPulseCount,
          }
        })
        return
      }
      setUserCircInputs((prev) => {
        if (labelUp === 'A' || labelUp === 'S' || labelUp === 'T' || labelUp === 'N') {
          const aluKey = `alu-${labelUp}`
          const nextVal = prev.toggles[aluKey] ? 0 : 1
          return { ...prev, toggles: { ...prev.toggles, [aluKey]: nextVal, [key]: nextVal } }
        }
        const nextVal = prev.toggles[key] ? 0 : 1
        return { ...prev, toggles: { ...prev.toggles, [key]: nextVal } }
      })
    },
    [onStepClock, onResetSimulation, state],
  )

  const nextWireId = useCallback(() => `wire-${seqRef.current++}`, [])
  const wireEditorCtx = useMemo(
    () => ({ pushHistory, wiringMode: activeWiring }),
    [pushHistory, activeWiring],
  )

  function switchCanvasMode(mode: 'edit' | 'interact') {
    setCanvasMode(mode)
    if (mode === 'interact') {
      setWiringMode(false)
      setNodes((current) => current.map((n) => (n.selected ? { ...n, selected: false } : n)))
      setEdges((current) => current.map((e) => (e.selected ? { ...e, selected: false } : e)))
    }
  }

  return (
    <section
      className={`canvas-shell ${isEditMode ? 'mode-edit' : 'mode-interact'} ${isCpuFreeEdit ? 'cpu-free-layout' : ''} ${isCpuLockedLayout ? 'cpu-locked-layout' : ''}`}
      aria-label="Canvas del datapath"
    >
      <div className="canvas-workspace">
        <div className="canvas-flow-area">
          {topBar && <div className="canvas-clock-bar">{topBar}</div>}
          <div className="canvas-top-right-controls">
            <div className="canvas-mode-bar" role="group" aria-label="Modo del lienzo">
              <button
                type="button"
                aria-pressed={isEditMode}
                aria-label="Modo Edición"
                title="Modo Edición"
                className={isEditMode ? 'active' : ''}
                onClick={() => switchCanvasMode('edit')}
              >
                <svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2.5" y="5" width="15" height="10" rx="1.5" />
                  <path d="M5.5 8.5h1.5M9.25 8.5h1.5M13 8.5h1.5M5.5 11.5h1.5M13 11.5h1.5M8 11.5h4" />
                </svg>
              </button>
              <button
                type="button"
                aria-pressed={!isEditMode}
                aria-label="Modo Interacción"
                title="Modo Interacción"
                className={!isEditMode ? 'active' : ''}
                onClick={() => switchCanvasMode('interact')}
              >
                <svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2.5" y="3.5" width="15" height="10.5" rx="1.5" />
                  <path d="M7 16.5h6M10 14v2.5" />
                </svg>
              </button>
            </div>
            {initialPreset === 'cpu' && (
              <div className="canvas-sim-actions">
                <button
                  type="button"
                  className="sim-icon-btn"
                  aria-label="Restaurar CPU"
                  title="Restaurar CPU"
                  onClick={handleLoadCpu}
                >
                  <svg viewBox="0 0 20 20" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="6" y="6" width="8" height="8" rx="1" />
                    <path d="M8.5 6V3.5M11.5 6V3.5M8.5 16.5V14M11.5 16.5V14M6 8.5H3.5M6 11.5H3.5M16.5 8.5H14M16.5 11.5H14" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          {!isCircSchematic && effectiveEdit && (selectedNode || selectedEdge || isCpuFreeEdit) && (
            <LayoutEditorToolbar
              viewName={
                initialPreset === 'cpu'
                  ? currentSubcircuitId
                    ? getSubcircuitLabel(currentSubcircuitId)
                    : 'computadora'
                  : 'lienzo'
              }
              selectedNode={selectedNode}
              selectedEdge={selectedEdge}
              nodes={nodes}
              edges={edges}
              onRenameNode={renameSelectedNode}
              onUpdateEdge={updateSelectedEdge}
              onAddNote={isCpuFreeEdit ? handleAddTextNote : undefined}
              wiringMode={isCpuFreeEdit ? activeWiring : undefined}
              onToggleWiringMode={isCpuFreeEdit ? () => setWiringMode((prev) => !prev) : undefined}
              onDeleteSelection={deleteSelection}
            />
          )}

          {circViewSpec ? (
            <CircSchematicView
              diagram={circViewSpec.diagram}
              overrides={circViewSpec.overrides}
              theme={theme}
              onToggleInput={circViewSpec.readOnlyInputs ? undefined : handleToggleCircInput}
              canNavigate={(comp) => circViewSpec.resolveNavigation(comp) !== null}
              onSelectSubcircuit={(comp) => {
                const target = circViewSpec.resolveNavigation(comp)
                if (target === 'memory') {
                  onOpenMemory?.()
                  return
                }
                if (target) selectSubcircuit(target)
              }}
            />
          ) : (
            <WireEditorContext.Provider value={wireEditorCtx}>
              <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={effectiveEdit && initialPreset !== 'cpu' ? onConnect : undefined}
              onReconnect={effectiveEdit && initialPreset !== 'cpu' ? onReconnect : undefined}
              connectionMode={ConnectionMode.Loose}
              edgesReconnectable={effectiveEdit && initialPreset !== 'cpu'}
              reconnectRadius={10}
              snapToGrid={isCpuFreeEdit}
              snapGrid={[5, 5]}
              onNodeDragStart={() => {
                if (effectiveEdit) pushHistory()
              }}
              onNodesDelete={() => {
                if (effectiveEdit) pushHistory()
              }}
              onEdgesDelete={() => {
                if (effectiveEdit) pushHistory()
              }}
              onNodeClick={(_event, node) => {
                if (!isEditMode && isInputPin(node)) togglePin(node.id)
              }}
              fitView
              fitViewOptions={{ padding: 0.14 }}
              minZoom={0.35}
              maxZoom={1.6}
              nodesDraggable={effectiveEdit && !activeWiring}
              nodesConnectable={effectiveEdit && initialPreset !== 'cpu'}
              elementsSelectable={effectiveEdit && !activeWiring}
              deleteKeyCode={effectiveEdit ? ['Delete', 'Backspace'] : null}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={initialPreset === 'cpu' ? 10 : 12}
                size={1.5}
                color={isLight ? '#9eb2cc' : '#2a3d5c'}
              />
              {initialPreset === 'cpu' && (
                <LogisimWiringTool
                  active={activeWiring}
                  onExit={() => setWiringMode(false)}
                  onPushHistory={pushHistory}
                  nextEdgeId={nextWireId}
                />
              )}
              <MiniMap
                style={{ width: 160, height: 120 }}
                nodeColor={(node) =>
                  node.data.error
                    ? '#f43f5e'
                    : node.data.active
                      ? isLight
                        ? '#059669'
                        : '#34d399'
                      : isLight
                        ? '#9cb0cc'
                        : '#3d5478'
                }
                maskColor={isLight ? 'rgba(240,245,252,.72)' : 'rgba(11,18,32,.78)'}
              />
                <Controls showInteractive={false} />
              </ReactFlow>
            </WireEditorContext.Provider>
          )}
        </div>
      </div>
    </section>
  )
})

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:20:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:19:48 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:34:34 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:07:34 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:42:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:44:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:47:30 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:49:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:56:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:57:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 02:00:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 02:00:30 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 02:01:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 14:00:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 14:18:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-15 19:25:47 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:11:59 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:17:16 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:30:57 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:50:59 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:00:55 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:16:44 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 21:22:01 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Carbon (Medium) | Fecha: 2026-12-15 21:31:30 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:38:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:42:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:16:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:27:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:36:00 -05:00
