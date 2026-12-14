import { useRef, useState } from 'react'

type Props = {
  onReadRon: (contents: string, fileName: string) => Promise<void>
  onWriteRon: () => Promise<string>
  onReadAssembly: (contents: string, fileName: string) => void
}

export function SimulationFileActions({ onReadRon, onWriteRon, onReadAssembly }: Props) {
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
      URL.revokeObjectURL(url)
      setMessage('Archivo RON exportado')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo exportar el archivo')
    } finally {
      setBusy(false)
    }
  }

  return <div className="file-actions">
    <input ref={input} type="file" accept=".ron,.asm" hidden onChange={(event) => void openFile(event.target.files?.[0])} />
    <button type="button" onClick={() => input.current?.click()} disabled={busy}>Abrir archivo</button>
    <button type="button" onClick={() => void saveRon()} disabled={busy}>Guardar RON</button>
    {message && <output>{message}</output>}
  </div>
}
