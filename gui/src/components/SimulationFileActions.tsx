import { useRef, useState } from 'react'

type Props = {
  disabled?: boolean
  onReadRon: (contents: string, fileName: string) => Promise<void>
  onWriteRon: () => Promise<string>
  onReadAssembly: (contents: string, fileName: string) => void
  onLoadExample?: (name: '01_suma_basica' | '02_pila_subrutina') => Promise<void>
}

export function SimulationFileActions({
  disabled = false,
  onReadRon,
  onWriteRon,
  onReadAssembly,
  onLoadExample,
}: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function openFile(file?: File) {
    if (!file) return
    if (file.name.endsWith('.asm')) {
      onReadAssembly(await file.text(), file.name)
      setMessage(`Programa cargado: ${file.name}`)
      return
    }
    if (!file.name.endsWith('.ron')) {
      setMessage('Selecciona un archivo .ron o .asm')
      return
    }
    setBusy(true)
    try {
      await onReadRon(await file.text(), file.name)
      setMessage(`Circuito leído: ${file.name}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo leer el archivo')
    } finally {
      setBusy(false)
    }
  }

  async function saveRon() {
    setBusy(true)
    try {
      const text = await onWriteRon()
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'newmand-circuito.ron'
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
      setMessage('Archivo RON exportado')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo exportar el archivo')
    } finally {
      setBusy(false)
    }
  }

  async function loadExample(name: '01_suma_basica' | '02_pila_subrutina') {
    if (!onLoadExample) return
    setBusy(true)
    try {
      await onLoadExample(name)
      setMessage(`Ejemplo cargado: ${name}.ron`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo cargar el ejemplo')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="file-actions">
      <input
        ref={input}
        type="file"
        accept=".ron,.asm"
        hidden
        onChange={(event) => {
          void openFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <button type="button" onClick={() => input.current?.click()} disabled={busy || disabled}>
        Abrir archivo
      </button>
      <button type="button" onClick={() => void saveRon()} disabled={busy}>
        Guardar RON
      </button>
      {onLoadExample && (
        <>
          <button type="button" onClick={() => void loadExample('01_suma_basica')} disabled={busy || disabled}>
            Ej. Suma
          </button>
          <button type="button" onClick={() => void loadExample('02_pila_subrutina')} disabled={busy || disabled}>
            Ej. Pila
          </button>
        </>
      )}
      {message && <output>{message}</output>}
    </div>
  )
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:58:00 -05:00
