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

export function SimulationControls({
  running,
  halted,
  busy = false,
  onStepClock,
  onStepInstruction,
  onRun,
  onPause,
  onReset,
  children,
}: Props) {
  const disabled = busy || halted
  return (
    <section className="simulation-controls" aria-label="Controles del simulador">
      <div className="control-group">
        <button type="button" onClick={onStepClock} disabled={disabled || running}>
          Pulso T
        </button>
        <button type="button" onClick={onStepInstruction} disabled={disabled || running}>
          Instrucción
        </button>
      </div>
      <div className="control-group primary-controls">
        {running ? (
          <button type="button" onClick={onPause}>
            Pausar
          </button>
        ) : (
          <button type="button" onClick={onRun} disabled={disabled}>
            Ejecutar
          </button>
        )}
        <button type="button" onClick={onReset} disabled={busy}>
          Reiniciar
        </button>
      </div>
      {children}
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
