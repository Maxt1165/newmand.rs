import { useEffect, useState } from 'react'

export const CLOCK_FREQUENCIES = [
  0.25, 0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512,
  1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000, 256000, 512000, 1024000, 2048000,
] as const

export function formatClockFrequency(hz: number): string {
  if (hz >= 1000) {
    return `${(hz / 1000).toFixed(1)} kHz`
  }
  if (hz < 1) {
    return `${hz} Hz`
  }
  return `${hz.toFixed(1)} Hz`
}

function parseClockFrequencyIndex(raw: string): number | null {
  const normalized = raw.trim().toLowerCase().replace(',', '.')
  if (!normalized) return null

  const match = normalized.match(/^([0-9]+(?:\.[0-9]+)?)\s*(khz|hz|k)?$/)
  if (!match) return null

  const num = Number.parseFloat(match[1])
  if (Number.isNaN(num) || num <= 0) return null

  const unit = match[2]
  const hz = unit === 'khz' || unit === 'k' ? num * 1000 : num
  const idx = CLOCK_FREQUENCIES.findIndex((freq) => Math.abs(freq - hz) < 1e-6)
  return idx >= 0 ? idx : null
}

type Props = {
  running: boolean
  halted: boolean
  busy?: boolean
  frequencyIndex: number
  onFrequencyIndexChange: (index: number) => void
  onRun: () => void
  onPause: () => void
  onReset: () => void
  onStepClock: () => void
}

export function SimulationControls({
  running,
  halted,
  busy = false,
  frequencyIndex,
  onFrequencyIndexChange,
  onRun,
  onPause,
  onReset,
  onStepClock,
}: Props) {
  const currentHz = CLOCK_FREQUENCIES[frequencyIndex] ?? CLOCK_FREQUENCIES[4]
  const formatted = formatClockFrequency(currentHz)
  const [freqText, setFreqText] = useState(formatted)

  useEffect(() => {
    setFreqText(formatted)
  }, [formatted])

  function commitFreqText() {
    const parsedIdx = parseClockFrequencyIndex(freqText)
    if (parsedIdx !== null) {
      onFrequencyIndexChange(parsedIdx)
      setFreqText(formatClockFrequency(CLOCK_FREQUENCIES[parsedIdx]))
    } else {
      setFreqText(formatted)
    }
  }

  return (
    <section className="header-clock-controls" aria-label="Controles de reloj">
      <button
        type="button"
        className="clock-icon-btn clock-primary-btn"
        aria-label="Avance automático"
        title="Avance automático"
        disabled={busy || halted || running}
        onClick={onRun}
      >
        <svg viewBox="0 0 20 20" width="19" height="19" fill="currentColor" aria-hidden="true">
          <path d="M6 4.2l10 5.8-10 5.8V4.2z" />
        </svg>
      </button>

      <button
        type="button"
        className="clock-icon-btn"
        aria-label="Pausar"
        title="Pausar"
        disabled={!running}
        onClick={onPause}
      >
        <svg viewBox="0 0 20 20" width="19" height="19" fill="currentColor" aria-hidden="true">
          <rect x="5" y="4" width="3.5" height="12" rx="1" />
          <rect x="11.5" y="4" width="3.5" height="12" rx="1" />
        </svg>
      </button>

      <button
        type="button"
        className="clock-icon-btn"
        aria-label="Reiniciar"
        title="Reiniciar"
        disabled={busy}
        onClick={onReset}
      >
        <svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.5 10a5.5 5.5 0 1 0 1.6-3.9L4.5 7.7" />
          <path d="M4.5 4v3.7h3.7" />
        </svg>
      </button>

      <button
        type="button"
        className="clock-icon-btn"
        aria-label="Paso a paso"
        title="Paso a paso"
        disabled={busy || halted || running}
        onClick={onStepClock}
      >
        <svg viewBox="0 0 20 20" width="19" height="19" fill="currentColor" aria-hidden="true">
          <ellipse cx="7" cy="7.5" rx="2.1" ry="3.2" transform="rotate(-12 7 7.5)" />
          <circle cx="7.4" cy="12.2" r="1.4" />
          <ellipse cx="13" cy="11.5" rx="2.1" ry="3.2" transform="rotate(10 13 11.5)" />
          <circle cx="12.6" cy="16.2" r="1.4" />
        </svg>
      </button>

      <div className="clock-freq-control">
        <input
          type="range"
          min={0}
          max={CLOCK_FREQUENCIES.length - 1}
          step={1}
          value={frequencyIndex}
          aria-label="Frecuencia de reloj"
          title={`Frecuencia: ${formatted}`}
          onChange={(event) => onFrequencyIndexChange(Number(event.target.value))}
        />
        <input
          type="text"
          list="clock-freq-options"
          value={freqText}
          aria-label="Frecuencia de reloj manual"
          title="Valores permitidos: 0.25 Hz a 2048.0 kHz"
          onChange={(event) => {
            const nextVal = event.target.value
            setFreqText(nextVal)
            const exact = parseClockFrequencyIndex(nextVal)
            if (exact !== null && nextVal.toLowerCase().includes('hz')) {
              onFrequencyIndexChange(exact)
            }
          }}
          onBlur={commitFreqText}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              commitFreqText()
              event.currentTarget.blur()
            } else if (event.key === 'Escape') {
              setFreqText(formatted)
              event.currentTarget.blur()
            }
          }}
        />
        <datalist id="clock-freq-options">
          {CLOCK_FREQUENCIES.map((freq) => (
            <option key={freq} value={formatClockFrequency(freq)} />
          ))}
        </datalist>
      </div>
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:56:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 02:05:00 -05:00
