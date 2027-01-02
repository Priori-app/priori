import { useState } from 'react'
import { snapshot, type Entry } from '../lib/storage'
import { type Props } from './Desk'
import { useRows } from './Library'
const normalize = (s = '') =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim()
const doi = (s = '') =>
  s
    .trim()
    .toLowerCase()
    .replace(/^(https?:\/\/(dx\.)?doi.org\/|doi:\s*)/, '')
export function candidates(rows: Entry[]) {
  const index = new Map<string, Entry>()
  const found = []
  for (const row of rows) {
    if (row.data.duplicate) continue
    const title = normalize(row.title)
    const tokens = new Set(title.split(' '))
    const id = doi(row.data.doi)
    const pmid = row.data.pmid?.replace(/^PMID:?\s*/i, '').trim()
    const keys = [
      id && 'DOI:' + id,
      pmid && 'PMID:' + pmid,
      title && 'Título:' + title,
      row.data.year && 'Bloco:' + title.slice(0, 24) + row.data.year,
    ]
    for (const key of keys) {
      if (!key) continue
      const first = index.get(key)
      if (!first) {
        index.set(key, row)
        continue
      }
      const other = new Set(normalize(first.title).split(' '))
      const score = Math.round(
        (100 * [...tokens].filter((t) => other.has(t)).length) /
          new Set([...tokens, ...other]).size,
      )
      if (key.startsWith('Bloco') && score < 80) continue
      if (row.study !== first.study && row.data.reviewed !== first.id)
        found.push({ first, row, reason: key.split(':')[0], score })
      break
    }
  }
  return found
}
export function Duplicates({ p, save }: Props) {
  const { rows, error, loaded } = useRows(p)
  const [index, setIndex] = useState(0)
  const pairs = candidates(rows)
  const pair = pairs[index] ?? pairs[0]
  const previous = p.history.filter((v) => v.section === 'Duplicatas').at(-1)
  function decide(action: string) {
    const { first, row } = pair
    const next = { ...row, data: { ...row.data } }
    if (action === 'Duplicata') next.data.duplicate = first.id
    if (action === 'Mesmo estudo') next.study = first.study
    if (action === 'Distintos') next.data.reviewed = first.id
    void save(
      snapshot(p, 'Duplicatas', {
        action,
        first: first.id,
        row: row.id,
        study: row.study,
        reviewed: row.data.reviewed ?? '',
      }),
      [next],
    )
  }
  return (
    <>
      <p>
        {error
          ? error
          : !loaded
            ? 'Carregando referências…'
            : pairs.length +
              ' pares candidatos. Similaridade de títulos por Jaccard. Confira identificadores antes de decidir.'}
      </p>
      {pair && (
        <>
          <p>
            {pair.reason} · {pair.score}%
          </p>
          <div className="field-grid">
            {[pair.first, pair.row].map((r) => (
              <article className="panel stack" key={r.id}>
                <h3>{r.title}</h3>
                <dl className="field-grid">
                  {[
                    ['Autores', r.data.author],
                    ['Ano', r.data.year],
                    ['DOI', r.data.doi],
                    ['PMID', r.data.pmid],
                    ['Origem', r.data.source || r.data.file],
                  ].map(([name, value]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{value || '—'}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
          <div className="cluster">
            <button className="button" onClick={() => decide('Duplicata')}>
              Manter primeiro e retirar duplicata
            </button>
            <button className="button" onClick={() => decide('Distintos')}>
              Estudos diferentes
            </button>
            <button className="button" onClick={() => decide('Mesmo estudo')}>
              Publicações do mesmo estudo
            </button>
            <button
              className="button"
              onClick={() => setIndex((index + 1) % pairs.length)}
            >
              Revisar depois
            </button>
          </div>
        </>
      )}
      {previous && !p.data['undo' + previous.id] && (
        <button
          className="button"
          onClick={() => {
            const r = rows.find((item) => item.id === previous.data.row)
            if (r)
              void save(
                { ...p, data: { ...p.data, ['undo' + previous.id]: '1' } },
                [
                  {
                    ...r,
                    study: previous.data.study,
                    data: {
                      ...r.data,
                      duplicate: '',
                      reviewed: previous.data.reviewed,
                    },
                  },
                ],
              )
          }}
        >
          Desfazer última classificação
        </button>
      )}
    </>
  )
}
