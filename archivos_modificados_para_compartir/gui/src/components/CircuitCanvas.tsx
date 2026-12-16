import {
  forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode,
} from 'react'
import {
  addEdge, Background, BackgroundVariant, Controls, MiniMap, ReactFlow,
  useEdgesState, useNodesState, type Connection, type Edge, type Node,
} from '@xyflow/react'
import ModuleNode, { type ModuleData } from './ModuleNode'
import type { PaletteItem } from './ComponentPalette'
import { toCircuitGraphDto } from '../circuitRon'
import { evaluarCircuito, isTauriRuntime, type CircuitDefinitionDto, type CircuitGraphDto, type ResultadoCircuito } from '../ipc'
import { normalizeCoreError, type ErrorVisual, type EstadoSimulacion } from '../types/EstadoSimulacion'

export type CircuitCanvasHandle = {
  addFromPalette: (item: PaletteItem) => void
  clearCanvas: () => void
}

const nodeTypes = { module: ModuleNode }

// Disposición inspirada en PC.circ (Logisim-evolution) + extensión Stack/SP y TR
const startingNodes: Node<ModuleData>[] = [
  { id: 'timing', type: 'module', position: { x: 20, y: 25 }, data: { title: 'Secuencia · SC', value: 'T0', family: 'timing', subtitle: 'T0..T7', activeBit: 0 } },
  { id: 'control', type: 'module', position: { x: 20, y: 210 }, data: { title: 'UNDCTRL · Control', value: 'T0 · H=1', family: 'control', subtitle: 'D0..D7 · R' } },

  { id: 'memory', type: 'module', position: { x: 270, y: 20 }, data: { title: 'RAM · 4096 × 16', value: 'AR=000h', family: 'memory', subtitle: 'M_R · M_W' } },
  { id: 'ar', type: 'module', position: { x: 270, y: 125 }, data: { title: 'AR_12 · Dirección', value: '000h', family: 'register', subtitle: '12 bits · MUX' } },
  { id: 'pc', type: 'module', position: { x: 270, y: 230 }, data: { title: 'PC_12 · Programa', value: '000h', family: 'register', subtitle: '12 bits' } },
  { id: 'dr', type: 'module', position: { x: 270, y: 335 }, data: { title: 'DR_16 · Datos', value: '0000h', family: 'register', subtitle: '16 bits' } },
  { id: 'alu', type: 'module', position: { x: 270, y: 440 }, data: { title: 'ALU_16', value: 'E=0 · AC=0000h', family: 'logic', subtitle: 'AND · ADD · SHF' } },
  { id: 'ac', type: 'module', position: { x: 270, y: 545 }, data: { title: 'AC_16 · Acumulador', value: '0000h', family: 'register', subtitle: '16 bits' } },
  { id: 'ir', type: 'module', position: { x: 525, y: 440 }, data: { title: 'IR_16 · Instrucción', value: '0000h', family: 'register', subtitle: 'I · Opcode' } },
  { id: 'tr', type: 'module', position: { x: 525, y: 545 }, data: { title: 'TR_16 · Temporal', value: '0000h', family: 'register', subtitle: '16 bits' } },
  { id: 'stack', type: 'module', position: { x: 525, y: 310 }, data: { title: 'SP_12 · Pila + MUX', value: 'SP=000h', family: 'stack', subtitle: 'S_SP → AR' } },

  { id: 'bus', type: 'module', position: { x: 525, y: 75 }, data: { title: 'CTRL_BUS · 16b', value: 'S=000 · 0000h', family: 'bus', subtitle: '1:AR 2:PC 3:DR 4:AC 5:IR 6:TR 7:M' } },
]

const startingEdges: Edge[] = [
  { id: 'timing-control', source: 'timing', target: 'control', label: 'SC', type: 'step' },
  { id: 'control-bus', source: 'control', target: 'bus', label: 'S2 S1 S0', type: 'step' },
  { id: 'ar-memory', source: 'ar', target: 'memory', label: 'AR[11:0]', type: 'step' },
  { id: 'memory-bus', source: 'memory', target: 'bus', label: 'S=111', type: 'step' },
  { id: 'pc-bus', source: 'pc', target: 'bus', label: 'S=010', type: 'step' },
  { id: 'dr-alu', source: 'dr', target: 'alu', label: 'DR', type: 'step' },
  { id: 'alu-ac', source: 'alu', target: 'ac', label: 'AC+', type: 'step' },
  { id: 'ac-bus', source: 'ac', target: 'bus', label: 'S=100', type: 'step' },
  { id: 'bus-ir', source: 'bus', target: 'ir', label: 'IR←', type: 'step' },
  { id: 'bus-dr', source: 'bus', target: 'dr', label: 'DR←', type: 'step' },
  { id: 'stack-ar', source: 'stack', target: 'ar', label: 'S_SP', type: 'step' },
  { id: 'tr-bus', source: 'tr', target: 'bus', label: 'S=110', type: 'step' },
].map((edge) => ({ ...edge, sourceHandle: 'out', targetHandle: 'in' }))

const combinationalFamilies = new Set<ModuleData['family']>([
  'pin', 'clock', 'gate', 'mux2', 'mux4', 'demux2', 'demux4',
  'decoder2x4', 'decoder3x8', 'encoder4x2', 'encoder4x2-priority', 'subcircuit',
  'half_adder', 'full_adder', 'adder_subtractor4', 'latch_sr_nand', 'latch_sr_nor',
  'flipflop_sr', 'flipflop_d', 'flipflop_jk', 'flipflop_t', 'register4', 'register_load4',
  'counter_async4', 'counter_sync4',
])

function hex(value: number, width: number): string {
  return `${value.toString(16).toUpperCase().padStart(width, '0')}h`
}

function isInputPin(node: Node<ModuleData>): boolean {
  if (node.data.family !== 'pin') return false
  if (node.data.pinDirection) return node.data.pinDirection === 'in'
  const title = node.data.title.toUpperCase()
  return !title.includes('OUT') && !title.includes('SAL')
}

function formatNodeValue(id: string, state: EstadoSimulacion, fallback: string): string {
  switch (id) {
    case 'timing':
      return `T${state.sc}`
    case 'control':
      return `T${state.sc} · ${state.h ? 'RUN' : 'HLT'} · C=${state.ciclos_totales}`
    case 'memory':
      return `AR=${hex(state.ar, 3)} · ${state.mem_read ? 'R' : state.mem_write ? 'W' : 'IDLE'}`
    case 'ar':
      return hex(state.ar, 3)
    case 'pc':
      return hex(state.pc, 3)
    case 'dr':
      return hex(state.dr, 4)
    case 'alu':
      return `E=${state.e ? 1 : 0} · AC=${hex(state.ac, 4)}`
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
  onGraphChange?: (nodes: Node<ModuleData>[], edges: Edge[], definitions: CircuitDefinitionDto[]) => void
  onError?: (error: ErrorVisual | null) => void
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
  },
  ref,
) {
  const [nodes, setNodes, onNodesChange] = useNodesState(
    initialPreset === 'cpu' ? startingNodes : [],
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    initialPreset === 'cpu' ? startingEdges : [],
  )
  const [definitions, setDefinitions] = useState<CircuitDefinitionDto[]>(loadedGraph?.definiciones ?? [])
  const [canvasMode, setCanvasMode] = useState<'edit' | 'interact'>('edit')
  const [pinInputs, setPinInputs] = useState<Record<string, boolean>>({})
  const [evalResult, setEvalResult] = useState<ResultadoCircuito | null>(null)
  const sequentialStateRef = useRef<Record<string, boolean[]>>({})
  const evaluationQueueRef = useRef<Promise<void>>(Promise.resolve())
  const evaluationRequestRef = useRef(0)
  const seqRef = useRef(1)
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
        nodes: nodes.map((n) => ({ ...n, position: { ...n.position }, data: { ...n.data } })),
        edges: edges.map((e) => ({ ...e })),
        pinInputs: { ...pinInputs },
        definitions: [...definitions],
      },
    ]
  }, [nodes, edges, pinInputs, definitions])

  const handleUndo = useCallback(() => {
    const prev = historyRef.current.pop()
    if (!prev) return
    setNodes(prev.nodes)
    setEdges(prev.edges)
    setPinInputs(prev.pinInputs)
    setDefinitions(prev.definitions)
  }, [setNodes, setEdges, setDefinitions])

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

  // Evalúa combinacionales al cambiar entradas y secuenciales al detectar flancos del reloj.
  const graphSignature = useMemo(() => {
    const combinational = nodes.filter((n) => combinationalFamilies.has(n.data.family))
    if (combinational.length === 0) return ''
    const nSig = combinational.map((n) => `${n.id}:${n.data.family}:${n.data.title}:${n.data.gateKind ?? ''}`).join('|')
    const eSig = edges.map((e) => `${e.id}:${e.source}.${e.sourceHandle ?? ''}->${e.target}.${e.targetHandle ?? ''}`).join('|')
    const dSig = definitions.map((definition) => `${definition.id}:${definition.nombre}`).join('|')
    const iSig = Object.entries(pinInputs)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v ? 1 : 0}`)
      .join(',')
    return `${nSig}##${eSig}##${iSig}##${dSig}`
  }, [nodes, edges, pinInputs, definitions])

  useEffect(() => {
    if (!graphSignature) {
      setEvalResult(null)
      sequentialStateRef.current = {}
      return
    }
    if (!isTauriRuntime()) return
    const dto = toCircuitGraphDto(nodes, edges, definitions)
    // Cada cambio de entrada es un paso del circuito. Encolarlos conserva los
    // flancos del reloj aunque la invocación Rust anterior siga ejecutándose.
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
    setNodes((current) =>
      current.map((node) => {
        if (combinationalFamilies.has(node.data.family)) {
          const val = evalResult?.nodos[node.id]
          const outputValues = evalResult?.salidas[node.id]
          const shownValue = outputValues && Object.keys(outputValues).length > 1
            ? Object.entries(outputValues)
              .sort(([portA], [portB]) => portA.localeCompare(portB, undefined, { numeric: true }))
              .map(([port, value]) => `${port}:${value ? 1 : 0}`).join(' ')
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
        }
        return {
          ...node,
          data: {
            ...node.data,
            value: state ? formatNodeValue(node.id, state, node.data.value) : node.data.value,
            activeBit: node.id === 'timing' && state ? state.sc % 8 : node.data.activeBit,
            active: state ? isNodeActive(node.id, state) : false,
            error: node.id === errorModule,
          },
        }
      }),
    )

    setEdges((current) =>
      current.map((edge) => {
        const combActive = evalResult?.cables[edge.id]
        if (combActive !== undefined) {
          return { ...edge, animated: combActive }
        }
        if (!state) return { ...edge, animated: false }
        return {
          ...edge,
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
  }, [state, evalResult, pinInputs, errorModule, setNodes, setEdges])

  useEffect(() => {
    onGraphChange?.(nodes, edges, definitions)
  }, [nodes, edges, definitions, onGraphChange])

  useEffect(() => {
    if (!loadedGraph) return
    const families = new Set<ModuleData['family']>([
      'register', 'memory', 'logic', 'bus', 'control', 'stack', 'gate', 'pin', 'timing',
      'mux2', 'mux4', 'demux2', 'demux4', 'decoder2x4', 'decoder3x8', 'encoder4x2', 'encoder4x2-priority',
      'clock', 'half_adder', 'full_adder', 'adder_subtractor4', 'latch_sr_nand', 'latch_sr_nor',
      'flipflop_sr', 'flipflop_d', 'flipflop_jk', 'flipflop_t', 'register4', 'register_load4',
      'counter_async4', 'counter_sync4',
      'subcircuit',
    ])
    const definitionsById = new Map((loadedGraph.definiciones ?? []).map((definition) => [definition.id, definition]))
    const gateKindsById = new Map(
      loadedGraph.nodos
        .filter((node) => node.tipo === 'gate' || node.tipo.startsWith('gate_'))
        .map((node) => [
          node.id,
          node.tipo.startsWith('gate_')
            ? node.tipo.slice('gate_'.length).toUpperCase() as ModuleData['gateKind']
            : inferGateKind(node.etiqueta),
        ]),
    )
    const legacyGateInputCounts = new Map<string, number>()
    setNodes(
      loadedGraph.nodos.map((node) => {
        const typedGate = node.tipo.startsWith('gate_')
        const typedPin = node.tipo === 'pin_in' || node.tipo === 'pin_out'
        const normalizedType = typedGate ? 'gate' : typedPin ? 'pin' : node.tipo
        const fam = families.has(normalizedType as ModuleData['family'])
          ? (normalizedType as ModuleData['family'])
          : 'register'
        const typedGateKind = typedGate
          ? node.tipo.slice('gate_'.length).toUpperCase() as ModuleData['gateKind']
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
            customPorts: node.definicion_id && definitionsById.has(node.definicion_id)
              ? {
                  inputs: definitionsById.get(node.definicion_id)!.entradas.map((port, index) => ({ id: `in${index}`, label: port.nombre })),
                  outputs: definitionsById.get(node.definicion_id)!.salidas.map((port, index) => ({ id: `out${index}`, label: port.nombre })),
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

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory()
      setEdges((current) => addEdge({ ...connection, type: 'step' }, current))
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
    pushHistory()
    setNodes(startingNodes)
    setEdges(startingEdges)
    setPinInputs({})
    sequentialStateRef.current = {}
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
    if (selected.length < 2) {
      onError?.(normalizeCoreError(new Error('Selecciona al menos dos componentes para crear una caja negra.')))
      return
    }
    const inputPins = selected.filter((node) => isInputPin(node))
    const outputPins = selected.filter((node) => node.data.family === 'pin' && !isInputPin(node))
    if (inputPins.length === 0 || outputPins.length === 0) {
      onError?.(normalizeCoreError(new Error('La selección necesita al menos un Pin IN y un Pin OUT.')))
      return
    }
    const nombre = window.prompt('Nombre del circuito reusable:')?.trim()
    if (!nombre) return
    const ids = new Set(selected.map((node) => node.id))
    const selectedEdges = edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target))
    const definition: CircuitDefinitionDto = {
      id: `subcircuit-${Date.now()}`,
      nombre,
      entradas: inputPins.map((node) => ({ nombre: node.data.title, nodo_pin: node.id })),
      salidas: outputPins.map((node) => ({ nombre: node.data.title, nodo_pin: node.id })),
      circuito: toCircuitGraphDto(selected, selectedEdges, definitions),
    }
    pushHistory()
    setDefinitions((current) => [...current, definition])
    onError?.(null)
  }

  useImperativeHandle(ref, () => ({
    addFromPalette: handleAddFromPalette,
    clearCanvas: handleClearCanvas,
  }))

  function togglePin(nodeId: string) {
    const node = nodes.find((candidate) => candidate.id === nodeId)
    if (node?.data.family === 'clock') {
      const clockIds = nodes.filter((candidate) => candidate.data.family === 'clock').map((candidate) => candidate.id)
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
      current.map((n) =>
        n.id === selectedNode.id ? { ...n, data: { ...n.data, title: nextTitle } } : n,
      ),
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

  function switchCanvasMode(mode: 'edit' | 'interact') {
    setCanvasMode(mode)
    if (mode === 'interact') {
      setNodes((current) => current.map((n) => (n.selected ? { ...n, selected: false } : n)))
      setEdges((current) => current.map((e) => (e.selected ? { ...e, selected: false } : e)))
    }
  }

  return (
    <section className={`canvas-shell ${isEditMode ? 'mode-edit' : 'mode-interact'}`} aria-label="Canvas del datapath">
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

          {isEditMode && (selectedNode || selectedEdge) && (
            <div className="canvas-edit-bar" role="toolbar" aria-label="Editar selección">
              {selectedNode ? (
                <>
                  <label>
                    Nombre
                    <input
                      value={selectedNode.data.title}
                      onChange={(event) => renameSelectedNode(event.target.value)}
                    />
                  </label>
                </>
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

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={isEditMode ? onConnect : undefined}
            isValidConnection={(connection) => {
              if (!connection.targetHandle) return true
              return !edges.some(
                (edge) => edge.target === connection.target && edge.targetHandle === connection.targetHandle,
              )
            }}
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
              if (!isEditMode && (isInputPin(node) || node.data.family === 'clock')) togglePin(node.id)
            }}
            fitView
            fitViewOptions={{ padding: 0.14 }}
            minZoom={0.35}
            maxZoom={1.6}
            nodesDraggable={isEditMode}
            nodesConnectable={isEditMode}
            elementsSelectable={isEditMode}
            multiSelectionKeyCode="Shift"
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
          <p className="canvas-hint">{isEditMode ? 'Modo Edición' : 'Modo Interacción'}</p>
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
