import { useMemo, useState } from 'react'
import type { EstadoSimulacion } from '../types/EstadoSimulacion'

type Props = {
  state: EstadoSimulacion
  rows?: number
  disabled?: boolean
  onLoadHex?: (startAddr: number, words: number[]) => Promise<void>
}

function hex(value: number, width: number) {
  return value.toString(16).toUpperCase().padStart(width, '0')
}

export function MemoryStackPanel({ state, rows = 14, disabled = false, onLoadHex }: Props) {
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'memory' | 'stack'>('memory')
  const [hexAddr, setHexAddr] = useState('000')
  const [hexWords, setHexWords] = useState('2010 1011 3012 7001')
  const [hexMessage, setHexMessage] = useState('')

  const visibleWords = useMemo(() => {
    const first = Math.max(0, Math.min(state.ar - Math.floor(rows / 2), state.memoria.length - rows))
    return state.memoria
      .slice(first, first + rows)
      .map((value, offset) => ({ address: first + offset, value }))
      .filter(
        ({ address, value }) =>
          !query ||
          hex(address, 3).includes(query.toUpperCase()) ||
          hex(value, 4).includes(query.toUpperCase()),
      )
  }, [state.ar, state.memoria, rows, query])

  const stackEntries = useMemo(() => {
    if (state.sp === 0) return []
    const last = 0xfff
    return Array.from({ length: Math.min(last - state.sp + 1, 12) }, (_, index) => {
      const address = state.sp + index
      return { address, value: state.memoria[address] ?? 0 }
    })
  }, [state.sp, state.memoria])

  async function handleLoadHex() {
    if (!onLoadHex) return
    const parsedAddr = Number.parseInt(hexAddr.trim(), 16)
    if (Number.isNaN(parsedAddr) || parsedAddr < 0 || parsedAddr > 0xfff) {
      setHexMessage('Dirección inicial inválida (000..FFF)')
      return
    }
    const tokens = hexWords
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
    if (tokens.length === 0) {
      setHexMessage('Ingresa al menos una palabra hexadecimal')
      return
    }
    const words: number[] = []
    for (const token of tokens) {
      const val = Number.parseInt(token, 16)
      if (Number.isNaN(val) || val < 0 || val > 0xffff) {
        setHexMessage(`Palabra inválida: ${token}`)
        return
      }
      words.push(val)
    }
    try {
      await onLoadHex(parsedAddr, words)
      setHexMessage(`Cargadas ${words.length} palabras en 0x${hex(parsedAddr, 3)}`)
    } catch (err) {
      setHexMessage(err instanceof Error ? err.message : 'Error al cargar memoria')
    }
  }

  return (
    <section className="panel-card memory-stack-panel">
      <div className="panel-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'memory'} onClick={() => setView('memory')}>
          Memoria · 4K
        </button>
        <button type="button" role="tab" aria-selected={view === 'stack'} onClick={() => setView('stack')}>
          Pila · SP 0x{hex(state.sp, 3)}
        </button>
      </div>
      {view === 'memory' ? (
        <>
          <div className="memory-toolbar">
            <span>
              AR actual <code>0x{hex(state.ar, 3)}</code> · PC <code>0x{hex(state.pc, 3)}</code>
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filtrar hex"
              aria-label="Filtrar dirección o valor"
            />
          </div>
          {onLoadHex && (
            <div className="hex-loader">
              <input
                className="hex-addr-input"
                value={hexAddr}
                onChange={(event) => setHexAddr(event.target.value)}
                placeholder="000"
                aria-label="Dirección inicial hex"
              />
              <input
                className="hex-words-input"
                value={hexWords}
                onChange={(event) => setHexWords(event.target.value)}
                placeholder="2010 1011 7001"
                aria-label="Palabras hexadecimales"
              />
              <button type="button" onClick={() => void handleLoadHex()} disabled={disabled}>
                Cargar hex
              </button>
              {hexMessage && <small className="hex-loader-msg">{hexMessage}</small>}
            </div>
          )}
          <div className="memory-table" role="table" aria-label="Palabras cercanas de memoria">
            <div className="memory-row memory-head" role="row">
              <span>Dirección</span>
              <span>Valor</span>
              <span>Uso</span>
            </div>
            {visibleWords.map(({ address, value }) => (
              <div
                className={`memory-row ${address === state.ar ? 'address-current' : ''}`}
                role="row"
                key={address}
              >
                <code>0x{hex(address, 3)}</code>
                <code>0x{hex(value, 4)}</code>
                <span>{address === state.ar ? 'AR actual' : address === state.pc ? 'PC actual' : value ? 'ocupada' : 'vacía'}</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="stack-summary">
            <div>
              <small>FRONTERA</small>
              <code>0x{hex(state.stack_limit, 3)}</code>
            </div>
            <div>
              <small>SP</small>
              <code>0x{hex(state.sp, 3)}</code>
            </div>
            <div>
              <small>ESTADO</small>
              <b>{state.sp === 0 ? 'Vacía' : `${stackEntries.length} visibles`}</b>
            </div>
          </div>
          {state.sp === 0 ? (
            <p className="panel-note">La pila está vacía (SP = 0x000).</p>
          ) : (
            <div className="stack-list">
              {stackEntries.map(({ address, value }, index) => (
                <div key={address} className="stack-row">
                  <span>{index === 0 ? 'CIMA' : 'DATO'}</span>
                  <code>0x{hex(address, 3)}</code>
                  <code>0x{hex(value, 4)}</code>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
