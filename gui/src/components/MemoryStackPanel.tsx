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

function buildMarkerBorderBg(colors: string[]): string | undefined {
  if (colors.length === 0) return undefined
  if (colors.length === 1) return colors[0]
  if (colors.length === 2) {
    return `linear-gradient(90deg, ${colors[0]} 0% 50%, ${colors[1]} 50% 100%)`
  }
  if (colors.length === 3) {
    return `conic-gradient(from -90deg, ${colors[0]} 0deg 120deg, ${colors[1]} 120deg 240deg, ${colors[2]} 240deg 360deg)`
  }
  return `conic-gradient(from -90deg, ${colors[0]} 0deg 90deg, ${colors[1]} 90deg 180deg, ${colors[2]} 180deg 270deg, ${colors[3]} 270deg 360deg)`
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

function parseManualSequence(startAddrRaw: string, valuesRaw: string): {
  startAddr: number
  words: number[]
} {
  const cleanedAddr = startAddrRaw.trim().replace(/^0x/i, '').replace(/h$/i, '')
  if (!/^[0-9a-fA-F]{1,3}$/.test(cleanedAddr)) {
    throw new Error('La dirección inicial debe ser hexadecimal entre 000 y FFF.')
  }
  const startAddr = Number.parseInt(cleanedAddr, 16)
  if (startAddr < 0 || startAddr > 0xfff) {
    throw new Error('La dirección inicial está fuera del rango 000..FFF.')
  }

  const tokens = valuesRaw
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) {
    throw new Error('Ingresa al menos un valor hexadecimal separado por espacios o saltos de línea.')
  }

  const words: number[] = []
  for (const tok of tokens) {
    const cleaned = tok.replace(/^0x/i, '').replace(/h$/i, '')
    if (!/^[0-9a-fA-F]{1,4}$/.test(cleaned)) {
      throw new Error(`Valor hexadecimal inválido: "${tok}" (esperado 0000..FFFF).`)
    }
    words.push(Number.parseInt(cleaned, 16))
  }

  if (startAddr + words.length > 4096) {
    throw new Error(
      `La secuencia excede la memoria disponible (máximo ${4096 - startAddr} palabras desde ${hex(startAddr, 3)}h).`,
    )
  }

  return { startAddr, words }
}

export function MemoryStackPanel({ state, disabled = false, onLoadHex }: Props) {
  const [query, setQuery] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [loadMenuOpen, setLoadMenuOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'closed' | 'view' | 'manual'>('closed')
  const [editingAddr, setEditingAddr] = useState<number | null>(null)
  const [editingValue, setEditingValue] = useState('')
  const [undoStack, setUndoStack] = useState<Array<{ addr: number; prevValue: number }>>([])
  const [manualAddr, setManualAddr] = useState('000')
  const [manualInput, setManualInput] = useState('')
  const [manualError, setManualError] = useState('')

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

  const handleUndoCell = useCallback(async () => {
    if (disabled || !onLoadHex || undoStack.length === 0) return
    const last = undoStack[undoStack.length - 1]
    setUndoStack((prev) => prev.slice(0, -1))
    try {
      await onLoadHex(last.addr, [last.prevValue])
      setStatusMsg(`Deshecho: ${hex(last.addr, 3)}h ← ${hex(last.prevValue, 4)}`)
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'No se pudo deshacer el cambio')
    }
  }, [disabled, onLoadHex, undoStack])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (modalMode !== 'closed' && event.key === 'Escape' && editingAddr === null) {
        setModalMode('closed')
        return
      }
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        event.key.toLowerCase() === 'z' &&
        editingAddr === null &&
        modalMode !== 'manual' &&
        undoStack.length > 0
      ) {
        const target = event.target as HTMLElement | null
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable ||
            target.closest('.cm-editor'))
        ) {
          return
        }
        event.preventDefault()
        void handleUndoCell()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalMode, editingAddr, undoStack.length, handleUndoCell])

  const normalizedQuery = useMemo(
    () => query.trim().toUpperCase().replace(/^0X/, '').replace(/H$/, ''),
    [query],
  )

  const highlightedAddr = useMemo(() => {
    if (!/^[0-9A-F]{3}$/.test(normalizedQuery)) return null
    return Number.parseInt(normalizedQuery, 16)
  }, [normalizedQuery])

  const rowQuery = /^[0-9A-F]{1,2}$/.test(normalizedQuery) ? normalizedQuery : null

  useEffect(() => {
    if (highlightedAddr === null) return
    document
      .querySelector(`[data-mem-addr="${hex(highlightedAddr, 3)}"]`)
      ?.scrollIntoView({ block: 'center', inline: 'center' })
  }, [highlightedAddr])

  const visibleRows = useMemo(() => {
    const q = normalizedQuery
    if (!q) return ROWS_256
    if (q.length === 1 && rowQuery) {
      return ROWS_256.filter((row) => hex(row, 2).startsWith(q))
    }
    if (q.length === 2 && rowQuery) {
      return ROWS_256.filter((row) => hex(row, 2) === q)
    }
    if (q.length === 3 && highlightedAddr !== null) {
      const row = Math.floor(highlightedAddr / 16)
      return ROWS_256.filter((candidate) => candidate === row)
    }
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
  }, [state.memoria, normalizedQuery, rowQuery, highlightedAddr])

  const manualPreview = useMemo(() => {
    if (!manualInput.trim()) return null
    try {
      return { ok: true as const, ...parseManualSequence(manualAddr, manualInput) }
    } catch (err) {
      return { ok: false as const, message: err instanceof Error ? err.message : 'Entrada inválida' }
    }
  }, [manualAddr, manualInput])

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
    setManualError('')
    setModalMode('manual')
  }

  async function submitManualLoad() {
    if (!onLoadHex) return
    try {
      const { startAddr, words } = parseManualSequence(manualAddr, manualInput)
      await onLoadHex(startAddr, words)
      setModalMode('closed')
      setManualError('')
      setManualInput('')
      setStatusMsg(`${words.length} palabra(s) cargada(s) desde ${hex(startAddr, 3)}h`)
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'No se pudieron cargar los valores')
    }
  }

  function startInlineEdit(addr: number) {
    if (disabled || !onLoadHex) return
    setEditingAddr(addr)
    setEditingValue(hex(state.memoria[addr] ?? 0, 4))
  }

  async function commitInlineEdit(addr: number) {
    const cleaned = editingValue.trim()
    const parsed = cleaned === '' ? 0 : Number.parseInt(cleaned, 16)
    const prevValue = state.memoria[addr] ?? 0
    setEditingAddr(null)
    if (disabled || !onLoadHex || Number.isNaN(parsed) || parsed < 0 || parsed > 0xffff || parsed === prevValue) {
      return
    }
    try {
      setUndoStack((prev) => [...prev.slice(-49), { addr, prevValue }])
      await onLoadHex(addr, [parsed])
      setStatusMsg(`${hex(addr, 3)}h ← ${hex(parsed, 4)}`)
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error al actualizar la dirección')
    }
  }

  function renderMemoryTable(expanded: boolean) {
    return (
      <table className={`memory-grid-table ${expanded ? '' : 'memory-panel-grid-table'}`}>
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
            <tr key={row} className={rowQuery && hex(row, 2).startsWith(rowQuery) ? 'query-row' : ''}>
              <th>{hex(row, 2)}</th>
              {COLS.map((_, col) => {
                const addr = row * 16 + col
                const val = state.memoria[addr] ?? 0
                const isStack = addr >= state.stack_limit
                const isAr = addr === state.ar
                const isPc = addr === state.pc
                const isSp = state.sp !== 0 && addr === state.sp
                const isLimit = addr === state.stack_limit
                const isQueryHit = highlightedAddr === addr

                const borderColors: string[] = []
                if (isAr) borderColors.push('var(--nm-mem-ar)')
                if (isPc) borderColors.push('var(--nm-mem-pc)')
                if (isSp) borderColors.push('var(--nm-mem-sp)')
                if (isLimit) borderColors.push('var(--nm-mem-limit)')

                const markerBg = buildMarkerBorderBg(borderColors)
                const isEditing = editingAddr === addr
                const tags = [
                  `${hex(addr, 3)}h`,
                  isAr ? 'AR' : '',
                  isPc ? 'PC' : '',
                  isSp ? 'SP' : '',
                  isLimit ? 'Límite pila' : '',
                  isStack ? 'Zona pila' : '',
                  isQueryHit ? 'Coincidencia de búsqueda' : '',
                  !disabled && onLoadHex ? 'Doble clic para editar' : '',
                ].filter(Boolean)

                return (
                  <td
                    key={col}
                    data-mem-addr={hex(addr, 3)}
                    className={`mem-grid-cell ${isStack ? 'stack-zone' : ''} ${markerBg ? 'has-marker' : ''} ${isQueryHit ? 'query-hit' : ''}`}
                    style={markerBg ? { background: markerBg } : undefined}
                    title={tags.join(' · ')}
                    onDoubleClick={() => startInlineEdit(addr)}
                  >
                    <div className="mem-cell-inner">
                      {isEditing ? (
                        <input
                          className="mem-grid-input"
                          value={editingValue}
                          maxLength={4}
                          autoFocus
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => setEditingValue(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase())}
                          onBlur={() => void commitInlineEdit(addr)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              void commitInlineEdit(addr)
                            } else if (e.key === 'Escape') {
                              e.stopPropagation()
                              setEditingAddr(null)
                            }
                          }}
                        />
                      ) : (
                        <span className="mem-cell-value">{hex(val, 4)}</span>
                      )}
                    </div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  return (
    <section className="panel-card memory-stack-panel">
      <div className="memory-toolbar">
        <div className="memory-legend">
          <span className="mem-badge mem-badge-ar">
            AR <code>{hex(state.ar, 3)}h</code>
          </span>
          <span className="mem-badge mem-badge-pc">
            PC <code>{hex(state.pc, 3)}h</code>
          </span>
          <span className="mem-badge mem-badge-sp">
            SP <code>{hex(state.sp, 3)}h</code>
          </span>
          <span className="mem-badge mem-badge-limit">
            Límite <code>{hex(state.stack_limit, 3)}h</code>
          </span>
        </div>
        <div className="memory-toolbar-actions">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filtrar hex (1-3 dígitos)"
            aria-label="Filtrar dirección hexadecimal"
            title="1-2 dígitos: filtra filas. 3 dígitos: va a la dirección exacta."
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
        {renderMemoryTable(false)}
      </div>

      {modalMode === 'view' && (
        <div
          className="memory-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Memoria 4096 × 16 bits"
        >
          <div className="memory-modal">
            <header className="memory-modal-head">
              <div>
                <strong>Memoria 4096 × 16 bits</strong>
                <small>Doble clic sobre cualquier celda para editar en hexadecimal</small>
              </div>
              <div className="memory-modal-head-actions">
                {onLoadHex && !disabled && (
                  <button type="button" onClick={openManualModal}>
                    Cargar manualmente
                  </button>
                )}
                <button type="button" onClick={() => setModalMode('closed')} aria-label="Cerrar ventana">
                  ×
                </button>
              </div>
            </header>
            <div className="memory-grid-wrap">{renderMemoryTable(true)}</div>
            <footer className="memory-modal-footer">
              <button type="button" onClick={() => void handleUndoCell()} disabled={undoStack.length === 0}>
                Deshacer (Ctrl+Z)
              </button>
              <button type="button" onClick={() => setModalMode('closed')}>
                Cerrar
              </button>
            </footer>
          </div>
        </div>
      )}

      {modalMode === 'manual' && (
        <div
          className="memory-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Cargar valores manualmente en memoria"
        >
          <div className="memory-modal memory-manual-modal">
            <header className="memory-modal-head">
              <div>
                <strong>Cargar memoria manualmente</strong>
              </div>
              <button type="button" onClick={() => setModalMode('closed')} aria-label="Cerrar ventana">
                ×
              </button>
            </header>
            <div className="manual-load-body">
              <label className="manual-field">
                <span>Dirección inicial (hex 000–FFF)</span>
                <input
                  type="text"
                  maxLength={3}
                  value={manualAddr}
                  onChange={(e) => {
                    setManualAddr(e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase())
                    setManualError('')
                  }}
                  placeholder="000"
                />
              </label>
              <label className="manual-field">
                <span>Valores Hexadecimales</span>
                <textarea
                  rows={6}
                  value={manualInput}
                  onChange={(e) => {
                    setManualInput(e.target.value)
                    setManualError('')
                  }}
                  placeholder={'2010 1011 3012\n7001'}
                />
              </label>
              {manualPreview && manualPreview.ok && (
                <p className="manual-preview-ok">
                  Se escribirán {manualPreview.words.length} palabra(s):{' '}
                  <code>{hex(manualPreview.startAddr, 3)}h</code> –{' '}
                  <code>{hex(manualPreview.startAddr + manualPreview.words.length - 1, 3)}h</code>
                </p>
              )}
              {(manualError || (manualPreview && !manualPreview.ok)) && (
                <p className="manual-preview-err" role="alert">
                  {manualError || (!manualPreview?.ok ? manualPreview?.message : '')}
                </p>
              )}
            </div>
            <footer className="memory-modal-footer">
              <span />
              <div className="memory-modal-actions">
                <button type="button" onClick={() => setModalMode('closed')}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="primary-save-btn"
                  disabled={!manualPreview?.ok}
                  onClick={() => void submitManualLoad()}
                >
                  Cargar en memoria
                </button>
              </div>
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
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 14:00:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 14:18:00 -05:00
// Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:30:12 -05:00
