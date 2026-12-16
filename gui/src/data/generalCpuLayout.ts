import { MarkerType, type Edge, type Node } from '@xyflow/react'
import type { EditableEdgeData } from '../components/EditableEdge'
import type { ModuleData } from '../components/ModuleNode'

function makeFixedEdge(
  id: string,
  source: string,
  target: string,
  options: {
    sourceAnchor?: EditableEdgeData['sourceAnchor']
    targetAnchor?: EditableEdgeData['targetAnchor']
    waypoints?: EditableEdgeData['waypoints']
    arrowMode?: 'none' | 'end' | 'both'
    strokeWidth?: number
  } = {},
): Edge<EditableEdgeData> {
  const arrowMode = options.arrowMode ?? 'none'
  return {
    id,
    source,
    target,
    type: 'editable',
    style: { strokeWidth: options.strokeWidth ?? 1.8 },
    ...(arrowMode === 'end' || arrowMode === 'both'
      ? { markerEnd: { type: MarkerType.ArrowClosed } }
      : {}),
    ...(arrowMode === 'both' ? { markerStart: { type: MarkerType.ArrowClosed } } : {}),
    data: {
      editable: false,
      routeMode: 'step',
      waypoints: options.waypoints ?? [],
      ...(options.sourceAnchor ? { sourceAnchor: options.sourceAnchor } : {}),
      ...(options.targetAnchor ? { targetAnchor: options.targetAnchor } : {}),
    },
  }
}

// Disposición fijada de Computadora -> General a partir de General.json y PC.circ (Logisim-evolution)
export const generalStartingNodes: Node<ModuleData>[] = [
  {
    id: 'timing',
    type: 'module',
    position: { x: -55, y: 5 },
    style: { width: 158, height: 202 },
    data: { title: 'SC', value: 'T0', family: 'timing', activeBit: 0, fixedSize: true },
  },
  {
    id: 'control',
    type: 'module',
    position: { x: -50, y: 275 },
    style: { width: 85, height: 172 },
    data: { title: 'UNDCTRL', value: 'C=0', family: 'control', fixedSize: true },
  },
  {
    id: 'memory',
    type: 'module',
    position: { x: 290, y: 5 },
    style: { width: 185, height: 117 },
    data: { title: 'RAM · 4096 × 16', value: 'AR=000h', family: 'memory', subtitle: 'M_R · M_W', fixedSize: true },
  },
  {
    id: 'ar',
    type: 'module',
    position: { x: 335, y: 225 },
    style: { width: 96, height: 44 },
    data: { title: 'AR', value: '000h', family: 'register', compactCpu: true, fixedSize: true },
  },
  {
    id: 'pc',
    type: 'module',
    position: { x: 335, y: 335 },
    style: { width: 96, height: 44 },
    data: { title: 'PC', value: '000h', family: 'register', compactCpu: true, fixedSize: true },
  },
  {
    id: 'dr',
    type: 'module',
    position: { x: 335, y: 445 },
    style: { width: 96, height: 44 },
    data: { title: 'DR', value: '0000h', family: 'register', compactCpu: true, fixedSize: true },
  },
  {
    id: 'alu',
    type: 'module',
    position: { x: 125, y: 540 },
    style: { width: 115, height: 77 },
    data: { title: 'ALU', value: '', family: 'logic', compactCpu: true, fixedSize: true },
  },
  {
    id: 'ac',
    type: 'module',
    position: { x: 335, y: 555 },
    style: { width: 96, height: 44 },
    data: { title: 'AC', value: '0000h', family: 'register', compactCpu: true, fixedSize: true },
  },
  {
    id: 'ir',
    type: 'module',
    position: { x: 335, y: 665 },
    style: { width: 96, height: 44 },
    data: { title: 'IR', value: '0000h', family: 'register', compactCpu: true, fixedSize: true },
  },
  {
    id: 'tr',
    type: 'module',
    position: { x: 530, y: 615 },
    style: { width: 96, height: 44 },
    data: { title: 'TR', value: '0000h', family: 'register', compactCpu: true, fixedSize: true },
  },
  {
    id: 'stack',
    type: 'module',
    position: { x: 535, y: 225 },
    style: { width: 96, height: 44 },
    data: { title: 'SP', value: 'SP=000h', family: 'stack', compactCpu: true, fixedSize: true },
  },
  {
    id: 'bus',
    type: 'module',
    position: { x: 665, y: 40 },
    style: { width: 96, height: 44 },
    data: { title: 'BUS', value: 'S=000 · 0000h', family: 'bus', compactCpu: true, fixedSize: true },
  },
]

export const generalStartingEdges: Edge<EditableEdgeData>[] = [
  // Temporización SC -> UNDCTRL
  makeFixedEdge('timing-control', 'timing', 'control', {
    sourceAnchor: { kind: 'node', nodeId: 'timing', side: 'left', ratio: 0.396 },
    targetAnchor: { kind: 'node', nodeId: 'control', side: 'left', ratio: 0.4878 },
    waypoints: [
      { x: -95, y: 85 },
      { x: -95, y: 350 },
    ],
    arrowMode: 'none',
  }),

  // Múltiples salidas de control desde UNDCTRL hacia BUS, RAM, registros y ALU (sin etiquetas en flechas)
  makeFixedEdge('control-bus', 'control', 'bus', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.08 },
    targetAnchor: { kind: 'node', nodeId: 'bus', side: 'top', ratio: 0.5208 },
    waypoints: [
      { x: 150, y: 290 },
      { x: 150, y: -20 },
      { x: 715, y: -20 },
    ],
  }),
  makeFixedEdge('ctrl-ram', 'control', 'memory', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.18 },
    targetAnchor: { kind: 'node', nodeId: 'memory', side: 'left', ratio: 0.51 },
    waypoints: [
      { x: 185, y: 305 },
      { x: 185, y: 65 },
    ],
  }),
  makeFixedEdge('ctrl-ar', 'control', 'ar', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.27 },
    targetAnchor: { kind: 'node', nodeId: 'ar', side: 'bottom', ratio: 0.47 },
    waypoints: [
      { x: 210, y: 320 },
      { x: 210, y: 290 },
      { x: 380, y: 290 },
    ],
  }),
  makeFixedEdge('ctrl-sp', 'control', 'stack', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.36 },
    targetAnchor: { kind: 'node', nodeId: 'stack', side: 'bottom', ratio: 0.47 },
    waypoints: [
      { x: 225, y: 335 },
      { x: 225, y: 305 },
      { x: 580, y: 305 },
    ],
  }),
  makeFixedEdge('ctrl-pc', 'control', 'pc', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.46 },
    targetAnchor: { kind: 'node', nodeId: 'pc', side: 'bottom', ratio: 0.47 },
    waypoints: [
      { x: 210, y: 355 },
      { x: 210, y: 400 },
      { x: 380, y: 400 },
    ],
  }),
  makeFixedEdge('ctrl-dr', 'control', 'dr', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.56 },
    targetAnchor: { kind: 'node', nodeId: 'dr', side: 'bottom', ratio: 0.47 },
    waypoints: [
      { x: 190, y: 370 },
      { x: 190, y: 500 },
      { x: 380, y: 500 },
    ],
  }),
  makeFixedEdge('ctrl-ac', 'control', 'ac', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.66 },
    targetAnchor: { kind: 'node', nodeId: 'ac', side: 'bottom', ratio: 0.47 },
    waypoints: [
      { x: 85, y: 390 },
      { x: 85, y: 620 },
      { x: 380, y: 620 },
    ],
  }),
  makeFixedEdge('ctrl-alu', 'control', 'alu', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.76 },
    targetAnchor: { kind: 'node', nodeId: 'alu', side: 'bottom', ratio: 0.48 },
    waypoints: [
      { x: 70, y: 405 },
      { x: 70, y: 655 },
      { x: 180, y: 655 },
    ],
  }),
  makeFixedEdge('ctrl-ir', 'control', 'ir', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.86 },
    targetAnchor: { kind: 'node', nodeId: 'ir', side: 'bottom', ratio: 0.47 },
    waypoints: [
      { x: 55, y: 425 },
      { x: 55, y: 730 },
      { x: 380, y: 730 },
    ],
  }),
  makeFixedEdge('ctrl-tr', 'control', 'tr', {
    sourceAnchor: { kind: 'node', nodeId: 'control', side: 'right', ratio: 0.94 },
    targetAnchor: { kind: 'node', nodeId: 'tr', side: 'bottom', ratio: 0.52 },
    waypoints: [
      { x: 45, y: 435 },
      { x: 45, y: 745 },
      { x: 580, y: 745 },
    ],
  }),

  // Rutas de datos fijadas desde General.json (sin etiquetas)
  makeFixedEdge('ar-memory', 'ar', 'memory'),
  makeFixedEdge('memory-bus', 'memory', 'bus', {
    targetAnchor: { kind: 'node', nodeId: 'bus', side: 'left', ratio: 0.5682 },
  }),
  makeFixedEdge('pc-bus', 'pc', 'bus', {
    targetAnchor: { kind: 'node', nodeId: 'bus', side: 'bottom', ratio: 0.5208 },
  }),
  makeFixedEdge('dr-alu', 'dr', 'alu', {
    sourceAnchor: { kind: 'point', x: 465, y: 465, junction: true },
    targetAnchor: { kind: 'node', nodeId: 'alu', side: 'left', ratio: 0.5195 },
    waypoints: [
      { x: 465, y: 515 },
      { x: 105, y: 515 },
      { x: 105, y: 580 },
    ],
  }),
  makeFixedEdge('alu-ac', 'alu', 'ac', {
    sourceAnchor: { kind: 'node', nodeId: 'alu', side: 'left', ratio: 0.7143 },
    targetAnchor: { kind: 'point', x: 460, y: 575, junction: true },
    waypoints: [
      { x: 105, y: 590 },
      { x: 105, y: 640 },
      { x: 460, y: 640 },
    ],
  }),
  makeFixedEdge('ac-bus', 'ac', 'bus', {
    sourceAnchor: { kind: 'node', nodeId: 'ac', side: 'right', ratio: 0.4545 },
  }),
  makeFixedEdge('bus-ir', 'bus', 'ir', {
    targetAnchor: { kind: 'node', nodeId: 'ir', side: 'right', ratio: 0.5682 },
    waypoints: [{ x: 695, y: 690 }],
  }),
  makeFixedEdge('bus-dr', 'bus', 'dr', {
    targetAnchor: { kind: 'node', nodeId: 'dr', side: 'right', ratio: 0.4545 },
  }),
  makeFixedEdge('stack-ar', 'stack', 'ar'),
  makeFixedEdge('wire-1', 'alu', 'ac', {
    sourceAnchor: { kind: 'node', nodeId: 'alu', side: 'right', ratio: 0.4545 },
    targetAnchor: { kind: 'node', nodeId: 'ac', side: 'left', ratio: 0.4545 },
  }),
]

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:36:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:37:00 -05:00
