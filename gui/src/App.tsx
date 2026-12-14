import { useCallback, useEffect, useRef, useState } from 'react'
import type { Edge, Node } from '@xyflow/react'
import { CircuitCanvas } from './components/CircuitCanvas'
import type { ModuleData } from './components/ModuleNode'
import { AssemblyEditor } from './components/AssemblyEditor'
import { MemoryStackPanel } from './components/MemoryStackPanel'
import { RegisterInspector } from './components/RegisterInspector'
import { SimulationControls } from './components/SimulationControls'
import { SimulationError } from './components/SimulationError'
import { SimulationFileActions } from './components/SimulationFileActions'
import { getBridgeStatus, type BridgeStatus } from './bridgeStatus'
import { readCircuitRon, serializeCircuitRon } from './circuitRon'
import {
  getState,
  isTauriRuntime,
  loadExampleRon,
  loadProgram,
  resetSimulation,
  stepClock,
  stepInstruction,
  type CircuitGraphDto,
} from './ipc'
import {
  emptySnapshot,
  normalizeCoreError,
  type ErrorVisual,
  type EstadoSimulacion,
} from './types/EstadoSimulacion'
import './components/panels.css'

export function App() {
  const [bridge, setBridge] = useState<BridgeStatus>({
    bridgeReady: false,
    coreConnected: false,
    message: 'Comprobando el puente…',
  })
  const [simState, setSimState] = useState<EstadoSimulacion>(emptySnapshot)
  const [error, setError] = useState<ErrorVisual | null>(null)
  const [asmSource, setAsmSource] = useState('ORG 000\n  LDA 010\n  ADD 011\n  STA 012\n  HLT\nEND')
  const [asmMessage, setAsmMessage] = useState<string | undefined>(undefined)
  const [graph, setGraph] = useState<{ nodes: Node<ModuleData>[]; edges: Edge[] }>({
    nodes: [],
    edges: [],
  })
  const [loadedGraph, setLoadedGraph] = useState<CircuitGraphDto | null>(null)
  const [running, setRunning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [workspaceView, setWorkspaceView] = useState<'canvas' | 'pc'>('canvas')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const runningRef = useRef(false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    void getBridgeStatus()
      .then(async (status) => {
        setBridge(status)
        if (status.coreConnected && isTauriRuntime()) {
          setSimState(await getState())
        }
      })
      .catch((err: unknown) => {
        setBridge({
          bridgeReady: false,
          coreConnected: false,
          message: err instanceof Error ? err.message : 'Tauri no respondió',
        })
      })
  }, [])

  useEffect(() => {
    if (!running) {
      runningRef.current = false
      return
    }
    runningRef.current = true
    let timer: number | undefined

    const tick = async () => {
      if (!runningRef.current) return
      try {
        const next = await stepClock()
        setSimState(next)
        if (!next.h) {
          runningRef.current = false
          setRunning(false)
          return
        }
        if (runningRef.current) {
          timer = window.setTimeout(() => void tick(), 240)
        }
      } catch (err) {
        runningRef.current = false
        setRunning(false)
        setError(normalizeCoreError(err))
      }
    }

    timer = window.setTimeout(() => void tick(), 120)
    return () => {
      runningRef.current = false
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [running])

  const onGraphChange = useCallback((nodes: Node<ModuleData>[], edges: Edge[]) => {
    setGraph({ nodes, edges })
  }, [])

  async function runAction(action: () => Promise<EstadoSimulacion>) {
    setBusy(true)
    setError(null)
    try {
      setSimState(await action())
    } catch (err) {
      setError(normalizeCoreError(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleReadRon(contents: string) {
    setRunning(false)
    setError(null)
    const loaded = await readCircuitRon(contents)
    setSimState(loaded.estado)
    if (loaded.circuito) {
      setLoadedGraph(loaded.circuito)
    }
  }

  async function handleLoadExample(name: '01_suma_basica' | '02_pila_subrutina') {
    setRunning(false)
    setError(null)
    const loaded = await loadExampleRon(name)
    setSimState(loaded.estado)
    if (loaded.circuito) {
      setLoadedGraph(loaded.circuito)
    }
  }

  async function handleLoadHex(startAddr: number, words: number[]) {
    setRunning(false)
    setError(null)
    const next = await loadProgram(startAddr, words, startAddr)
    setSimState(next)
  }

  function handleAssemblePending() {
    setAsmMessage('La compilación directa desde texto ASM requiere integrar crates/asm (pendiente de Max). Usa Abrir/Ejemplos .ron o Cargar hex en Memoria.')
  }

  function switchWorkspaceView(view: 'canvas' | 'pc') {
    if (view === 'canvas') {
      setRunning(false)
    }
    setError(null)
    setWorkspaceView(view)
  }

  const controlsDisabled = !bridge.coreConnected

  return (
    <main className="phase2-layout">
      <header>
        <div className="header-left">
          <h1>NewMand</h1>
          <nav className="view-switcher" aria-label="Paneles principales">
            <button
              type="button"
              aria-pressed={workspaceView === 'canvas'}
              className={workspaceView === 'canvas' ? 'active' : ''}
              onClick={() => switchWorkspaceView('canvas')}
            >
              Lienzo libre
            </button>
            <button
              type="button"
              aria-pressed={workspaceView === 'pc'}
              className={workspaceView === 'pc' ? 'active' : ''}
              onClick={() => switchWorkspaceView('pc')}
            >
              Computadora (PC)
            </button>
          </nav>
        </div>
        <div className="header-right">
          <span>{bridge.message}</span>
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? 'Tema oscuro' : 'Tema claro'}
          </button>
        </div>
      </header>

      <SimulationError error={error} onDismiss={() => setError(null)} />

      {workspaceView === 'canvas' ? (
        <>
          <div className="canvas-toolbar-bar">
            <span className="canvas-toolbar-note">
              Panel de diseño combinacional libre · Activa «Computadora (PC)» para simular la CPU Morris Mano + Stack.
            </span>
            <SimulationFileActions
              disabled={controlsDisabled}
              onReadRon={(contents) => handleReadRon(contents)}
              onWriteRon={() => serializeCircuitRon(graph.nodes, graph.edges)}
              onReadAssembly={(contents) => {
                setAsmSource(contents)
                setAsmMessage(undefined)
              }}
            />
          </div>
          <div className="canvas-full-view">
            <CircuitCanvas
              key="canvas-free"
              initialPreset="empty"
              state={null}
              theme={theme}
              errorModule={error?.component}
              onGraphChange={onGraphChange}
              loadedGraph={loadedGraph}
              onError={setError}
            />
          </div>
        </>
      ) : (
        <>
          <SimulationControls
            running={running}
            halted={!simState.h || controlsDisabled}
            busy={busy}
            onStepClock={() => void runAction(stepClock)}
            onStepInstruction={() => void runAction(stepInstruction)}
            onRun={() => {
              setError(null)
              setRunning(true)
            }}
            onPause={() => setRunning(false)}
            onReset={() => {
              setRunning(false)
              void runAction(resetSimulation)
            }}
          >
            <SimulationFileActions
              disabled={controlsDisabled}
              onReadRon={(contents) => handleReadRon(contents)}
              onWriteRon={() => serializeCircuitRon(graph.nodes, graph.edges)}
              onReadAssembly={(contents) => {
                setAsmSource(contents)
                setAsmMessage(undefined)
              }}
              onLoadExample={handleLoadExample}
            />
          </SimulationControls>

          <section className="phase2-columns">
            <div className="phase2-center">
              <CircuitCanvas
                key="canvas-pc"
                initialPreset="cpu"
                state={bridge.coreConnected ? simState : null}
                theme={theme}
                errorModule={error?.component}
                onGraphChange={onGraphChange}
                loadedGraph={loadedGraph}
                onError={setError}
              />
              <MemoryStackPanel
                state={simState}
                disabled={controlsDisabled || running || busy}
                onLoadHex={handleLoadHex}
              />
            </div>
            <aside>
              <RegisterInspector state={simState} />
              <AssemblyEditor
                value={asmSource}
                onChange={setAsmSource}
                onAssemble={handleAssemblePending}
                busy={busy}
                errorMessage={asmMessage}
                theme={theme}
              />
            </aside>
          </section>
        </>
      )}
    </main>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
