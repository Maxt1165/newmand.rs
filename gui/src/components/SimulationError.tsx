import type { ErrorVisual } from '../types/EstadoSimulacion'

type Props = { error?: ErrorVisual | null; onDismiss?: () => void }

export function SimulationError({ error, onDismiss }: Props) {
  if (!error) return null
  const details = [
    error.sp === undefined ? null : `SP = ${error.sp.toString(16).toUpperCase()}h`,
    error.stack_limit === undefined ? null : `límite = ${error.stack_limit.toString(16).toUpperCase()}h`,
    error.address === undefined ? null : `dirección = ${error.address.toString(16).toUpperCase()}h`,
    error.ir === undefined ? null : `IR = ${error.ir.toString(16).toUpperCase()}h`,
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
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:42:00 -05:00
