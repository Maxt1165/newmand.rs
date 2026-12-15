import { useEffect, useMemo, useRef, useState } from 'react'
import CodeMirror, {
  Decoration,
  EditorState,
  EditorView,
  Prec,
  RangeSetBuilder,
  ViewPlugin,
  keymap,
  type DecorationSet,
  type Extension,
  type ViewUpdate,
} from '@uiw/react-codemirror'
import type { AdvertenciaAsm, EstadisticasAsm, EstandarCaso, ModoEntrada } from '../ipc'

const DIRECTIVES = new Set(['ORG', 'INI', 'HEX', 'DEC', 'END'])
const IRM_INST = new Set(['AND', 'ADD', 'LDA', 'STA', 'BUN', 'BSA', 'ISZ'])
const IRR_INST = new Set([
  'CLA',
  'CLE',
  'CMA',
  'CME',
  'CIR',
  'CIL',
  'INC',
  'SPA',
  'SNA',
  'SZA',
  'SZE',
  'HLT',
])
const IES_INST = new Set(['INP', 'OUT', 'SKI', 'SKO', 'ION', 'IOF'])
const IRS_INST = new Set(['PSH', 'POP', 'RET', 'BSS'])

const directiveMark = Decoration.mark({ class: 'nm-tok-directive' })
const tagMark = Decoration.mark({ class: 'nm-tok-tag' })
const valueMark = Decoration.mark({ class: 'nm-tok-value' })
const irmMark = Decoration.mark({ class: 'nm-tok-irm' })
const irrMark = Decoration.mark({ class: 'nm-tok-irr' })
const iesMark = Decoration.mark({ class: 'nm-tok-ies' })
const irsMark = Decoration.mark({ class: 'nm-tok-irs' })
const commentMark = Decoration.mark({ class: 'nm-tok-comment' })

function buildDecorations(view: EditorView, mode: ModoEntrada): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>()

  for (const { from, to } of view.visibleRanges) {
    let pos = from
    while (pos <= to) {
      const line = view.state.doc.lineAt(pos)
      const text = line.text
      const slashIdx = text.indexOf('/')
      const codePart = slashIdx >= 0 ? text.slice(0, slashIdx) : text

      if (mode === 'hex') {
        const colonIdx = codePart.indexOf(':')
        if (colonIdx >= 0) {
          const dirMatch = codePart.slice(0, colonIdx).match(/[0-9A-Fa-f]{1,3}/)
          if (dirMatch && dirMatch.index !== undefined) {
            const start = line.from + dirMatch.index
            builder.add(start, line.from + colonIdx + 1, tagMark)
          }
          const rest = codePart.slice(colonIdx + 1)
          const valMatch = rest.match(/[0-9A-Fa-f]{1,4}/)
          if (valMatch && valMatch.index !== undefined) {
            const start = line.from + colonIdx + 1 + valMatch.index
            builder.add(start, start + valMatch[0].length, valueMark)
          }
        } else {
          const valMatch = codePart.match(/[0-9A-Fa-f]{1,4}/)
          if (valMatch && valMatch.index !== undefined) {
            const start = line.from + valMatch.index
            builder.add(start, start + valMatch[0].length, valueMark)
          }
        }
      } else {
        let cursor = 0
        const commaIdx = codePart.indexOf(',')
        if (commaIdx >= 0) {
          const beforeComma = codePart.slice(0, commaIdx)
          const trimmedStart = beforeComma.search(/\S/)
          if (trimmedStart >= 0) {
            builder.add(line.from + trimmedStart, line.from + commaIdx + 1, tagMark)
          }
          cursor = commaIdx + 1
        }

        const rest = codePart.slice(cursor)
        const tokenRegex = /\S+/g
        let match: RegExpExecArray | null
        let tokenIndex = 0
        let currentOp = ''

        while ((match = tokenRegex.exec(rest)) !== null) {
          const raw = match[0]
          const upper = raw.toUpperCase()
          const start = line.from + cursor + match.index
          const end = start + raw.length

          if (tokenIndex === 0) {
            currentOp = upper
            if (DIRECTIVES.has(upper)) {
              builder.add(start, end, directiveMark)
            } else if (IRM_INST.has(upper)) {
              builder.add(start, end, irmMark)
            } else if (IRR_INST.has(upper)) {
              builder.add(start, end, irrMark)
            } else if (IES_INST.has(upper)) {
              builder.add(start, end, iesMark)
            } else if (IRS_INST.has(upper)) {
              builder.add(start, end, irsMark)
            }
          } else if (tokenIndex === 1) {
            if (currentOp === 'ORG' || currentOp === 'HEX' || currentOp === 'DEC') {
              builder.add(start, end, valueMark)
            } else if (/^-?[0-9][0-9A-Fa-f]*$/.test(raw)) {
              builder.add(start, end, valueMark)
            } else {
              builder.add(start, end, tagMark)
            }
          } else if (tokenIndex === 2 && upper === 'I') {
            builder.add(start, end, directiveMark)
          }

          tokenIndex += 1
        }
      }

      if (slashIdx >= 0) {
        builder.add(line.from + slashIdx, line.to, commentMark)
      }

      pos = line.to + 1
    }
  }

  return builder.finish()
}

function createSyntaxExtension(mode: ModoEntrada): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet
      constructor(view: EditorView) {
        this.decorations = buildDecorations(view, mode)
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = buildDecorations(update.view, mode)
        }
      }
    },
    { decorations: (v) => v.decorations },
  )
}

const literalTabKeymap = Prec.high(
  keymap.of([
    {
      key: 'Tab',
      run: (view) => {
        view.dispatch(view.state.replaceSelection('\t'))
        return true
      },
    },
  ]),
)

const MIN_FONT_SIZE = 10
const MAX_FONT_SIZE = 24
const DEFAULT_FONT_SIZE = 13

function hex3(value: number): string {
  return (value & 0x0fff).toString(16).toUpperCase().padStart(3, '0')
}

function formatWarning(warning: AdvertenciaAsm): string {
  switch (warning.tipo) {
    case 'colision_memoria':
      return `Línea ${warning.linea}: colisión en 0x${hex3(warning.direccion)} (sobrescribe línea ${warning.linea_previa}).`
    case 'invasion_zona_pila':
      return `Línea ${warning.linea}: escritura en zona de pila 0x${hex3(warning.direccion)} (límite 0x${hex3(warning.stack_limit)}).`
    case 'desbordamiento_memoria':
      return `Línea ${warning.linea}: desbordamiento circular de memoria hacia 0x${hex3(warning.direccion)}.`
    case 'contenido_despues_de_end':
      return `Línea ${warning.linea}: contenido posterior a END ignorado.`
  }
}

type Props = {
  value: string
  onChange: (text: string) => void
  mode: ModoEntrada
  onModeChange: (mode: ModoEntrada) => void
  caseStandard: EstandarCaso
  onCaseStandardChange: (standard: EstandarCaso) => void
  onAssemble?: () => void
  assembleDisabled?: boolean
  busy?: boolean
  errorMessage?: string
  warnings?: AdvertenciaAsm[]
  stats?: EstadisticasAsm
  symbols?: Record<string, number>
  theme?: 'light' | 'dark'
}

export function AssemblyEditor({
  value,
  onChange,
  mode,
  onModeChange,
  caseStandard,
  onCaseStandardChange,
  onAssemble,
  assembleDisabled = false,
  busy = false,
  errorMessage,
  warnings = [],
  stats = { irm: 0, irr: 0, ies: 0, irs: 0 },
  symbols = {},
  theme = 'dark',
}: Props) {
  const [showSymbols, setShowSymbols] = useState(false)
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE)
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 })
  const editorViewRef = useRef<EditorView | null>(null)

  useEffect(() => {
    const view = editorViewRef.current
    if (!view) return
    const frame = window.requestAnimationFrame(() => view.requestMeasure())
    return () => window.cancelAnimationFrame(frame)
  }, [fontSize])

  const extensions = useMemo(
    () => [EditorState.tabSize.of(8), literalTabKeymap, createSyntaxExtension(mode)],
    [mode],
  )
  const symbolEntries = useMemo(() => Object.entries(symbols), [symbols])

  function handleUpdate(viewUpdate: ViewUpdate) {
    if (!viewUpdate.selectionSet && !viewUpdate.docChanged) return
    const head = viewUpdate.state.selection.main.head
    const lineObj = viewUpdate.state.doc.lineAt(head)
    const nextLine = lineObj.number
    const nextCol = head - lineObj.from + 1
    setCursorPos((prev) =>
      prev.line === nextLine && prev.col === nextCol ? prev : { line: nextLine, col: nextCol },
    )
  }

  function zoomBy(delta: number) {
    setFontSize((current) => Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, current + delta)))
  }

  return (
    <section className="assembly-editor">
      <div className="editor-config-bar" aria-label="Configuración del editor">
        <div className="editor-config-group">
          <span>Modo</span>
          <div className="editor-segmented" role="group" aria-label="Modo de entrada">
            <button
              type="button"
              className={mode === 'asm' ? 'is-active' : ''}
              onClick={() => onModeChange('asm')}
            >
              ASM
            </button>
            <button
              type="button"
              className={mode === 'hex' ? 'is-active' : ''}
              onClick={() => onModeChange('hex')}
            >
              HEX
            </button>
          </div>
        </div>

        <div className="editor-config-group">
          <span>Formato</span>
          <div className="editor-segmented" role="group" aria-label="Estándar de capitalización">
            <button
              type="button"
              className={caseStandard === 'mayusculas' ? 'is-active' : ''}
              onClick={() => onCaseStandardChange('mayusculas')}
            >
              MAYÚS
            </button>
            <button
              type="button"
              className={caseStandard === 'minusculas' ? 'is-active' : ''}
              onClick={() => onCaseStandardChange('minusculas')}
            >
              minús
            </button>
          </div>
        </div>

        <div className="editor-config-group">
          <span
            className="editor-zoom-label"
            title="Clic para restablecer zoom"
            onClick={() => setFontSize(DEFAULT_FONT_SIZE)}
          >
            Zoom
          </span>
          <div className="editor-segmented" role="group" aria-label="Zoom del editor">
            <button
              type="button"
              title="Aumentar zoom"
              onClick={() => zoomBy(1)}
              disabled={fontSize >= MAX_FONT_SIZE}
            >
              +
            </button>
            <button
              type="button"
              title="Reducir zoom"
              onClick={() => zoomBy(-1)}
              disabled={fontSize <= MIN_FONT_SIZE}
            >
              −
            </button>
          </div>
        </div>

        <button
          type="button"
          className={`editor-symbols-toggle ${showSymbols ? 'is-open' : ''}`}
          onClick={() => setShowSymbols((open) => !open)}
          title="Mostrar u ocultar tabla de símbolos (TAG / DIR)"
        >
          S({symbolEntries.length})
        </button>
      </div>

      <div
        className="assembly-editor-workspace"
        style={{ ['--editor-font-size' as string]: `${fontSize}px` }}
        onWheel={(event) => {
          if (event.ctrlKey) {
            event.preventDefault()
            zoomBy(event.deltaY < 0 ? 1 : -1)
          }
        }}
      >
        <div className="assembly-editor-body">
          <CodeMirror
            value={value}
            height="100%"
            extensions={extensions}
            indentWithTab={false}
            onCreateEditor={(view) => {
              editorViewRef.current = view
            }}
            onChange={onChange}
            onUpdate={handleUpdate}
            theme={theme}
            basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true }}
          />

          <button
            type="button"
            className="editor-assemble-fab"
            onClick={onAssemble}
            disabled={busy || assembleDisabled}
            aria-label="Ensamblar"
            title="Ensamblar y cargar en memoria"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5.5 5.5 0 0 1-7.4 7.4l-6.6 6.6a2.1 2.1 0 0 1-3-3l6.6-6.6a5.5 5.5 0 0 1 7.4-7.4z" />
            </svg>
          </button>
        </div>

        {showSymbols && (
          <aside className="editor-symbols-sidebar" aria-label="Tabla de etiquetas y direcciones">
            <table className="editor-symbols-table">
              <thead>
                <tr>
                  <th>TAG</th>
                  <th>DIR</th>
                </tr>
              </thead>
              <tbody>
                {symbolEntries.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="editor-symbols-empty">
                      Sin etiquetas
                    </td>
                  </tr>
                ) : (
                  symbolEntries.map(([tag, dir]) => (
                    <tr key={tag}>
                      <td className="editor-symbol-tag">{tag}</td>
                      <td className="editor-symbol-dir">{hex3(dir)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </aside>
        )}
      </div>

      {errorMessage && (
        <div className="editor-diagnostics is-error" role="alert">
          <p>{errorMessage}</p>
        </div>
      )}

      {!errorMessage && warnings.length > 0 && (
        <div className="editor-footer-panel">
          <ul className="editor-diagnostics is-warn" aria-label="Advertencias de ensamblado">
            {warnings.map((warning, idx) => (
              <li key={`${warning.tipo}-${warning.linea}-${idx}`}>{formatWarning(warning)}</li>
            ))}
          </ul>
        </div>
      )}

      <footer className="editor-statusbar" aria-label="Estadísticas y posición del cursor">
        <div className="editor-stats-row">
          <span>IRM: {stats.irm}</span>
          <span>IRR: {stats.irr}</span>
          <span>IES: {stats.ies}</span>
          <span>IRS: {stats.irs}</span>
        </div>
        <span className="editor-cursor-pos">
          Ln {cursorPos.line}, Col {cursorPos.col}
        </span>
      </footer>
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:10:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:25:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 15:52:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 16:12:00 -05:00
