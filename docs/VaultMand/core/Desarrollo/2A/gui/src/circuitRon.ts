import { invoke } from '@tauri-apps/api/core'
import type { Edge, Node } from '@xyflow/react'
import type { ModuleData } from './components/ModuleNode'

export type CircuitGraphDto = {
  nodos: Array<{ id: string; tipo: string; etiqueta: string; x: number; y: number }>
  conexiones: Array<{ id: string; origen: string; destino: string }>
}

type SavedNode = Pick<Node<ModuleData>, 'id' | 'data' | 'position'>
type SavedEdge = Pick<Edge, 'id' | 'source' | 'target'>
const inTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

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
  estado_inicial: (pc_inicial: 0x100, sp_inicial: 0x000, stack_limit: 0xF00, memoria: [])
)\n`
}

function toDto(nodes: SavedNode[], edges: SavedEdge[]): CircuitGraphDto {
  return {
    nodos: nodes.map((node) => ({
      id: node.id, tipo: node.data.family, etiqueta: node.data.title,
      x: Math.round(node.position.x), y: Math.round(node.position.y),
    })),
    conexiones: edges.map((edge) => ({ id: edge.id, origen: edge.source, destino: edge.target })),
  }
}

export async function downloadCircuitRon(nodes: SavedNode[], edges: SavedEdge[]): Promise<void> {
  const graph = toDto(nodes, edges)
  const contents = inTauri
    ? await invoke<string>('serialize_circuit_ron', { graph })
    : fallbackRon(graph)
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'newmand-circuito.ron'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export async function readCircuitRon(contents: string): Promise<CircuitGraphDto> {
  if (!inTauri) throw new Error('La lectura validada de RON se realiza desde Tauri.')
  return invoke<CircuitGraphDto>('parse_circuit_ron', { contents })
}
