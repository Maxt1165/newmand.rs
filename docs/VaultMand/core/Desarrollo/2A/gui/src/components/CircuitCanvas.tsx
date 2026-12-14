import { useCallback, useEffect } from 'react'
import {
  addEdge, Background, BackgroundVariant, Controls, MiniMap, ReactFlow,
  useEdgesState, useNodesState, type Connection, type Edge, type Node,
} from '@xyflow/react'
import ModuleNode, { type ModuleData } from './ModuleNode'
import type { CircuitGraphDto } from '../circuitRon'

const nodeTypes = { module: ModuleNode }
const startingNodes: Node<ModuleData>[] = [
  { id: 'pc', type: 'module', position: { x: 55, y: 70 }, data: { title: 'PC · Contador', value: '0100', family: 'register' } },
  { id: 'control', type: 'module', position: { x: 55, y: 270 }, data: { title: 'Unidad de control', value: 'T0 · FETCH', family: 'control' } },
  { id: 'ac', type: 'module', position: { x: 55, y: 470 }, data: { title: 'AC · Acumulador', value: '0000', family: 'register' } },
  { id: 'memory', type: 'module', position: { x: 365, y: 75 }, data: { title: 'Memoria principal', value: '4096 × 16', family: 'memory' } },
  { id: 'bus', type: 'module', position: { x: 365, y: 290 }, data: { title: 'Bus común', value: '16 bits', family: 'bus' } },
  { id: 'alu', type: 'module', position: { x: 365, y: 490 }, data: { title: 'ALU', value: 'AND · ADD · SHIFT', family: 'logic' } },
  { id: 'ir', type: 'module', position: { x: 675, y: 75 }, data: { title: 'IR · Instrucción', value: '0000', family: 'register' } },
  { id: 'dr', type: 'module', position: { x: 675, y: 290 }, data: { title: 'DR · Datos', value: '0000', family: 'register' } },
  { id: 'stack', type: 'module', position: { x: 675, y: 490 }, data: { title: 'Pila · SP', value: '000', family: 'stack' } },
]
const startingEdges: Edge[] = [
  { id: 'pc-memory', source: 'pc', target: 'memory', label: 'AR', type: 'smoothstep' },
  { id: 'control-bus', source: 'control', target: 'bus', label: 'control', type: 'smoothstep' },
  { id: 'memory-ir', source: 'memory', target: 'ir', label: 'M[AR]', type: 'smoothstep' },
  { id: 'memory-bus', source: 'memory', target: 'bus', label: 'lectura', type: 'smoothstep' },
  { id: 'bus-dr', source: 'bus', target: 'dr', label: 'datos', type: 'smoothstep' },
  { id: 'bus-alu', source: 'bus', target: 'alu', label: 'operandos', type: 'smoothstep' },
  { id: 'alu-ac', source: 'alu', target: 'ac', label: 'resultado', type: 'smoothstep' },
  { id: 'stack-bus', source: 'stack', target: 'bus', label: 'S_SP → AR', type: 'smoothstep' },
]

type Props = {
  activeModule?: string
  errorModule?: string
  loadedGraph?: CircuitGraphDto | null
  onGraphChange?: (nodes: Node<ModuleData>[], edges: Edge[]) => void
}

export function CircuitCanvas({ activeModule, errorModule, loadedGraph, onGraphChange }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(startingNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(startingEdges)

  useEffect(() => {
    setNodes((current) => current.map((node) => ({
      ...node,
      data: { ...node.data, active: node.id === activeModule, error: node.id === errorModule },
    })))
  }, [activeModule, errorModule, setNodes])

  useEffect(() => { onGraphChange?.(nodes, edges) }, [nodes, edges, onGraphChange])

  useEffect(() => {
    if (!loadedGraph) return
    const families = new Set<ModuleData['family']>(['register', 'memory', 'logic', 'bus', 'control', 'stack'])
    setNodes(loadedGraph.nodos.map((node) => ({
      id: node.id,
      type: 'module',
      position: { x: node.x, y: node.y },
      data: { title: node.etiqueta, value: '—', family: families.has(node.tipo as ModuleData['family']) ? node.tipo as ModuleData['family'] : 'register' },
    })))
    setEdges(loadedGraph.conexiones.map((edge) => ({ id: edge.id, source: edge.origen, target: edge.destino, type: 'smoothstep' })))
  }, [loadedGraph, setNodes, setEdges])

  const onConnect = useCallback((connection: Connection) => {
    setEdges((current) => addEdge({ ...connection, type: 'smoothstep' }, current))
  }, [setEdges])

  return (
    <section className="canvas-shell" aria-label="Canvas del datapath">
      <ReactFlow
        nodes={nodes} edges={edges} nodeTypes={nodeTypes}
        onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect}
        fitView fitViewOptions={{ padding: 0.18 }} minZoom={0.35} maxZoom={1.6}
        nodesDraggable nodesConnectable elementsSelectable proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#2b3541" />
        <MiniMap nodeColor={(node) => node.id === activeModule ? '#7ddbb8' : '#536170'} maskColor="rgba(8,12,18,.76)" />
        <Controls showInteractive={false} />
      </ReactFlow>
      <p className="canvas-hint">Arrastra módulos y conecta sus puertos. Los valores son solo de muestra hasta conectar 1B.</p>
    </section>
  )
}
