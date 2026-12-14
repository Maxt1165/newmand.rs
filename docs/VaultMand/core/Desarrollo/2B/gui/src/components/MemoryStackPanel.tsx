import { useMemo, useState } from 'react'
import type { EstadoSimulacion } from '../types/EstadoSimulacion'

type Props = { state: EstadoSimulacion; rows?: number }

function hex(value: number, width: number) {
  return value.toString(16).toUpperCase().padStart(width, '0')
}

export function MemoryStackPanel({ state, rows = 14 }: Props) {
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'memory' | 'stack'>('memory')
  const visibleWords = useMemo(() => {
    const first = Math.max(0, Math.min(state.ar - Math.floor(rows / 2), state.memoria.length - rows))
    return state.memoria.slice(first, first + rows).map((value, offset) => ({ address: first + offset, value }))
      .filter(({ address, value }) => !query || hex(address, 3).includes(query.toUpperCase()) || hex(value, 4).includes(query.toUpperCase()))
  }, [state.ar, state.memoria, rows, query])

  const stackEntries = useMemo(() => {
    if (state.sp === 0) return []
    const last = 0xFFF
    return Array.from({ length: Math.min(last - state.sp + 1, 10) }, (_, index) => {
      const address = state.sp + index
      return { address, value: state.memoria[address] ?? 0 }
    })
  }, [state.sp, state.memoria])

  return (
    <section className="panel-card memory-stack-panel">
      <div className="panel-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'memory'} onClick={() => setView('memory')}>Memoria · 4K</button>
        <button type="button" role="tab" aria-selected={view === 'stack'} onClick={() => setView('stack')}>Pila · SP {hex(state.sp, 3)}</button>
      </div>
      {view === 'memory' ? <>
        <div className="memory-toolbar"><span>Dirección cercana a AR <code>0x{hex(state.ar, 3)}</code></span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filtrar hex" aria-label="Filtrar dirección o valor" /></div>
        <div className="memory-table" role="table" aria-label="Palabras cercanas de memoria">
          <div className="memory-row memory-head" role="row"><span>Dirección</span><span>Valor</span><span>Uso</span></div>
          {visibleWords.map(({ address, value }) => <div className={`memory-row ${address === state.ar ? 'address-current' : ''}`} role="row" key={address}>
            <code>0x{hex(address, 3)}</code><code>0x{hex(value, 4)}</code><span>{address === state.ar ? 'AR actual' : value ? 'ocupada' : 'vacía'}</span>
          </div>)}
        </div>
      </> : <>
        <div className="stack-summary"><div><small>FRONTERA</small><code>0x{hex(state.stack_limit, 3)}</code></div><div><small>SP</small><code>0x{hex(state.sp, 3)}</code></div><div><small>ESTADO</small><b>{state.sp === 0 ? 'Vacía' : `${stackEntries.length} visibles`}</b></div></div>
        {state.sp === 0
          ? <p className="panel-note">La pila está vacía. Aquí aparecerán sus palabras cuando 1B exponga `SP` y la memoria reales.</p>
          : <div className="stack-list">{stackEntries.map(({ address, value }, index) => <div key={address} className="stack-row"><span>{index === 0 ? 'CIMA' : 'DATO'}</span><code>0x{hex(address, 3)}</code><code>0x{hex(value, 4)}</code></div>)}</div>}
      </>}
    </section>
  )
}
