import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Edge, Node } from '@xyflow/react'
import { CircuitCanvas } from './components/CircuitCanvas'
import type { ModuleData } from './components/ModuleNode'
import { downloadCircuitRon, readCircuitRon, type CircuitGraphDto } from './circuitRon'
import { getBridgeStatus, type BridgeStatus } from './bridgeStatus'
import './components/circuit-canvas.css'
import '@xyflow/react/dist/style.css'
import './style.css'

function App() {
  const [bridge, setBridge] = useState<BridgeStatus>({ bridgeReady: false, coreConnected: false, message: 'Comprobando el puente…' })
  const [graph, setGraph] = useState<{ nodes: Node<ModuleData>[]; edges: Edge[] }>({ nodes: [], edges: [] })
  const [loadedGraph, setLoadedGraph] = useState<CircuitGraphDto | null>(null)
  const [fileMessage, setFileMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  useEffect(() => {
    void getBridgeStatus().then(setBridge).catch((error: unknown) => setBridge({
      bridgeReady: false,
      coreConnected: false,
      message: error instanceof Error ? error.message : 'Tauri no respondió',
    }))
  }, [])
  const onGraphChange = useCallback((nodes: Node<ModuleData>[], edges: Edge[]) => setGraph({ nodes, edges }), [])

  async function openRon(file?: File) {
    if (!file) return
    try {
      setLoadedGraph(await readCircuitRon(await file.text()))
      setFileMessage(`Circuito abierto: ${file.name}`)
    } catch (error) {
      setFileMessage(error instanceof Error ? error.message : 'No se pudo abrir el RON')
    }
  }

  return (
    <main className="app">
      <header className="app-header">
        <div><strong>NewMand</strong><span> · Canvas de arquitectura</span></div>
        <div className="header-actions"><span className="demo-label">{bridge.message}</span><button type="button" onClick={() => fileInput.current?.click()}>Abrir RON</button><button type="button" onClick={() => void downloadCircuitRon(graph.nodes, graph.edges)} disabled={graph.nodes.length === 0}>Guardar topología RON</button><input ref={fileInput} type="file" accept=".ron" hidden onChange={(event) => void openRon(event.target.files?.[0])} /></div>
      </header>
      {fileMessage && <p className="file-message">{fileMessage}</p>}
      <CircuitCanvas onGraphChange={onGraphChange} loadedGraph={loadedGraph} />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
)
