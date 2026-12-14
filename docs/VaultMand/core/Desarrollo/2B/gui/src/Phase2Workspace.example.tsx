// Ejemplo de composición. Poner en gui/src/App.tsx o adaptar a la estructura final.
import { useState } from 'react'
import { CircuitCanvas } from './components/CircuitCanvas' // viene del paquete 2A
import { AssemblyEditor } from './components/AssemblyEditor'
import { MemoryStackPanel } from './components/MemoryStackPanel'
import { RegisterInspector } from './components/RegisterInspector'
import { SimulationControls } from './components/SimulationControls'
import { SimulationError } from './components/SimulationError'
import { demoSnapshot, type ErrorVisual } from './types/EstadoSimulacion'
import './components/panels.css'

export function Phase2WorkspaceExample() {
  const [source, setSource] = useState('ORG 100\n  LDA 020\n  HLT\nEND')
  const [error, setError] = useState<ErrorVisual | null>(null)

  // Snapshot estático para diseñar 2B antes de que 1B exista.
  // Reemplazar por el estado recibido de Tauri; no usar como simulador real.
  const state = demoSnapshot

  return <main className="phase2-layout">
    <header><h1>NewMand · Computadora básica</h1><span>DEMO DE INTERFAZ · NO EJECUTA CPU</span></header>
    <SimulationError error={error} onDismiss={() => setError(null)} />
    <SimulationControls
      running={false} halted={!state.h} busy={false}
      onStepClock={() => setError({ code: 'Otro', message: 'Conectar a step_clock de 1B para avanzar.' })}
      onStepInstruction={() => setError({ code: 'Otro', message: 'Conectar a step_instruction de 1B.' })}
      onRun={() => setError({ code: 'Otro', message: 'Conectar ejecución continua de 1B.' })}
      onPause={() => undefined}
      onReset={() => setError({ code: 'Otro', message: 'Conectar reset de 1B.' })}
    />
    <section className="phase2-columns">
      <div className="phase2-center"><CircuitCanvas /><MemoryStackPanel state={state} /></div>
      <aside><RegisterInspector state={state} /><AssemblyEditor value={source} onChange={setSource} /></aside>
    </section>
  </main>
}
