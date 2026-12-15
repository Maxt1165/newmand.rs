import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EstadoSimulacion } from '../types/EstadoSimulacion'

type Props = {
  state: EstadoSimulacion
  rows?: number
  disabled?: boolean
  onLoadHex?: (startAddr: number, words: number[], pcInicial?: number) => Promise<void>
}

const COLS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F'] as const
const ROWS_256 = Array.from({ length: 256 }, (_, i) => i)

function hex(value: number, width: number) {
  return value.toString(16).toUpperCase().padStart(width, '0')
}

function parseLogisimRamImage(rawText: string): number[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean)

  if (lines.length === 0) {
    throw new Error('El archivo de imagen RAM está vacío.')
  }

  const header = lines[0].toLowerCase()
  const isV2 = header.startsWith('v2.0 raw')
  const isV3Addressed = header.startsWith('v3.0 hex words addressed')
  const isV3Plain = header.startsWith('v3.0 hex words plain')
  const bodyLines = isV2 || isV3Addressed || isV3Plain ? lines.slice(1) : lines

  if (isV3Addressed) {
    const words = new Array<number>(4096).fill(0)
    let maxAddr = 0
    for (const line of bodyLines) {
      const colonIdx = line.indexOf(':')
      if (colonIdx === -1) continue
      const addr = Number.parseInt(line.slice(0, colonIdx).trim(), 16)
      if (Number.isNaN(addr) || addr < 0 || addr >= 4096) {
        throw new Error(`Dirección inválida en imagen RAM: ${line.slice(0, colonIdx)}`)
      }
      const tokens = line.slice(colonIdx + 1).trim().split(/\s+/).filter(Boolean)
      tokens.forEach((tok, offset) => {
        const val = Number.parseInt(tok, 16)
        if (Number.isNaN(val) || val < 0 || val > 0xffff) {
          throw new Error(`Palabra hexadecimal inválida: ${tok}`)
        }
        if (addr + offset < 4096) {
          words[addr + offset] = val
          maxAddr = Math.max(maxAddr, addr + offset + 1)
        }
      })
    }
    return words.slice(0, Math.max(maxAddr, 1))
  }

  const words: number[] = []
  for (const line of bodyLines) {
    const tokens = line.split(/\s+/).filter(Boolean)
    for (const tok of tokens) {
      if (isV2 && tok.includes('*')) {
        const [countStr, valStr] = tok.split('*')
        const count = Number.parseInt(countStr, 10)
        const val = Number.parseInt(valStr, 16)
        if (Number.isNaN(count) || count <= 0 || Number.isNaN(val) || val < 0 || val > 0xffff) {
          throw new Error(`Entrada RLE inválida en imagen RAM: ${tok}`)
        }
        for (let i = 0; i < count && words.length < 4096; i++) {
          words.push(val)
        }
      } else {
        const val = Number.parseInt(tok, 16)
        if (Number.isNaN(val) || val < 0 || val > 0xffff) {
          throw new Error(`Palabra hexadecimal inválida: ${tok}`)
        }
        if (words.length < 4096) words.push(val)
      }
    }
  }

  if (words.length === 0) {
    throw new Error('No se encontraron palabras hexadecimales válidas en la imagen.')
  }
  return words
}

export function MemoryStackPanel({ state, disabled = false, onLoadHex }: Props) {
  const [query, setQuery] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [loadMenuOpen, setLoadMenuOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'closed' | 'view' | 'edit'>('closed')
  const [draftWords, setDraftWords] = useState<number[]>(() => [...state.memoria])
  const [undoHistory, setUndoHistory] = useState<number[][]>([])
  const [editingAddr, setEditingAddr] = useState<number | null>(null)
  const [editingValue, setEditingValue] = useState('')

  const loadMenuRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loadMenuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (loadMenuRef.current && !loadMenuRef.current.contains(event.target as globalThis.Node)) {
        setLoadMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLoadMenuOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [loadMenuOpen])

  const handleModalUndo = useCallback(() => {
    setUndoHistory((prev) => {
      if (prev.length === 0) return prev
      const previous = prev[prev.length - 1]
      setDraftWords(previous)
      setEditingAddr(null)
      return prev.slice(0, -1)
    })
  }, [])

  useEffect(() => {
    if (modalMode === 'closed') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (modalMode === 'edit' && (event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        handleModalUndo()
      } else if (event.key === 'Escape' && editingAddr === null) {
        setModalMode('closed')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalMode, editingAddr, handleModalUndo])

  const visibleRows = useMemo(() => {
    const q = query.trim().toUpperCase()
    if (!q) return ROWS_256
    return ROWS_256.filter((row) => {
      if (hex(row, 2).includes(q)) return true
      for (let col = 0; col < 16; col++) {
        const addr = row * 16 + col
        const val = state.memoria[addr] ?? 0
        if (hex(addr, 3).includes(q) || hex(val, 4).includes(q)) {
          return true
        }
      }
      return false
    })
  }, [state.memoria, query])

  async function handleImageFile(file?: File) {
    if (!file || !onLoadHex) return
    setLoadMenuOpen(false)
    try {
      const words = parseLogisimRamImage(await file.text())
      await onLoadHex(0, words, 0)
      setStatusMsg(`Imagen cargada en 0000 (${words.length} palabras)`)
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'No se pudo cargar la imagen RAM')
    }
  }

  function openManualModal() {
    setLoadMenuOpen(false)
    setDraftWords([...state.memoria])
    setUndoHistory([])
    setEditingAddr(null)
    setModalMode('edit')
  }

  function startCellEdit(addr: number) {
    setEditingAddr(addr)
    setEditingValue(hex(draftWords[addr] ?? 0, 4))
  }

  function commitCellEdit(addr: number) {
    const cleaned = editingValue.trim()
    const parsed = cleaned === '' ? 0 : Number.parseInt(cleaned, 16)
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 0xffff && parsed !== draftWords[addr]) {
      setUndoHistory((prev) => [...prev.slice(-49), [...draftWords]])
      setDraftWords((prev) => {
        const next = [...prev]
        next[addr] = parsed
        return next
      })
    }
    setEditingAddr(null)
  }

  async function saveManualGrid() {
    if (!onLoadHex) return
    try {
      await onLoadHex(0, draftWords)
      setModalMode('closed')
      setStatusMsg('Memoria actualizada manualmente')
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error al guardar memoria')
    }
  }

  return (
    <section className="panel-card memory-stack-panel">
      <div className="memory-toolbar">
        <span>
          AR <code>{hex(state.ar, 3)}h</code> · PC <code>{hex(state.pc, 3)}h</code> · SP{' '}
          <code>{hex(state.sp, 3)}h</code> · Pila ≥ <code>{hex(state.stack_limit, 3)}h</code>
        </span>
        <div className="memory-toolbar-actions">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filtrar hex"
            aria-label="Filtrar dirección o valor"
          />
          <button
            type="button"
            className="memory-expand-btn"
            title="Ver cuadrícula de memoria en ventana ampliada"
            onClick={() => setModalMode('view')}
          >
            Expandir
          </button>
          {onLoadHex && (
            <div className="load-menu-wrap" ref={loadMenuRef}>
              <input
                ref={imageInputRef}
                type="file"
                accept=".hex,.txt,.mem,.img"
                hidden
                onChange={(event) => {
                  void handleImageFile(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              <button
                type="button"
                disabled={disabled}
                aria-expanded={loadMenuOpen}
                aria-haspopup="menu"
                onClick={() => setLoadMenuOpen((open) => !open)}
              >
                Cargar ▾
              </button>
              {loadMenuOpen && (
                <div className="load-menu-dropdown" role="menu" aria-label="Opciones de carga de memoria">
                  <button
                    type="button"
                    role="menuitem"
                    className="load-menu-item"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    Cargar imagen (0000)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="load-menu-item"
                    onClick={openManualModal}
                  >
                    Manualmente
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {statusMsg && <p className="memory-status-msg">{statusMsg}</p>}

      <div className="memory-grid-wrap memory-panel-grid-wrap" role="region" aria-label="Mapa de memoria 16 por 256">
        <table className="memory-grid-table memory-panel-grid-table">
          <thead>
            <tr>
              <th>Hex</th>
              {COLS.map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={row}>
                <th>{hex(row, 2)}</th>
                {COLS.map((_, col) => {
                  const addr = row * 16 + col
                  const val = state.memoria[addr] ?? 0
                  const isStack = addr >= state.stack_limit
                  const isAr = addr === state.ar
                  const isPc = addr === state.pc
                  const isSp = state.sp !== 0 && addr === state.sp
                  const tags = [
                    `${hex(addr, 3)}h`,
                    isAr ? 'AR' : '',
                    isPc ? 'PC' : '',
                    isSp ? 'SP' : '',
                    isStack ? 'Pila' : '',
                  ].filter(Boolean)
                  return (
                    <td
                      key={col}
                      className={`mem-grid-cell mem-panel-cell ${isStack ? 'stack-zone' : ''} ${isAr ? 'address-current' : ''} ${isPc ? 'pc-current' : ''} ${isSp ? 'sp-current' : ''}`}
                      title={tags.join(' · ')}
                    >
                      {hex(val, 4)}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalMode !== 'closed' && (
        <div
          className="memory-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === 'edit' ? 'Editor manual de memoria' : 'Memoria 4096 × 16 bits'}
        >
          <div className="memory-modal">
            <header className="memory-modal-head">
              <div>
                <strong>
                  {modalMode === 'edit'
                    ? 'Editor manual de memoria (4096 × 16 bits)'
                    : 'Memoria 4096 × 16 bits'}
                </strong>
                {modalMode === 'edit' && (
                  <small>
                    Haz clic en cualquier celda para editar en hexadecimal · Zona verde: pila (≥ {hex(state.stack_limit, 3)}h)
                  </small>
                )}
              </div>
              <div className="memory-modal-head-actions">
                {modalMode === 'view' && onLoadHex && !disabled && (
                  <button type="button" onClick={openManualModal}>
                    Editar manualmente
                  </button>
                )}
                <button type="button" onClick={() => setModalMode('closed')} aria-label="Cerrar ventana">
                  ×
                </button>
              </div>
            </header>
            <div className="memory-grid-wrap">
              <table className="memory-grid-table">
                <thead>
                  <tr>
                    <th aria-label="Fila" />
                    {COLS.map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(modalMode === 'edit' ? ROWS_256 : visibleRows).map((row) => (
                    <tr key={row}>
                      <th>{hex(row, 2)}</th>
                      {COLS.map((_, col) => {
                        const addr = row * 16 + col
                        const isStack = addr >= state.stack_limit
                        const isAr = addr === state.ar
                        const isPc = addr === state.pc
                        const isSp = state.sp !== 0 && addr === state.sp
                        if (modalMode === 'view') {
                          const tags = [
                            `${hex(addr, 3)}h`,
                            isAr ? 'AR' : '',
                            isPc ? 'PC' : '',
                            isSp ? 'SP' : '',
                            isStack ? 'Pila' : '',
                          ].filter(Boolean)
                          return (
                            <td
                              key={col}
                              className={`mem-grid-cell mem-panel-cell ${isStack ? 'stack-zone' : ''} ${isAr ? 'address-current' : ''} ${isPc ? 'pc-current' : ''} ${isSp ? 'sp-current' : ''}`}
                              title={tags.join(' · ')}
                            >
                              {hex(state.memoria[addr] ?? 0, 4)}
                            </td>
                          )
                        }
                        const isEditing = editingAddr === addr
                        return (
                          <td
                            key={col}
                            className={`mem-grid-cell ${isStack ? 'stack-zone' : ''} ${isAr ? 'address-current' : ''}`}
                          >
                            {isEditing ? (
                              <input
                                className="mem-grid-input"
                                value={editingValue}
                                maxLength={4}
                                autoFocus
                                onFocus={(e) => e.currentTarget.select()}
                                onChange={(e) => setEditingValue(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase())}
                                onBlur={() => commitCellEdit(addr)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    commitCellEdit(addr)
                                  } else if (e.key === 'Escape') {
                                    e.stopPropagation()
                                    setEditingAddr(null)
                                  }
                                }}
                              />
                            ) : (
                              <button
                                type="button"
                                className="mem-grid-btn"
                                title={`${hex(addr, 3)}h`}
                                onClick={() => startCellEdit(addr)}
                              >
                                {hex(draftWords[addr] ?? 0, 4)}
                              </button>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="memory-modal-footer">
              {modalMode === 'edit' ? (
                <>
                  <button type="button" onClick={handleModalUndo} disabled={undoHistory.length === 0}>
                    Deshacer (Ctrl+Z)
                  </button>
                  <div className="memory-modal-actions">
                    <button type="button" onClick={() => setModalMode('closed')}>
                      Cancelar
                    </button>
                    <button type="button" className="primary-save-btn" onClick={() => void saveManualGrid()}>
                      Guardar cambios
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span />
                  <button type="button" onClick={() => setModalMode('closed')}>
                    Cerrar
                  </button>
                </>
              )}
            </footer>
          </div>
        </div>
      )}
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:07:34 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:35:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:37:30 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:40:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:40:30 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:42:00 -05:00
