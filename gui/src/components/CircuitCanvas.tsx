import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  addEdge, Background, BackgroundVariant, Controls, MiniMap, ReactFlow,
  useEdgesState, useNodesState, type Connection, type Edge, type Node,
} from '@xyflow/react'
import ModuleNode, { type ModuleData } from './ModuleNode'
import { ComponentPalette, type PaletteItem } from './ComponentPalette'
import { toCircuitGraphDto } from '../circuitRon'
import { evaluarCircuito, isTauriRuntime, type CircuitGraphDto } from '../ipc'
import { normalizeCoreError, type ErrorVisual, type EstadoSimulacion } from '../types/EstadoSimulacion'

const nodeTypes = { module: ModuleNode }

// Disposición inspirada en PC.circ (Logisim-evolution) + extensión Stack/SP y TR
const startingNodes: Node<ModuleData>[] = [
  { id: 'timing', type: 'module', position: { x: 20, y: 25 }, data: { title: 'Secuencia · SC', value: 'T0', family: 'timing', subtitle: 'T0..T7', activeBit: 0 } },
  { id: 'control', type: 'module', position: { x: 20, y: 210 }, data: { title: 'UNDCTRL · Control', value: 'T0 · H=1', family: 'control', subtitle: 'D0..D7 · R' } },

  { id: 'memory', type: 'module', position: { x: 270, y: 20 }, data: { title: 'RAM · 4096 × 16', value: 'AR=0x000', family: 'memory', subtitle: 'M_R · M_W' } },
  { id: 'ar', type: 'module', position: { x: 270, y: 125 }, data: { title: 'AR_12 · Dirección', value: '0x000', family: 'register', subtitle: '12 bits · MUX' } },
  { id: 'pc', type: 'module', position: { x: 270, y: 230 }, data: { title: 'PC_12 · Programa', value: '0x000', family: 'register', subtitle: '12 bits' } },
  { id: 'dr', type: 'module', position: { x: 270, y: 335 }, data: { title: 'DR_16 · Datos', value: '0x0000', family: 'register', subtitle: '16 bits' } },
  { id: 'alu', type: 'module', position: { x: 270, y: 440 }, data: { title: 'ALU_16', value: 'E=0 · AC=0x0000', family: 'logic', subtitle: 'AND · ADD · SHF' } },
  { id: 'ac', type: 'module', position: { x: 270, y: 545 }, data: { title: 'AC_16 · Acumulador', value: '0x0000', family: 'register', subtitle: '16 bits' } },
  { id: 'ir', type: 'module', position: { x: 525, y: 440 }, data: { title: 'IR_16 · Instrucción', value: '0x0000', family: 'register', subtitle: 'I · Opcode' } },
  { id: 'tr', type: 'module', position: { x: 525, y: 545 }, data: { title: 'TR_16 · Temporal', value: '0x0000', family: 'register', subtitle: '16 bits' } },
  { id: 'stack', type: 'module', position: { x: 525, y: 310 }, data: { title: 'SP_12 · Pila + MUX', value: 'SP=0x000', family: 'stack', subtitle: 'S_SP → AR' } },

  { id: 'bus', type: 'module', position: { x: 525, y: 75 }, data: { title: 'CTRL_BUS · 16b', value: 'S=000 · 0x0000', family: 'bus', subtitle: '1:AR 2:PC 3:DR 4:AC 5:IR 6:TR 7:M' } },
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
]

function hex(value: number, width: number): string {
  return `0x${value.toString(16).toUpperCase().padStart(width, '0')}`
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
  onGraphChange?: (nodes: Node<ModuleData>[], edges: Edge[]) => void
  onError?: (error: ErrorVisual | null) => void
}

export function CircuitCanvas({
  initialPreset = 'empty',
  state,
  theme = 'dark',
  errorModule,
  loadedGraph,
  onGraphChange,
  onError,
}: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(
    initialPreset === 'cpu' ? startingNodes : [],
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    initialPreset === 'cpu' ? startingEdges : [],
  )
  const [canvasMode, setCanvasMode] = useState<'edit' | 'interact'>('edit')
  const [pinInputs, setPinInputs] = useState<Record<string, boolean>>({})
  const [evalResult, setEvalResult] = useState<{
    nodos: Record<string, boolean>
    cables: Record<string, boolean>
  } | null>(null)
  const seqRef = useRef(1)

  const selectedNode = useMemo(() => nodes.find((n) => n.selected) ?? null, [nodes])
  const selectedEdge = useMemo(() => edges.find((e) => e.selected) ?? null, [edges])

  // Evaluar lógica combinacional en vivo (sin reloj) cuando hay pines o puertas en el lienzo
  const graphSignature = useMemo(() => {
    const combinational = nodes.filter((n) => n.data.family === 'pin' || n.data.family === 'gate')
    if (combinational.length === 0) return ''
    const nSig = combinational.map((n) => `${n.id}:${n.data.family}:${n.data.title}`).join('|')
    const eSig = edges.map((e) => `${e.id}:${e.source}->${e.target}`).join('|')
    const iSig = Object.entries(pinInputs)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v ? 1 : 0}`)
      .join(',')
    return `${nSig}##${eSig}##${iSig}`
  }, [nodes, edges, pinInputs])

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

  useEffect(() => {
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
      setEdges((current) => addEdge({ ...connection, type: 'step' }, current))
    },
    [setEdges],
  )

  function handleAddFromPalette(item: PaletteItem) {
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
    setNodes(startingNodes)
    setEdges(startingEdges)
    setPinInputs({})
    onError?.(null)
  }

  function handleClearCanvas() {
    setNodes([])
    setEdges([])
    setPinInputs({})
    setEvalResult(null)
    onError?.(null)
  }

  function togglePin(nodeId: string) {
    setPinInputs((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }))
  }

  function renameSelectedNode(nextTitle: string) {
    if (!selectedNode) return
    setNodes((current) =>
      current.map((n) =>
        n.id === selectedNode.id ? { ...n, data: { ...n.data, title: nextTitle } } : n,
      ),
    )
  }

  function deleteSelection() {
    if (selectedNode) {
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
        <ComponentPalette
          mode={initialPreset}
          onAdd={handleAddFromPalette}
          onLoadCpu={handleLoadCpu}
          onClearCanvas={handleClearCanvas}
        />
        <div className="canvas-flow-area">
          <div className="canvas-mode-bar" role="group" aria-label="Modo del lienzo">
            <button
              type="button"
              aria-pressed={isEditMode}
              className={isEditMode ? 'active' : ''}
              onClick={() => switchCanvasMode('edit')}
            >
              Modo Edición
            </button>
            <button
              type="button"
              aria-pressed={!isEditMode}
              className={!isEditMode ? 'active' : ''}
              onClick={() => switchCanvasMode('interact')}
            >
              Modo Interacción
            </button>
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
                  {isInputPin(selectedNode) && (
                    <button type="button" onClick={() => togglePin(selectedNode.id)}>
                      Entrada: {pinInputs[selectedNode.id] ? '1' : '0'} (alternar)
                    </button>
                  )}
                </>
              ) : (
                <span>Cable seleccionado: {selectedEdge?.id}</span>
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
            onNodeClick={(_event, node) => {
              if (!isEditMode && isInputPin(node)) togglePin(node.id)
            }}
            onNodeDoubleClick={(_event, node) => {
              if (isEditMode && isInputPin(node)) togglePin(node.id)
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
              gap={16}
              size={1.2}
              color={isLight ? '#b6c2cf' : '#2b3541'}
            />
            <MiniMap
              nodeColor={(node) =>
                node.data.error ? '#d64545' : node.data.active ? '#16a34a' : isLight ? '#94a3b8' : '#536170'
              }
              maskColor={isLight ? 'rgba(241,245,249,.72)' : 'rgba(8,12,18,.76)'}
            />
            <Controls showInteractive={false} />
          </ReactFlow>
          <p className="canvas-hint">
            {nodes.length === 0
              ? 'Lienzo en blanco. Agrega puertas o pines desde la paleta izquierda para construir tu circuito.'
              : !isEditMode
                ? 'Modo Interacción: haz clic en cualquier Pin IN para alternar 0/1 sin mover el circuito.'
                : state
                  ? `Modo Edición · CPU: PC=${hex(state.pc, 3)} · T${state.sc} · Doble clic en Pin IN alterna 0/1`
                  : 'Modo Edición: arrastra, conecta o selecciona nodos/cables · Doble clic en Pin IN alterna 0/1.'}
          </p>
        </div>
      </div>
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:20:00 -05:00
