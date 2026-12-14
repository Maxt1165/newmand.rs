import type { ErrorVisual } from '../types/EstadoSimulacion'

type Props = { error?: ErrorVisual | null; onDismiss?: () => void }

export function SimulationError({ error, onDismiss }: Props) {
  if (!error) return null
  const details = [
    error.sp === undefined ? null : `SP = 0x${error.sp.toString(16).toUpperCase()}`,
    error.stack_limit === undefined ? null : `límite = 0x${error.stack_limit.toString(16).toUpperCase()}`,
    error.address === undefined ? null : `dirección = 0x${error.address.toString(16).toUpperCase()}`,
    error.ir === undefined ? null : `IR = 0x${error.ir.toString(16).toUpperCase()}`,
  ].filter(Boolean)

  return (
    <aside className="simulation-error" role="alert">
      <strong>{error.code}</strong>
      <span>{error.message}</span>
      {details.length > 0 && <small>{details.join(' · ')}</small>}
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Cerrar error">
          ×
        </button>
      )}
    </aside>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
