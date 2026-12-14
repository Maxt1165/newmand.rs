import type { ReactNode } from 'react'

type Props = {
  running: boolean
  halted: boolean
  busy?: boolean
  onStepClock: () => void
  onStepInstruction: () => void
  onRun: () => void
  onPause: () => void
  onReset: () => void
  children?: ReactNode
}

export function SimulationControls({ running, halted, busy = false, onStepClock, onStepInstruction, onRun, onPause, onReset, children }: Props) {
  const disabled = busy || halted
  return (
    <section className="simulation-controls" aria-label="Controles del simulador">
      <div className="control-group">
        <button type="button" onClick={onStepClock} disabled={disabled}>Pulso T</button>
        <button type="button" onClick={onStepInstruction} disabled={disabled}>Instrucción</button>
      </div>
      <div className="control-group primary-controls">
        {running
          ? <button type="button" onClick={onPause} disabled={busy}>Pausar</button>
          : <button type="button" onClick={onRun} disabled={disabled}>Ejecutar</button>}
        <button type="button" onClick={onReset} disabled={busy}>Reiniciar</button>
      </div>
      {children}
    </section>
  )
}
