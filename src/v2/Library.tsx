import { Pdf } from './Pdf'
import { useEffect, useState } from 'react'
import {
  entry,
  page,
  type Project,
  type Fields,
  type Entry,
} from '../lib/storage'
import { parseCsv, suggestedMapping, columns } from '../lib/screening'
import { download } from '../lib/browser'
import { Form, type Props } from './Desk'

function bib(text: string) {
  const list: Fields[] = []
  for (const block of text.split(/^\s*@\w+\s*\{/m).slice(1)) {
    const data: Fields = {}
    const re = /,\s*(\w+)\s*=\s*([{"0-9])/g
    let m
    while ((m = re.exec(block))) {
      const start = re.lastIndex
      let end = start,
        depth = 1
      if (/\d/.test(m[2])) {
        data[m[1].toLowerCase()] = block.slice(start - 1).match(/^\d+/)![0]
        continue
      }
      for (; end < block.length; end++) {
        const c = block[end]
        if (c === '\\') {
          end++
          continue
        }
        if (m[2] === '"' && c === '"') break
        if (c === '{') depth++
        if (c === '}' && !--depth) break
      }
      if (end >= block.length) throw Error('Campo BibTeX incompleto')
      data[m[1].toLowerCase()] = block.slice(start, end)
      re.lastIndex = end + 1
    }
    list.push(data)
  }
  return list
}
export function parseRefs(text: string, file: string): Fields[] {
  if (/\.csv$/i.test(file)) {
    const [header, ...rows] = parseCsv(text, 50000)
    const map = suggestedMapping(header)
    return rows.map((row) => ({
      ...Object.fromEntries(columns.map(([k]) => [k, row[map[k]] ?? ''])),
      pmid: row[header.findIndex((h) => /^pmid$/i.test(h))] ?? '',
    }))
  }
  if (/\.bib$/i.test(file)) return bib(text)
  const ris = /\.ris$/i.test(file)
  if (!ris && !/\.nbib$/i.test(file)) throw Error('Formato inválido')
  return text
    .trim()
    .split(ris ? /^ER\s*-.*/m : /\r?\n\s*\r?\n/)
    .filter((x) => x.trim())
    .map((block) => {
      const fields: Fields = {}
      let key = ''
      for (const line of block.split(/\r?\n/)) {
        const match = line.match(/^([A-Z0-9]{2,4})\s*-\s*(.*)$/)
        if (match) {
          key = match[1]
          fields[key] = [fields[key], match[2]].filter(Boolean).join('; ')
        } else if (key && line.trim()) fields[key] += ' ' + line.trim()
      }
      return {
        title: fields.TI || fields.T1 || '',
        author: fields.FAU || fields.AU || fields.A1 || '',
        abstract: fields.AB || fields.N2 || '',
        year: (fields.PY || fields.DP || fields.Y1 || '').slice(0, 4),
        doi:
          fields.DO ||
          ((fields.AID || '') + ' ' + (fields.LID || '')).match(
            /10\.\d+\/[^\s;]+/,
          )?.[0] ||
          '',
        pmid: fields.PMID || '',
        journal: fields.JO || fields.JF || fields.JT || fields.T2 || '',
        keywords: fields.KW || fields.MH || fields.OT || '',
        url: fields.UR || '',
      }
    })
}
export function useRows(p: Project, offset = 0, limit = Infinity) {
  const [result, set] = useState<{
    rows: Entry[]
    total: number
    error?: string
    loaded?: boolean
  }>({ rows: [], total: 0 })
  useEffect(() => {
    let active = true
    page(p, offset, limit)
      .then((r) => {
        if (active) set({ ...r, loaded: true })
      })
      .catch(() => {
        if (active)
          set({ rows: [], total: 0, error: 'Erro ao ler referências' })
      })
    return () => {
      active = false
    }
  }, [p.id, p.revision, offset, limit])
  function edit(r: Entry, fields: Fields) {
    const next = { ...r, data: { ...r.data, ...fields } }
    set((old) => ({
      ...old,
      rows: old.rows.map((row) => (row.id === r.id ? next : row)),
    }))
    return next
  }
  return { ...result, edit }
}
export function Library({ p, save }: Props) {
  const [offset, setOffset] = useState(0)
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState<Entry[]>([])
  const [message, setMessage] = useState('')
  const [source, setSource] = useState('')
  const { rows, total, error, edit } = useRows(
    p,
    query ? 0 : offset,
    query ? Infinity : 50,
  )
  const matched = query
    ? rows.filter((r) =>
        [r.title, r.data.tags, r.data.doi, r.data.author]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
      )
    : rows
  const visible = query ? matched.slice(offset, offset + 50) : rows
  async function load(file: File) {
    setPreview([])
    try {
      if (file.size > 25000000) throw Error('Arquivo acima de 25 MB')
      const values: Fields[] = parseRefs(await file.text(), file.name)
      const batch = crypto.randomUUID()
      const accepted = values
        .filter((v) => v.title?.trim())
        .map((v) =>
          entry(p.id, v.title, { ...v, file: file.name, source, batch }),
        )
      setPreview(accepted)
      setMessage(
        values.length +
          ' lidos · ' +
          accepted.length +
          ' aceitos · ' +
          (values.length - accepted.length) +
          ' sem título. Repetições serão mantidas para revisão.',
      )
    } catch (e) {
      setMessage(String(e))
    }
  }
  async function exportRefs(format: string) {
    const data = (await page(p, 0, Infinity)).rows
    const clean = (s = '') => s.replace(/[\r\n{}\\]/g, ' ')
    const text = data
      .map((r) =>
        format === 'ris'
          ? [
              'TY  - JOUR',
              'TI  - ' + clean(r.title),
              'AU  - ' + clean(r.data.author),
              'PY  - ' + clean(r.data.year),
              'DO  - ' + clean(r.data.doi),
              'ER  -',
            ].join('\n')
          : '@article{' +
            clean(r.id) +
            ', title={' +
            clean(r.title) +
            '}, author={' +
            clean(r.data.author) +
            '}, year={' +
            clean(r.data.year) +
            '}, doi={' +
            clean(r.data.doi) +
            '}}',
      )
      .join('\n')
    download(text, 'biblioteca.' + format, 'text/plain')
  }
  return (
    <>
      <div className="panel stack">
        <label>
          Base de origem
          <input value={source} onChange={(e) => setSource(e.target.value)} />
        </label>
        <label>
          Importar CSV, RIS, BibTeX ou NBIB
          <input
            type="file"
            accept=".csv,.ris,.bib,.nbib"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void load(file)
              e.target.value = ''
            }}
          />
        </label>
        <p role="status">{error || message}</p>
        {!!preview.length && (
          <>
            <p>
              {preview
                .slice(0, 3)
                .map((r) => r.title)
                .join(' · ')}
            </p>
            <div className="cluster">
              <button
                className="button primary"
                onClick={() => {
                  void save({ ...p }, preview)
                  setPreview([])
                  setMessage('')
                }}
              >
                Confirmar importação
              </button>
              <button className="button" onClick={() => setPreview([])}>
                Cancelar
              </button>
            </div>
          </>
        )}
      </div>
      <div className="cluster">
        <label>
          Buscar título, autor, DOI ou etiqueta
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOffset(0)
            }}
          />
        </label>
        {['ris', 'bib'].map((f) => (
          <button key={f} className="button" onClick={() => exportRefs(f)}>
            Exportar {f}
          </button>
        ))}
      </div>
      <div className="cluster">
        {query ? matched.length : total} registros · Página {1 + offset / 50}
        <button
          className="button"
          disabled={!offset}
          onClick={() => setOffset(offset - 50)}
        >
          Anterior
        </button>
        <button
          className="button"
          disabled={offset + 50 >= (query ? matched.length : total)}
          onClick={() => setOffset(offset + 50)}
        >
          Próxima
        </button>
      </div>
      {visible.map((r) => (
        <details className="panel" key={r.id}>
          <summary>{r.title}</summary>
          <p>
            {r.data.source} · {r.data.file}
          </p>
          <p>{r.data.abstract}</p>
          <Pdf
            p={p}
            row={r}
            change={(fields) => save({ ...p }, [edit(r, fields)])}
          />
          <Form
            names={['author', 'year', 'doi', 'pmid', 'tags', 'Notas']}
            data={r.data}
            change={(fields) => save({ ...p }, [edit(r, fields)])}
          />
        </details>
      ))}
    </>
  )
}
