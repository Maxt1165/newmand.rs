import type { Edge, Node } from '@xyflow/react'
import type { ModuleData } from './components/ModuleNode'
import { isTauriRuntime, loadCircuit, saveCircuit, type CircuitGraphDto, type LoadedCircuitResponse } from './ipc'

type SavedNode = Pick<Node<ModuleData>, 'id' | 'data' | 'position'>
type SavedEdge = Pick<Edge, 'id' | 'source' | 'target'>

function quote(value: string): string {
  return `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`
}

function fallbackRon(graph: CircuitGraphDto): string {
  const nodeRows = graph.nodos.map((node) =>
    `      (id: ${quote(node.id)}, tipo: ${quote(node.tipo)}, etiqueta: ${quote(node.etiqueta)}, x: ${node.x}, y: ${node.y})`,
  )
  const edgeRows = graph.conexiones.map((edge) =>
    `      (id: ${quote(edge.id)}, origen: ${quote(edge.origen)}, destino: ${quote(edge.destino)})`,
  )
  return `(
  circuito: Some((
    nodos: [\n${nodeRows.join(',\n')}\n    ],
    conexiones: [\n${edgeRows.join(',\n')}\n    ]
  )),
  estado_inicial: (pc_inicial: 0x000, sp_inicial: 0x000, stack_limit: 0x0F00, interrupt_mode: Classic, memoria: [])
)\n`
}

export function toCircuitGraphDto(nodes: SavedNode[], edges: SavedEdge[]): CircuitGraphDto {
  return {
    nodos: nodes.map((node) => ({
      id: node.id,
      tipo: node.data.family,
      etiqueta: node.data.title,
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
    })),
    conexiones: edges.map((edge) => ({ id: edge.id, origen: edge.source, destino: edge.target })),
  }
}

export async function serializeCircuitRon(nodes: SavedNode[], edges: SavedEdge[]): Promise<string> {
  const graph = toCircuitGraphDto(nodes, edges)
  return isTauriRuntime() ? saveCircuit(graph) : fallbackRon(graph)
}

export async function downloadCircuitRon(nodes: SavedNode[], edges: SavedEdge[]): Promise<void> {
  const contents = await serializeCircuitRon(nodes, edges)
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'newmand-circuito.ron'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export async function readCircuitRon(contents: string): Promise<LoadedCircuitResponse> {
  return loadCircuit(contents)
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:32:00 -05:00
