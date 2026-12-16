import type { EstadoSimulacion } from '../types/EstadoSimulacion'

const registers = [
  ['AC', 'ac', 16],
  ['DR', 'dr', 16],
  ['AR', 'ar', 12],
  ['IR', 'ir', 16],
  ['PC', 'pc', 12],
  ['TR', 'tr', 16],
  ['SP', 'sp', 12],
  ['INPR', 'inpr', 8],
  ['OUTR', 'outr', 8],
] as const

const flags = [
  ['I', 'i', 'Modo indirecto'],
  ['E', 'e', 'Acarreo'],
  ['IEN', 'ien', 'Interrupciones habilitadas'],
  ['FGI', 'fgi', 'Entrada lista'],
  ['FGO', 'fgo', 'Salida lista'],
  ['R', 'r', 'Interrupción pendiente'],
  ['H', 'h', 'Procesador activo'],
] as const

function hex(value: number, bits: number): string {
  return value.toString(16).toUpperCase().padStart(Math.ceil(bits / 4), '0')
}

type Props = { state: EstadoSimulacion }

export function RegisterInspector({ state }: Props) {
  return (
    <section className="panel-card" aria-label="Registros">
      <div className="register-grid">
        {registers.map(([label, key, bits]) => (
          <div className="register-tile" key={key}>
            <span>{label}</span>
            <code>{hex(state[key], bits)}h</code>
          </div>
        ))}
      </div>
      <div className="flags-list">
        <h3>Flip-flops de apoyo</h3>
        {flags.map(([label, key, description]) => (
          <div className="flag-line" key={key}>
            <i
              role="img"
              className={state[key] ? 'flag-on' : ''}
              aria-label={`${label}: ${state[key] ? 'encendido' : 'apagado'}`}
              title={`${label} (${description}): ${state[key] ? '1' : '0'}`}
            />
            <b>{label}</b>
            <span>{description}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 00:53:53 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:38:30 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:42:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-15 19:25:47 -05:00
