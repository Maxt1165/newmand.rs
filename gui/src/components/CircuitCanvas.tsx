import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  addEdge,
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  reconnectEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type ReactFlowInstance,
} from '@xyflow/react'
import { CircSchematicView } from './CircSchematicView'
import ModuleNode, { type ModuleData } from './ModuleNode'
import { ptKey, type CircComponent } from '../lib/logisimCirc'
import type { PaletteItem } from './ComponentPalette'
import { toCircuitGraphDto } from '../circuitRon'
import type { CpuSubcircuitId } from '../data/cpuSubcircuits'
import { getCircViewSpec, type UserCircInputs } from '../data/circDiagrams'
import {
  evaluarCircuito,
  isTauriRuntime,
  type CircuitDefinitionDto,
  type CircuitGraphDto,
  type ResultadoCircuito,
} from '../ipc'
import { normalizeCoreError, type ErrorVisual, type EstadoSimulacion } from '../types/EstadoSimulacion'

export type CircuitCanvasHandle = {
  addFromPalette: (item: PaletteItem, clientPos?: { clientX: number; clientY: number }) => void
  clearCanvas: () => void
  createSubcircuit: () => void
  selectSubcircuit: (id: CpuSubcircuitId | null) => void
}

const nodeTypes = { module: ModuleNode }

const combinationalFamilies = new Set<ModuleData['family']>([
  'pin',
  'clock',
  'gate',
  'mux2',
  'mux4',
  'demux2',
  'demux4',
  'decoder2x4',
  'decoder3x8',
  'encoder4x2',
  'encoder4x2-priority',
  'half_adder',
  'full_adder',
  'adder_subtractor4',
  'latch_sr_nand',
  'latch_sr_nor',
  'flipflop_sr',
  'flipflop_d',
  'flipflop_jk',
  'flipflop_t',
  'register4',
  'register_load4',
  'counter_async4',
  'counter_sync4',
  'subcircuit',
])

const loadedNodeFamilies = new Set<ModuleData['family']>([
  'register',
  'memory',
  'logic',
  'bus',
  'control',
  'stack',
  'timing',
  ...combinationalFamilies,
])

function isInputPin(node: Node<ModuleData>): boolean {
  if (node.data.family === 'clock') return true
  if (node.data.family !== 'pin') return false
  if (node.data.pinDirection) return node.data.pinDirection === 'in'
  const title = node.data.title.toUpperCase()
  return !title.includes('OUT') && !title.includes('SAL')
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
  onGraphChange?: (
    nodes: Node<ModuleData>[],
    edges: Edge[],
    definitions: CircuitDefinitionDto[],
  ) => void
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
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ModuleData>>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [canvasMode, setCanvasMode] = useState<'edit' | 'interact'>(
    initialPreset === 'cpu' ? 'interact' : 'edit',
  )
  const [currentSubcircuitId, setCurrentSubcircuitId] = useState<CpuSubcircuitId | null>(null)
  const [userCircInputs, setUserCircInputs] = useState<UserCircInputs>({
    toggles: {},
    clkPulseCount: 0,
    resetActive: false,
  })
  const [definitions, setDefinitions] = useState<CircuitDefinitionDto[]>(loadedGraph?.definiciones ?? [])
  const [pinInputs, setPinInputs] = useState<Record<string, boolean>>({})
  const [evalResult, setEvalResult] = useState<ResultadoCircuito | null>(null)

  const sequentialStateRef = useRef<Record<string, boolean[]>>({})
  const evaluationQueueRef = useRef<Promise<void>>(Promise.resolve())
  const evaluationRequestRef = useRef(0)
  const reactFlowInstanceRef = useRef<ReactFlowInstance<Node<ModuleData>, Edge> | null>(null)
  const seqRef = useRef(1)
  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const pinInputsRef = useRef(pinInputs)
  const definitionsRef = useRef(definitions)
  nodesRef.current = nodes
  edgesRef.current = edges
  pinInputsRef.current = pinInputs
  definitionsRef.current = definitions

  const historyRef = useRef<
    Array<{
      nodes: Node<ModuleData>[]
      edges: Edge[]
      pinInputs: Record<string, boolean>
      definitions: CircuitDefinitionDto[]
    }>
  >([])

  const pushHistory = useCallback(() => {
    historyRef.current = [
      ...historyRef.current.slice(-49),
      {
        nodes: nodesRef.current.map((n) => ({ ...n, position: { ...n.position }, data: { ...n.data } })),
        edges: edgesRef.current.map((e) => ({ ...e })),
        pinInputs: { ...pinInputsRef.current },
        definitions: [...definitionsRef.current],
      },
    ]
  }, [])

  const handleUndo = useCallback(() => {
    const prev = historyRef.current.pop()
    if (!prev) return
    setNodes(prev.nodes)
    setEdges(prev.edges)
    setPinInputs(prev.pinInputs)
    setDefinitions(prev.definitions)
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

  // Evalúa combinacionales al cambiar entradas y secuenciales al detectar flancos del reloj (Lienzo libre).
  const graphSignature = useMemo(() => {
    if (initialPreset === 'cpu') return ''
    const combinational = nodes.filter((n) => combinationalFamilies.has(n.data.family))
    if (combinational.length === 0) return ''
    const combinationalIds = new Set(combinational.map((node) => node.id))
    const hasConnectedInput = nodes.some(
      (node) =>
        isInputPin(node) &&
        edges.some((edge) => edge.source === node.id && combinationalIds.has(edge.target)),
    )
    const hasConnectedOutput = nodes.some(
      (node) =>
        node.data.family === 'pin' &&
        !isInputPin(node) &&
        edges.some((edge) => edge.target === node.id && combinationalIds.has(edge.source)),
    )
    if (!hasConnectedInput || !hasConnectedOutput) return ''
    const nSig = combinational
      .map((n) => `${n.id}:${n.data.family}:${n.data.title}:${n.data.gateKind ?? ''}`)
      .join('|')
    const eSig = edges
      .map((e) => `${e.id}:${e.source}.${e.sourceHandle ?? ''}->${e.target}.${e.targetHandle ?? ''}`)
      .join('|')
    const dSig = definitions.map((definition) => `${definition.id}:${definition.nombre}`).join('|')
    const iSig = Object.entries(pinInputs)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v ? 1 : 0}`)
      .join(',')
    return `${nSig}##${eSig}##${iSig}##${dSig}`
  }, [initialPreset, nodes, edges, pinInputs, definitions])

  useEffect(() => {
    if (!graphSignature) {
      setEvalResult(null)
      sequentialStateRef.current = {}
      onError?.(null)
      return
    }
    if (!isTauriRuntime()) return
    const dto = toCircuitGraphDto(nodes, edges, definitions)
    const requestId = ++evaluationRequestRef.current
    const entradas = { ...pinInputs }
    evaluationQueueRef.current = evaluationQueueRef.current.then(async () => {
      try {
        const res = await evaluarCircuito(dto, entradas, sequentialStateRef.current)
        sequentialStateRef.current = res.estado
        if (requestId === evaluationRequestRef.current) {
          setEvalResult(res)
          onError?.(null)
        }
      } catch (err) {
        if (requestId === evaluationRequestRef.current) {
          setEvalResult(null)
          onError?.(normalizeCoreError(err))
        }
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphSignature])

  useEffect(() => {
    if (initialPreset === 'cpu') return
    setNodes((current) =>
      current.map((node) => {
        if (!combinationalFamilies.has(node.data.family)) {
          return { ...node, data: { ...node.data, error: node.id === errorModule } }
        }
        const val = evalResult?.nodos[node.id]
        const outputValues = evalResult?.salidas[node.id]
        const shownValue =
          outputValues && Object.keys(outputValues).length > 1
            ? Object.entries(outputValues)
                .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
                .map(([port, value]) => `${port}:${value ? 1 : 0}`)
                .join(' ')
            : undefined
        const inputPin = isInputPin(node)
        const nextValue = inputPin
          ? `${pinInputs[node.id] ? '1' : '0'}`
          : shownValue ?? (val !== undefined ? `${val ? '1' : '0'}` : node.data.value)
        return {
          ...node,
          data: {
            ...node.data,
            value: nextValue,
            active: inputPin ? Boolean(pinInputs[node.id]) : Boolean(val),
            error: node.id === errorModule,
          },
        }
      }),
    )
    setEdges((current) =>
      current.map((edge) => ({
        ...edge,
        animated: evalResult?.cables[edge.id] ?? false,
      })),
    )
  }, [initialPreset, evalResult, pinInputs, errorModule, setNodes, setEdges])

  useEffect(() => {
    if (initialPreset === 'cpu') {
      onSubcircuitChange?.(currentSubcircuitId)
    }
  }, [initialPreset, currentSubcircuitId, onSubcircuitChange])

  useEffect(() => {
    if (initialPreset === 'cpu') {
      setCanvasMode('interact')
      setNodes((current) => current.map((n) => (n.selected ? { ...n, selected: false } : n)))
      setEdges((current) => current.map((e) => (e.selected ? { ...e, selected: false } : e)))
    }
  }, [initialPreset, setNodes, setEdges])

  useEffect(() => {
    onGraphChange?.(nodes, edges, definitions)
  }, [nodes, edges, definitions, onGraphChange])

  useEffect(() => {
    if (!loadedGraph) return
    const definitionsById = new Map(
      (loadedGraph.definiciones ?? []).map((definition) => [definition.id, definition]),
    )
    const gateKindsById = new Map(
      loadedGraph.nodos
        .filter((node) => node.tipo === 'gate' || node.tipo.startsWith('gate_'))
        .map((node) => [
          node.id,
          node.tipo.startsWith('gate_')
            ? (node.tipo.slice('gate_'.length).toUpperCase() as ModuleData['gateKind'])
            : inferGateKind(node.etiqueta),
        ]),
    )
    const legacyGateInputCounts = new Map<string, number>()
    setNodes(
      loadedGraph.nodos.map((node) => {
        const typedGate = node.tipo.startsWith('gate_')
        const typedPin = node.tipo === 'pin_in' || node.tipo === 'pin_out'
        const normalizedType = typedGate ? 'gate' : typedPin ? 'pin' : node.tipo
        const fam = loadedNodeFamilies.has(normalizedType as ModuleData['family'])
          ? (normalizedType as ModuleData['family'])
          : 'register'
        const typedGateKind = typedGate
          ? (node.tipo.slice('gate_'.length).toUpperCase() as ModuleData['gateKind'])
          : undefined
        return {
          id: node.id,
          type: 'module',
          position: { x: node.x, y: node.y },
          data: {
            title: node.etiqueta,
            value: fam === 'pin' || fam === 'clock' ? '0' : '—',
            family: fam,
            gateKind: fam === 'gate' ? typedGateKind ?? inferGateKind(node.etiqueta) : undefined,
            pinDirection: typedPin ? (node.tipo === 'pin_out' ? 'out' : 'in') : undefined,
            definitionId: node.definicion_id ?? undefined,
            customPorts:
              node.definicion_id && definitionsById.has(node.definicion_id)
                ? {
                    inputs: definitionsById
                      .get(node.definicion_id)!
                      .entradas.map((port, index) => ({ id: `in${index}`, label: port.nombre })),
                    outputs: definitionsById
                      .get(node.definicion_id)!
                      .salidas.map((port, index) => ({ id: `out${index}`, label: port.nombre })),
                  }
                : undefined,
          },
        }
      }),
    )
    setEdges(
      loadedGraph.conexiones.map((edge) => {
        const gateKind = gateKindsById.get(edge.destino)
        let targetHandle = edge.puerto_destino ?? 'in'
        if (gateKind === 'NOT') {
          targetHandle = 'in'
        } else if (gateKind && targetHandle === 'in') {
          const inputIndex = legacyGateInputCounts.get(edge.destino) ?? 0
          legacyGateInputCounts.set(edge.destino, inputIndex + 1)
          targetHandle = inputIndex === 0 ? 'in0' : 'in1'
        }
        return {
          id: edge.id,
          source: edge.origen,
          sourceHandle: edge.puerto_origen ?? 'out',
          target: edge.destino,
          targetHandle,
          type: 'step',
        }
      }),
    )
    setPinInputs({})
    sequentialStateRef.current = {}
    setDefinitions(loadedGraph.definiciones ?? [])
  }, [loadedGraph, setNodes, setEdges])

  const selectSubcircuit = useCallback(
    (id: CpuSubcircuitId | null) => {
      if (initialPreset !== 'cpu') return
      setCurrentSubcircuitId(id)
    },
    [initialPreset],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory()
      setEdges((current) => addEdge({ ...connection, type: 'step' }, current))
    },
    [pushHistory, setEdges],
  )

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      pushHistory()
      setEdges((current) => reconnectEdge(oldEdge, newConnection, current))
    },
    [pushHistory, setEdges],
  )

  function handleAddFromPalette(
    item: PaletteItem,
    clientPos?: { clientX: number; clientY: number },
  ) {
    pushHistory()
    const idx = seqRef.current++
    const id = `${item.idPrefix}-${idx}`
    const flowPos =
      clientPos && reactFlowInstanceRef.current
        ? reactFlowInstanceRef.current.screenToFlowPosition({
            x: clientPos.clientX,
            y: clientPos.clientY,
          })
        : null
    const position = flowPos
      ? { x: Math.round(flowPos.x - 32), y: Math.round(flowPos.y - 20) }
      : { x: 180 + (idx % 4) * 45, y: 80 + (idx % 5) * 80 }
    const newNode: Node<ModuleData> = {
      id,
      type: 'module',
      position,
      data: {
        title: `${item.title} #${idx}`,
        value: item.family === 'pin' || item.family === 'clock' ? '0' : item.defaultValue,
        family: item.family,
        subtitle: item.subtitle,
        gateKind: item.gateKind,
        definitionId: item.definitionId,
        customPorts: item.customPorts,
        pinDirection: item.family === 'pin' ? (item.idPrefix === 'pin-out' ? 'out' : 'in') : undefined,
      },
    }
    setNodes((current) => [...current, newNode])
    if (item.idPrefix === 'pin-in' || item.family === 'clock') {
      setPinInputs((prev) => ({ ...prev, [id]: false }))
    }
  }

  function handleLoadCpu() {
    setCurrentSubcircuitId(null)
    setUserCircInputs({ toggles: {}, clkPulseCount: 0, resetActive: false })
    onError?.(null)
  }

  function handleClearCanvas() {
    pushHistory()
    setNodes([])
    setEdges([])
    setPinInputs({})
    sequentialStateRef.current = {}
    setEvalResult(null)
    onError?.(null)
  }

  function saveSelectedAsSubcircuit() {
    const selected = nodes.filter((node) => node.selected)
    const targetNodes = selected.length >= 2 ? selected : nodes
    if (targetNodes.length < 2) {
      onError?.(
        normalizeCoreError(new Error('Coloca o selecciona al menos dos componentes para crear una caja negra.')),
      )
      return
    }
    const inputPins = targetNodes.filter((node) => isInputPin(node))
    const outputPins = targetNodes.filter((node) => node.data.family === 'pin' && !isInputPin(node))
    if (inputPins.length === 0 || outputPins.length === 0) {
      onError?.(normalizeCoreError(new Error('El circuito necesita al menos un Pin IN y un Pin OUT.')))
      return
    }
    const nombre = window.prompt('Nombre de la caja negra (circuito reusable):')?.trim()
    if (!nombre) return
    const ids = new Set(targetNodes.map((node) => node.id))
    const targetEdges = edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target))
    const definition: CircuitDefinitionDto = {
      id: `subcircuit-${Date.now()}`,
      nombre,
      entradas: inputPins.map((node) => ({ nombre: node.data.title, nodo_pin: node.id })),
      salidas: outputPins.map((node) => ({ nombre: node.data.title, nodo_pin: node.id })),
      circuito: toCircuitGraphDto(targetNodes, targetEdges, definitions),
    }
    pushHistory()
    setDefinitions((current) => [...current, definition])
    onError?.(null)
  }

  useImperativeHandle(ref, () => ({
    addFromPalette: handleAddFromPalette,
    clearCanvas: handleClearCanvas,
    createSubcircuit: saveSelectedAsSubcircuit,
    selectSubcircuit,
  }))

  function togglePin(nodeId: string) {
    const node = nodes.find((candidate) => candidate.id === nodeId)
    if (node?.data.family === 'clock') {
      const clockIds = nodes
        .filter((candidate) => candidate.data.family === 'clock')
        .map((candidate) => candidate.id)
      setPinInputs((prev) => ({
        ...prev,
        ...Object.fromEntries(clockIds.map((id) => [id, !prev[id]])),
      }))
      return
    }
    setPinInputs((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }))
  }

  function renameSelectedNode(nextTitle: string) {
    if (!selectedNode) return
    pushHistory()
    setNodes((current) =>
      current.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...n.data, title: nextTitle } } : n)),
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

  const circViewSpec = useMemo(
    () =>
      initialPreset === 'cpu'
        ? getCircViewSpec(currentSubcircuitId ?? 'pc-root', state ?? null, userCircInputs)
        : null,
    [initialPreset, currentSubcircuitId, state, userCircInputs],
  )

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
          setUserCircInputs((prev) => ({ ...prev, resetActive: false, clkPulseCount: 0 }))
          return
        }
        setUserCircInputs((prev) => {
          const nextReset = !prev.resetActive
          return { ...prev, resetActive: nextReset, clkPulseCount: nextReset ? 0 : prev.clkPulseCount }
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

  function switchCanvasMode(mode: 'edit' | 'interact') {
    if (initialPreset === 'cpu') return
    setCanvasMode(mode)
    if (mode === 'interact') {
      setNodes((current) => current.map((n) => (n.selected ? { ...n, selected: false } : n)))
      setEdges((current) => current.map((e) => (e.selected ? { ...e, selected: false } : e)))
    }
  }

  return (
    <section
      className={`canvas-shell ${isEditMode ? 'mode-edit' : 'mode-interact'}`}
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
                title={initialPreset === 'cpu' ? 'Modo Edición no disponible en la computadora' : 'Modo Edición'}
                className={isEditMode ? 'active' : ''}
                disabled={initialPreset === 'cpu'}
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

          {initialPreset === 'empty' && isEditMode && (selectedNode || selectedEdge) && (
            <div className="canvas-edit-bar" role="toolbar" aria-label="Editar selección">
              {selectedNode ? (
                <label>
                  Nombre
                  <input
                    value={selectedNode.data.title}
                    onChange={(event) => renameSelectedNode(event.target.value)}
                  />
                </label>
              ) : (
                <span>Cable seleccionado: {selectedEdge?.id}</span>
              )}
              {selectedNode && nodes.filter((node) => node.selected).length > 1 && (
                <button type="button" onClick={saveSelectedAsSubcircuit}>
                  Guardar selección como caja
                </button>
              )}
              <button type="button" className="danger-btn" onClick={deleteSelection}>
                Eliminar
              </button>
            </div>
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
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onInit={(instance) => {
                reactFlowInstanceRef.current = instance
              }}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={isEditMode ? onConnect : undefined}
              onReconnect={isEditMode ? onReconnect : undefined}
              isValidConnection={(connection) => {
                if (!connection.targetHandle) return true
                return !edges.some(
                  (edge) =>
                    edge.target === connection.target && edge.targetHandle === connection.targetHandle,
                )
              }}
              connectionMode={ConnectionMode.Loose}
              edgesReconnectable={isEditMode}
              reconnectRadius={10}
              onNodeDragStart={() => {
                if (isEditMode) pushHistory()
              }}
              onNodesDelete={() => {
                if (isEditMode) pushHistory()
              }}
              onEdgesDelete={() => {
                if (isEditMode) pushHistory()
              }}
              onNodeClick={(_event, node) => {
                if (!isEditMode && isInputPin(node)) togglePin(node.id)
              }}
              fitView
              fitViewOptions={{ padding: 0.14 }}
              minZoom={0.35}
              maxZoom={1.6}
              nodesDraggable={isEditMode}
              nodesConnectable={isEditMode}
              elementsSelectable={isEditMode}
              deleteKeyCode={isEditMode ? ['Delete', 'Backspace'] : null}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={12}
                size={1.5}
                color={isLight ? '#9eb2cc' : '#2a3d5c'}
              />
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
          )}
        </div>
      </div>
    </section>
  )
})

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:20:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 14:18:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:30:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:39:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:44:00 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:30:12 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 04:00:29 -05:00
