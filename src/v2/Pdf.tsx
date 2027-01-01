import { useState, useRef, useEffect } from 'react'
import {
  attachment,
  type Entry,
  type Project,
  type Fields,
} from '../lib/storage'
export function Pdf({
  p,
  row,
  change,
}: {
  p: Project
  row: Entry
  change: (f: Fields) => void
}) {
  const [blob, set] = useState<Blob>()
  const [number, go] = useState(1)
  const [pages, total] = useState(0)
  const [query, filter] = useState('')
  const [error, warn] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  async function open(file?: File | null) {
    warn('')
    try {
      if (file && navigator.storage?.estimate) {
        const { usage, quota } = await navigator.storage.estimate()
        if (
          quota !== undefined &&
          usage !== undefined &&
          quota - usage < file.size
        ) {
          warn('Quota do IndexedDB insuficiente para este PDF.')
          return
        }
      }
      const next = await attachment(p, row, file)
      set(next)
      go(1)
      if (!next && file === undefined)
        warn('Nenhum PDF anexado a este registro.')
    } catch {
      warn('Verifique o PDF, o limite de 25 MB e a quota do navegador.')
    }
  }
  useEffect(() => {
    if (!blob) return
    let active = true
    let close = () => {}
    async function render(file: Blob) {
      const [pdf, worker, data] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        file.arrayBuffer(),
      ])
      if (!active) return
      pdf.GlobalWorkerOptions.workerSrc = worker.default
      const task = pdf.getDocument({
        data,
        disableFontFace: true,
        useWorkerFetch: false,
        enableXfa: false,
        maxImageSize: 16000000,
      })
      close = () => {
        void task.destroy()
      }
      const doc = await task.promise
      if (!active) return
      total(doc.numPages)
      const page = await doc.getPage(number)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({
        scale: 1600 / Math.max(base.width, base.height),
      })
      if (!active || !canvas.current) return
      const target = document.createElement('canvas')
      target.width = viewport.width
      target.height = viewport.height
      await page.render({ canvas: target, viewport }).promise
      if (active && canvas.current) {
        canvas.current.width = target.width
        canvas.current.height = target.height
        canvas.current.getContext('2d')?.drawImage(target, 0, 0)
      }
    }
    render(blob).catch(() => {
      if (active)
        warn(
          'Não foi possível renderizar este PDF. Remova ou substitua o anexo.',
        )
    })
    return () => {
      active = false
      close()
    }
  }, [blob, number])
  const prefix = 'Nota PDF · '
  return (
    <details>
      <summary>PDF e notas locais</summary>
      <p>
        Somente arquivos autorizados. Ficam neste navegador, consomem quota do
        IndexedDB e não são enviados nem incluídos no backup.
      </p>
      <label>
        Anexar ou substituir PDF (25 MB)
        <input
          type="file"
          accept="application/pdf"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f && confirm('Salvar PDF local e substituir eventual anexo?'))
              void open(f)
          }}
        />
      </label>
      <button className="button" onClick={() => open()}>
        Consultar anexo
      </button>
      {error && <p role="alert">{error}</p>}
      {blob && (
        <>
          <div className="cluster">
            <button
              className="button"
              disabled={number <= 1}
              onClick={() => go(number - 1)}
            >
              Página anterior
            </button>
            {number} / {pages}
            <button
              className="button"
              disabled={number >= pages}
              onClick={() => go(number + 1)}
            >
              Próxima página
            </button>
            <button
              className="button"
              onClick={() => {
                if (confirm('Remover PDF e manter notas?')) void open(null)
              }}
            >
              Remover PDF
            </button>
          </div>
          <button className="button" onClick={() => set(undefined)}>
            Fechar PDF
          </button>
          <canvas key={number} ref={canvas} style={{ maxWidth: '100%' }} />
          <label>
            Nota da página {number}
            <textarea
              value={row.data[prefix + number] || ''}
              onChange={(e) => change({ [prefix + number]: e.target.value })}
            />
          </label>
        </>
      )}
      <label>
        Filtrar notas
        <input value={query} onChange={(e) => filter(e.target.value)} />
      </label>
      {Object.entries(row.data)
        .filter(([k, v]) => k.startsWith(prefix) && v && v.includes(query))
        .map(([k, v]) => (
          <p key={k}>
            {k} · {v}
          </p>
        ))}
    </details>
  )
}
