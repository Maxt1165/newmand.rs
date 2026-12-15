import { useMemo } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { StreamLanguage } from '@codemirror/language'

const asmParser = StreamLanguage.define({
  token(stream) {
    if (stream.sol()) {
      stream.eatSpace()
      if (stream.match(/[A-Za-z]{1,3},/)) return 'definition'
    }
    if (stream.match(/\/.*$/)) return 'comment'
    if (
      stream.match(
        /\b(ORG|HEX|DEC|END|AND|ADD|LDA|STA|BUN|BSA|ISZ|CLA|CLE|CMA|CME|CIR|CIL|INC|SPA|SNA|SZA|SZE|HLT|INP|OUT|SKI|SKO|ION|IOF|PSH|POP|RET|BSS)\b/i,
      )
    ) {
      return 'keyword'
    }
    if (stream.match(/\b[0-9A-F]{1,4}\b/i)) return 'number'
    stream.next()
    return null
  },
})

type Props = {
  value: string
  onChange: (text: string) => void
  onAssemble?: () => void
  onStepInstruction?: () => void
  stepDisabled?: boolean
  busy?: boolean
  errorMessage?: string
  theme?: 'light' | 'dark'
}

export function AssemblyEditor({
  value,
  onChange,
  onAssemble,
  onStepInstruction,
  stepDisabled = false,
  busy = false,
  errorMessage,
  theme = 'dark',
}: Props) {
  const extensions = useMemo(() => [asmParser], [])
  return (
    <section className="assembly-editor">
      <header className="editor-heading">
        <div>
          <small>EDITOR</small>
          <h2>Programa ensamblador</h2>
        </div>
        <div className="editor-heading-actions">
          {onStepInstruction && (
            <button type="button" onClick={onStepInstruction} disabled={busy || stepDisabled}>
              Instrucción
            </button>
          )}
          <button type="button" onClick={onAssemble} disabled={busy}>
            Ensamblar
          </button>
        </div>
      </header>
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
        <p className="editor-message editor-error" role="alert">
          {errorMessage}
        </p>
      )}
    </section>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 15:10:00 -05:00
