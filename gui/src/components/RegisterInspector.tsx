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
    <section className="panel-card" aria-labelledby="registers-title">
      <header className="panel-heading">
        <div>
          <small>ESTADO DEL PROCESADOR · T{state.sc} · {state.interrupt_mode}</small>
          <h2 id="registers-title">Registros</h2>
        </div>
        <span className="panel-count">{state.ciclos_totales} ciclos</span>
      </header>
      <div className="register-grid">
        {registers.map(([label, key, bits]) => (
          <div className="register-tile" key={key}>
            <span>{label}</span>
            <code>0x{hex(state[key], bits)}</code>
            <small>{bits} bits</small>
          </div>
        ))}
      </div>
      <div className="flags-list">
        <h3>Banderas</h3>
        {flags.map(([label, key, description]) => (
          <div className="flag-line" key={key}>
            <i className={state[key] ? 'flag-on' : ''} />
            <b>{label}</b>
            <span>{description}</span>
            <code>{state[key] ? 1 : 0}</code>
          </div>
        ))}
      </div>
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
