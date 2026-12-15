import { useMemo, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { StreamLanguage } from '@codemirror/language'
import type { AdvertenciaAsm, EstandarCaso, ModoEntrada } from '../ipc'

const asmParser = StreamLanguage.define({
  token(stream) {
    if (stream.sol()) {
      stream.eatSpace()
      if (stream.match(/[A-Za-z][A-Za-z0-9]{0,2},/)) return 'definition'
    }
    if (stream.match(/\/.*$/)) return 'comment'
    if (
      stream.match(
        /\b(ORG|INI|HEX|DEC|END|AND|ADD|LDA|STA|BUN|BSA|ISZ|CLA|CLE|CMA|CME|CIR|CIL|INC|SPA|SNA|SZA|SZE|HLT|INP|OUT|SKI|SKO|ION|IOF|PSH|POP|RET|BSS)\b/i,
      )
    ) {
      return 'keyword'
    }
    if (stream.match(/\bI\b/i)) return 'atom'
    if (stream.match(/-?\b[0-9A-F]{1,5}\b/i)) return 'number'
    stream.next()
    return null
  },
})

const hexParser = StreamLanguage.define({
  token(stream) {
    if (stream.match(/\/.*$/)) return 'comment'
    if (stream.sol()) {
      stream.eatSpace()
      if (stream.match(/[0-9A-F]{1,3}:/i)) return 'definition'
    }
    if (stream.match(/\b[0-9A-F]{1,4}\b/i)) return 'number'
    stream.next()
    return null
  },
})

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
  onStepInstruction?: () => void
  stepDisabled?: boolean
  assembleDisabled?: boolean
  busy?: boolean
  errorMessage?: string
  statusMessage?: string
  warnings?: AdvertenciaAsm[]
  symbols?: Record<string, number>
  activeLine?: number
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
  onStepInstruction,
  stepDisabled = false,
  assembleDisabled = false,
  busy = false,
  errorMessage,
  statusMessage,
  warnings = [],
  symbols = {},
  activeLine,
  theme = 'dark',
}: Props) {
  const [showSymbols, setShowSymbols] = useState(false)
  const extensions = useMemo(() => [mode === 'hex' ? hexParser : asmParser], [mode])
  const symbolEntries = useMemo(() => Object.entries(symbols), [symbols])

  return (
    <section className="assembly-editor">
      <header className="editor-heading">
        <div>
          <small>EDITOR · {mode.toUpperCase()}</small>
          <h2>{mode === 'hex' ? 'Código hexadecimal' : 'Programa ensamblador'}</h2>
        </div>
        <div className="editor-heading-actions">
          {onStepInstruction && (
            <button type="button" onClick={onStepInstruction} disabled={busy || stepDisabled}>
              Instrucción
            </button>
          )}
          <button
            type="button"
            className="editor-primary-btn"
            onClick={onAssemble}
            disabled={busy || assembleDisabled}
          >
            Ensamblar
          </button>
        </div>
      </header>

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

        {activeLine !== undefined && (
          <span className="editor-pc-pill" title="Línea correspondiente al PC actual">
            PC → L{activeLine}
          </span>
        )}

        {symbolEntries.length > 0 && (
          <button
            type="button"
            className={`editor-symbols-toggle ${showSymbols ? 'is-open' : ''}`}
            onClick={() => setShowSymbols((open) => !open)}
          >
            Símbolos ({symbolEntries.length})
          </button>
        )}
      </div>

      {showSymbols && symbolEntries.length > 0 && (
        <div className="editor-symbols-panel" aria-label="Tabla de símbolos">
          {symbolEntries.map(([name, addr]) => (
            <span key={name} className="editor-symbol-chip">
              <b>{name}</b>
              <code>{hex3(addr)}</code>
            </span>
          ))}
        </div>
      )}

      <div className="assembly-editor-body">
        <CodeMirror
          value={value}
          height="100%"
          extensions={extensions}
          onChange={onChange}
          theme={theme}
          basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true }}
        />
      </div>

      {errorMessage && (
        <div className="editor-diagnostics is-error" role="alert">
          <p>{errorMessage}</p>
        </div>
      )}

      {!errorMessage && (statusMessage || warnings.length > 0) && (
        <div className="editor-footer-panel">
          {statusMessage && <p className="editor-status-ok">{statusMessage}</p>}
          {warnings.length > 0 && (
            <ul className="editor-diagnostics is-warn" aria-label="Advertencias de ensamblado">
              {warnings.map((warning, idx) => (
                <li key={`${warning.tipo}-${warning.linea}-${idx}`}>{formatWarning(warning)}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:10:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:25:00 -05:00
