import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Edge, Node } from '@xyflow/react'
import { CircuitCanvas, type CircuitCanvasHandle } from './components/CircuitCanvas'
import { ComponentPalette } from './components/ComponentPalette'
import type { CpuSubcircuitId } from './data/cpuSubcircuits'
import type { ModuleData } from './components/ModuleNode'
import { AssemblyEditor } from './components/AssemblyEditor'
import { MemoryStackPanel } from './components/MemoryStackPanel'
import { RegisterInspector } from './components/RegisterInspector'
import { CLOCK_FREQUENCIES, SimulationControls } from './components/SimulationControls'
import { SimulationError } from './components/SimulationError'
import { getBridgeStatus, type BridgeStatus } from './bridgeStatus'
import { readCircuitRon, serializeCircuitRon } from './circuitRon'
import {
  assembleProgram,
  checkProgram,
  getState,
  importCbmmAsm,
  isTauriRuntime,
  loadProgram,
  openTextFileDialog,
  resetSimulation,
  saveTextFileDialog,
  stepClock,
  type AdvertenciaAsm,
  type AssembleCommandError,
  type CircuitDefinitionDto,
  type CircuitGraphDto,
  type EstadisticasAsm,
  type EstandarCaso,
  type ModoEntrada,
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
  const [asmSource, setAsmSource] = useState(
    'ORG 000\nINI,\tLDA NUM\n\tADD NUM\n\tSTA RES\n\tHLT\nNUM,\tDEC 5\nRES,\tHEX 0',
  )
  const [asmMode, setAsmMode] = useState<ModoEntrada>('asm')
  const [asmCaseStandard, setAsmCaseStandard] = useState<EstandarCaso>('mayusculas')
  const [asmMessage, setAsmMessage] = useState<string | undefined>(undefined)
  const [asmStats, setAsmStats] = useState<EstadisticasAsm>({ irm: 0, irr: 0, ies: 0, irs: 0 })
  const [asmWarnings, setAsmWarnings] = useState<AdvertenciaAsm[]>([])
  const [asmSymbols, setAsmSymbols] = useState<Record<string, number>>({})
  const [graph, setGraph] = useState<{
    nodes: Node<ModuleData>[]
    edges: Edge[]
    definitions: CircuitDefinitionDto[]
  }>({
    nodes: [],
    edges: [],
    definitions: [],
  })
  const [loadedGraph, setLoadedGraph] = useState<CircuitGraphDto | null>(null)
  const [running, setRunning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [clockFreqIndex, setClockFreqIndex] = useState(4)
  const [workspaceView, setWorkspaceView] = useState<'canvas' | 'pc'>('pc')
  const [activeCpuModule, setActiveCpuModule] = useState<CpuSubcircuitId | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark'>('dark')
  const [rightTab, setRightTab] = useState<'registers' | 'memory' | 'ide'>('registers')
  const [keyboardText, setKeyboardText] = useState('')
  const [rightPanelWidth, setRightPanelWidth] = useState(460)
  const [resizingPanel, setResizingPanel] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [fileStatus, setFileStatus] = useState('')
  const [asmFileName, setAsmFileName] = useState('programa.asm')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const asmFileInputRef = useRef<HTMLInputElement>(null)
  const menuWrapRef = useRef<HTMLDivElement>(null)
  const columnsRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<CircuitCanvasHandle>(null)
  const runningRef = useRef(false)
  const clockFreqHz = CLOCK_FREQUENCIES[clockFreqIndex] ?? CLOCK_FREQUENCIES[4]
  const clockFreqHzRef = useRef(clockFreqHz)
  clockFreqHzRef.current = clockFreqHz

  useEffect(() => {
    if (!resizingPanel) return
    const onPointerMove = (event: MouseEvent) => {
      const container = columnsRef.current
      if (!container) return
      const rect = container.getBoundingClientRect()
      const maxWidth = Math.min(Math.floor(rect.width * 0.72), 980)
      const nextWidth = Math.round(rect.right - event.clientX)
      setRightPanelWidth(Math.max(320, Math.min(maxWidth, nextWidth)))
    }
    const onPointerUp = () => setResizingPanel(false)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('mousemove', onPointerMove)
    window.addEventListener('mouseup', onPointerUp)
    return () => {
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      window.removeEventListener('mousemove', onPointerMove)
      window.removeEventListener('mouseup', onPointerUp)
    }
  }, [resizingPanel])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target as globalThis.Node)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Soft assembler: analiza el código tras 500 ms sin modificar la CPU ni normalizar el texto en edición.
  useEffect(() => {
    if (!bridge.coreConnected || !isTauriRuntime()) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void checkProgram(asmSource, asmMode, asmCaseStandard)
        .then((programa) => {
          if (cancelled) return
          setAsmMessage(undefined)
          setAsmWarnings(programa.advertencias)
          setAsmSymbols(programa.tabla_simbolos)
          setAsmStats(programa.estadisticas)
        })
        .catch((err: unknown) => {
          if (cancelled) return
          setAsmMessage(formatAssembleError(err))
          setAsmWarnings([])
        })
    }, 500)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [asmSource, asmMode, asmCaseStandard, bridge.coreConnected])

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
          const freq = clockFreqHzRef.current
          const delayMs = freq >= 250 ? 0 : Math.round(1000 / freq)
          timer = window.setTimeout(() => void tick(), delayMs)
        }
      } catch (err) {
        runningRef.current = false
        setRunning(false)
        setError(normalizeCoreError(err))
      }
    }

    timer = window.setTimeout(() => void tick(), Math.min(120, clockFreqHzRef.current >= 250 ? 0 : Math.round(1000 / clockFreqHzRef.current)))
    return () => {
      runningRef.current = false
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [running])

  const onGraphChange = useCallback(
    (nodes: Node<ModuleData>[], edges: Edge[], definitions: CircuitDefinitionDto[] = []) => {
      setGraph({ nodes, edges, definitions })
    },
    [],
  )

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

  async function handleLoadHex(startAddr: number, words: number[], pcInicial?: number) {
    setRunning(false)
    setError(null)
    const next = await loadProgram(startAddr, words, pcInicial)
    setSimState(next)
  }

  function formatAssembleError(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'mensaje' in err) {
      const typed = err as Partial<AssembleCommandError>
      if (typeof typed.mensaje === 'string' && typed.mensaje.length > 0) {
        return typed.mensaje
      }
    }
    if (err instanceof Error) return err.message
    if (typeof err === 'string') return err
    return 'No se pudo ensamblar el programa.'
  }

  async function handleAssemble() {
    if (controlsDisabled) {
      setAsmMessage('Conecta la aplicación en Tauri para ensamblar y cargar en la CPU.')
      return
    }
    setRunning(false)
    setBusy(true)
    setError(null)
    setAsmMessage(undefined)
    setAsmWarnings([])
    try {
      const response = await assembleProgram(asmSource, asmMode, asmCaseStandard)
      setSimState(response.estado)
      if (response.programa.codigo_normalizado !== null) {
        setAsmSource(response.programa.codigo_normalizado)
      }
      setAsmWarnings(response.programa.advertencias)
      setAsmSymbols(response.programa.tabla_simbolos)
      setAsmStats(response.programa.estadisticas)
    } catch (err) {
      setAsmMessage(formatAssembleError(err))
    } finally {
      setBusy(false)
    }
  }

  function switchWorkspaceView(view: 'canvas' | 'pc') {
    if (view === 'canvas') {
      setRunning(false)
    }
    setError(null)
    setMenuOpen(false)
    setActiveCpuModule(null)
    setWorkspaceView(view)
  }

  async function handleOpenRonFile(file?: File) {
    if (!file) return
    setMenuOpen(false)
    if (!file.name.toLowerCase().endsWith('.ron')) {
      setFileStatus('Selecciona un archivo .ron')
      return
    }
    try {
      await handleReadRon(await file.text())
      setFileStatus(`Circuito leído: ${file.name}`)
    } catch (err) {
      setFileStatus(err instanceof Error ? err.message : 'No se pudo leer el archivo')
    }
  }

  async function handleOpenAsmFile(file?: File) {
    if (!file) return
    setMenuOpen(false)
    if (!file.name.toLowerCase().endsWith('.asm')) {
      setFileStatus('Selecciona un archivo .asm')
      return
    }
    try {
      const rawText = await file.text()
      const isRtf = rawText.trimStart().startsWith('{\\rtf')
      const imported = isTauriRuntime() ? await importCbmmAsm(rawText) : rawText
      setAsmSource(imported)
      setAsmFileName(file.name)
      setAsmMode('asm')
      setAsmMessage(undefined)
      setAsmWarnings([])
      setWorkspaceView('pc')
      setRightTab('ide')
      setFileStatus(
        isRtf ? `Programa CBMM importado: ${file.name}` : `Programa cargado: ${file.name}`,
      )
    } catch (err) {
      setFileStatus(err instanceof Error ? err.message : 'No se pudo abrir el archivo .asm')
    }
  }

  function formatFileError(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) return err.message
    if (typeof err === 'string' && err.length > 0) return err
    return fallback
  }

  async function saveTextWithExplorer(
    defaultName: string,
    extension: string,
    filterLabel: string,
    contents: string,
  ): Promise<string | null> {
    if (isTauriRuntime()) {
      try {
        return await saveTextFileDialog(defaultName, extension, filterLabel, contents)
      } catch (err) {
        if (err !== 'NATIVE_DIALOG_UNAVAILABLE') throw err
      }
    }
    const pickerWin = window as unknown as {
      showSaveFilePicker?: (opts: unknown) => Promise<{
        name: string
        createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>
      }>
    }
    if (typeof pickerWin.showSaveFilePicker === 'function') {
      try {
        const handle = await pickerWin.showSaveFilePicker({
          suggestedName: defaultName,
          types: [
            {
              description: filterLabel,
              accept: { 'text/plain': [`.${extension}`] },
            },
          ],
        })
        const writable = await handle.createWritable()
        await writable.write(contents)
        await writable.close()
        return handle.name
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return null
      }
    }
    const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = defaultName
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    return defaultName
  }

  async function handleOpenRonMenu() {
    setMenuOpen(false)
    if (!isTauriRuntime()) {
      fileInputRef.current?.click()
      return
    }
    try {
      const opened = await openTextFileDialog('ron', 'Archivos RON')
      if (!opened) return
      await handleReadRon(opened.contents)
      setFileStatus(`Circuito leído: ${opened.name}`)
    } catch (err) {
      if (err === 'NATIVE_DIALOG_UNAVAILABLE') {
        fileInputRef.current?.click()
        return
      }
      setFileStatus(formatFileError(err, 'No se pudo leer el archivo .ron'))
    }
  }

  async function handleOpenAsmMenu() {
    setMenuOpen(false)
    if (!isTauriRuntime()) {
      asmFileInputRef.current?.click()
      return
    }
    try {
      const opened = await openTextFileDialog('asm', 'Archivos Ensamblador')
      if (!opened) return
      const isRtf = opened.contents.trimStart().startsWith('{\\rtf')
      const imported = await importCbmmAsm(opened.contents)
      setAsmSource(imported)
      setAsmFileName(opened.name)
      setAsmMode('asm')
      setAsmMessage(undefined)
      setAsmWarnings([])
      setWorkspaceView('pc')
      setRightTab('ide')
      setFileStatus(
        isRtf ? `Programa CBMM importado: ${opened.name}` : `Programa cargado: ${opened.name}`,
      )
    } catch (err) {
      if (err === 'NATIVE_DIALOG_UNAVAILABLE') {
        asmFileInputRef.current?.click()
        return
      }
      setFileStatus(formatFileError(err, 'No se pudo abrir el archivo .asm'))
    }
  }

  async function handleSaveAsm() {
    setMenuOpen(false)
    try {
      const targetName = asmFileName.toLowerCase().endsWith('.asm')
        ? asmFileName
        : `${asmFileName}.asm`
      const savedPath = await saveTextWithExplorer(
        targetName,
        'asm',
        'Archivos Ensamblador',
        asmSource,
      )
      if (!savedPath) return
      const shortName = savedPath.split(/[/\\]/).pop() ?? targetName
      setAsmFileName(shortName)
      setFileStatus(`Archivo guardado: ${shortName}`)
    } catch (err) {
      setFileStatus(formatFileError(err, 'No se pudo guardar el archivo .asm'))
    }
  }

  async function handleSaveRon() {
    setMenuOpen(false)
    try {
      const text = await serializeCircuitRon(graph.nodes, graph.edges, graph.definitions)
      const savedPath = await saveTextWithExplorer(
        'newmand-circuito.ron',
        'ron',
        'Archivos RON',
        text,
      )
      if (!savedPath) return
      const shortName = savedPath.split(/[/\\]/).pop() ?? 'newmand-circuito.ron'
      setFileStatus(`Archivo RON guardado: ${shortName}`)
    } catch (err) {
      setFileStatus(formatFileError(err, 'No se pudo exportar el archivo .ron'))
    }
  }

  const controlsDisabled = !bridge.coreConnected
  const printerValue = useMemo(() => {
    const code = simState.outr & 0xff
    if (code === 0) return ''
    const char = String.fromCharCode(code)
    return /^[\x20-\x7e]$/.test(char)
      ? char
      : `${code.toString(16).toUpperCase().padStart(2, '0')}h`
  }, [simState.outr])

  const paletteTopControls = (
    <>
      <div className="top-menu-wrap" ref={menuWrapRef}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".ron"
          hidden
          onChange={(event) => {
            void handleOpenRonFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <input
          ref={asmFileInputRef}
          type="file"
          accept=".asm"
          hidden
          onChange={(event) => {
            void handleOpenAsmFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <button
          type="button"
          className="kebab-menu-trigger"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="Menú principal"
          title="Menú principal"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true">
            <circle cx="10" cy="4.5" r="1.6" />
            <circle cx="10" cy="10" r="1.6" />
            <circle cx="10" cy="15.5" r="1.6" />
          </svg>
        </button>
        {menuOpen && (
          <div className="top-menu-dropdown" role="menu" aria-label="Opciones de entorno y archivo">
            <button
              type="button"
              role="menuitemradio"
              aria-checked={workspaceView === 'canvas'}
              className={`top-menu-item ${workspaceView === 'canvas' ? 'active' : ''}`}
              onClick={() => switchWorkspaceView('canvas')}
            >
              Lienzo libre
            </button>
            <button
              type="button"
              role="menuitemradio"
              aria-checked={workspaceView === 'pc'}
              className={`top-menu-item ${workspaceView === 'pc' ? 'active' : ''}`}
              onClick={() => switchWorkspaceView('pc')}
            >
              Computadora
            </button>
            <div className="top-menu-divider" role="separator" />
            <button
              type="button"
              role="menuitem"
              className="top-menu-item"
              disabled={controlsDisabled}
              onClick={() => void handleOpenRonMenu()}
            >
              Abrir RON
            </button>
            <button
              type="button"
              role="menuitem"
              className="top-menu-item"
              onClick={() => void handleSaveRon()}
            >
              Guardar RON
            </button>
            <div className="top-menu-divider" role="separator" />
            <button
              type="button"
              role="menuitem"
              className="top-menu-item"
              onClick={() => void handleOpenAsmMenu()}
            >
              Abrir archivo .asm
            </button>
            <button
              type="button"
              role="menuitem"
              className="top-menu-item"
              onClick={() => void handleSaveAsm()}
            >
              Guardar en archivo
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={theme === 'dark'}
        aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
        title={theme === 'dark' ? 'Tema oscuro (clic para claro)' : 'Tema claro (clic para oscuro)'}
        className={`theme-switch ${theme === 'dark' ? 'is-dark' : 'is-light'}`}
        onClick={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
      >
        <span className="theme-switch-icon" aria-hidden="true">☀</span>
        <span className="theme-switch-track">
          <span className="theme-switch-thumb" />
        </span>
        <span className="theme-switch-icon" aria-hidden="true">☾</span>
      </button>
    </>
  )

  return (
    <main className="phase2-layout">
      <ComponentPalette
        mode={workspaceView === 'pc' ? 'cpu' : 'empty'}
        topControls={paletteTopControls}
        statusNote={fileStatus}
        userCircuits={graph.definitions}
        activeModuleId={activeCpuModule ?? 'pc-root'}
        keyboardValue={keyboardText}
        printerValue={printerValue}
        onKeyboardChange={setKeyboardText}
        onSelectModule={(moduleId) => {
          if (moduleId === 'memory') {
            setRightTab('memory')
            return
          }
          const nextId = moduleId === 'pc-root' ? null : moduleId
          setActiveCpuModule(nextId)
          canvasRef.current?.selectSubcircuit(nextId)
        }}
        onAdd={(item, pos) => canvasRef.current?.addFromPalette(item, pos)}
        onCreateSubcircuit={() => canvasRef.current?.createSubcircuit()}
        onClearCanvas={() => canvasRef.current?.clearCanvas()}
      />

      <div className="app-workspace">
        <SimulationError error={error} onDismiss={() => setError(null)} />

        {workspaceView === 'canvas' ? (
          <div className="canvas-full-view">
            <CircuitCanvas
              ref={canvasRef}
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
        ) : (
          <section
            ref={columnsRef}
            className="phase2-columns"
            style={{ ['--right-panel-width' as string]: `${rightPanelWidth}px` }}
          >
            <div className="phase2-center">
              <CircuitCanvas
                ref={canvasRef}
                key="canvas-pc"
                initialPreset="cpu"
                state={bridge.coreConnected ? simState : null}
                theme={theme}
                errorModule={error?.component}
                onGraphChange={onGraphChange}
                loadedGraph={loadedGraph}
                onError={setError}
                onSubcircuitChange={setActiveCpuModule}
                onOpenMemory={() => setRightTab('memory')}
                onStepClock={() => void runAction(stepClock)}
                onResetSimulation={() => {
                  setRunning(false)
                  void runAction(resetSimulation)
                }}
                topBar={
                  <SimulationControls
                    running={running}
                    halted={!simState.h || controlsDisabled}
                    busy={busy}
                    frequencyIndex={clockFreqIndex}
                    onFrequencyIndexChange={setClockFreqIndex}
                    onRun={() => {
                      setError(null)
                      setRunning(true)
                    }}
                    onPause={() => setRunning(false)}
                    onReset={() => {
                      setRunning(false)
                      void runAction(resetSimulation)
                    }}
                    onStepClock={() => void runAction(stepClock)}
                  />
                }
              />
            </div>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Redimensionar panel derecho"
              title="Arrastra para ajustar el ancho del panel"
              className={`panel-resizer ${resizingPanel ? 'is-dragging' : ''}`}
              onMouseDown={(event) => {
                event.preventDefault()
                setResizingPanel(true)
              }}
            />
            <aside>
              <section className="right-tabs-shell" aria-label="Panel lateral de inspección">
                <div className="right-panel-tabs" role="tablist" aria-label="Secciones del panel derecho">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'registers'}
                    onClick={() => setRightTab('registers')}
                  >
                    Registros
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'memory'}
                    onClick={() => setRightTab('memory')}
                  >
                    Memoria
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'ide'}
                    onClick={() => setRightTab('ide')}
                  >
                    IDE
                  </button>
                </div>
                <div className="right-panel-body" role="tabpanel">
                  {rightTab === 'registers' ? (
                    <RegisterInspector state={simState} />
                  ) : rightTab === 'memory' ? (
                    <MemoryStackPanel
                      state={simState}
                      disabled={controlsDisabled || running || busy}
                      onLoadHex={handleLoadHex}
                    />
                  ) : (
                    <AssemblyEditor
                      value={asmSource}
                      onChange={(text) => {
                        setAsmSource(text)
                        if (asmMessage) setAsmMessage(undefined)
                      }}
                      mode={asmMode}
                      onModeChange={(nextMode) => {
                        setAsmMode(nextMode)
                        setAsmMessage(undefined)
                        setAsmWarnings([])
                      }}
                      caseStandard={asmCaseStandard}
                      onCaseStandardChange={setAsmCaseStandard}
                      onAssemble={() => void handleAssemble()}
                      assembleDisabled={controlsDisabled || running}
                      busy={busy}
                      errorMessage={asmMessage}
                      warnings={asmWarnings}
                      stats={asmStats}
                      symbols={asmSymbols}
                      theme={theme}
                    />
                  )}
                </div>
              </section>
            </aside>
          </section>
        )}
      </div>
    </main>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:19:48 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:53:53 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:07:34 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:56:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:57:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 02:01:30 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 14:00:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 14:18:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:11:59 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:16:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:27:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:36:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:57:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 01:45:00 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:30:12 -05:00
