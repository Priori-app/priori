import { removalRows } from './prismaModel'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { download } from '../lib/browser'
import { type Entry } from '../lib/storage'
import { json, type Props } from './Desk'
import { Library, useRows } from './Library'
import { Review, eligible, verdict, preScreenRemoved } from './Review'
import { Duplicates } from './Duplicates'
import { Prisma, counts, audit } from './Prisma'
import { ContextHelp } from './Extras'

export const selectionStages = [
  { id: 'importacao', name: 'Importação' },
  { id: 'duplicatas', name: 'Duplicatas', legacy: 'duplicatas' },
  { id: 'titulos', name: 'Títulos e resumos', legacy: 'triagem' },
  { id: 'textos', name: 'Textos completos' },
  { id: 'conflitos', name: 'Conflitos' },
  { id: 'incluidos', name: 'Estudos incluídos' },
  { id: 'fluxograma', name: 'Fluxograma PRISMA', legacy: 'prisma' },
  { id: 'relatorios', name: 'Relatórios' },
] as const

export function screeningReport(rows: Entry[], dual: boolean) {
  return rows
    .filter((row) => !row.data.duplicate && !preScreenRemoved(row))
    .flatMap((row) => {
      const title = verdict(row.data, 'titulo', dual)
      const full = verdict(row.data, 'texto', dual)
      const included = eligible(row, dual)
      const stage =
        title === 'Excluir'
          ? 'titulo'
          : ['Incluir', 'Encaminhar dúvida'].includes(title) &&
              row.data.recovery === 'Recuperado' &&
              full === 'Excluir'
            ? 'texto'
            : ''
      if (!included && !stage) return []
      const actor = !dual
        ? 'individual'
        : row.data[stage + 'consenso']
          ? 'consenso'
          : 'A'
      return [
        {
          id: row.id,
          report: row.report,
          study: row.study,
          title: row.title,
          doi: row.data.doi || '',
          source: row.data.source || '',
          year: row.data.year || '',
          decision: included ? 'Incluído' : 'Excluído',
          stage: included ? 'texto' : stage,
          reason: stage ? row.data[stage + actor + 'why'] || '' : '',
        },
      ]
    })
}

function Reports({
  p,
  onlyIncluded,
}: {
  p: Props['p']
  onlyIncluded: boolean
}) {
  const { rows, loaded, error } = useRows(p)
  const [offset, setOffset] = useState(0)
  const dual = p.data.dual === 'sim'
  const reports = screeningReport(rows, dual)
  const selected = onlyIncluded
    ? reports.filter((row) => row.decision === 'Incluído')
    : reports
  const removed = removalRows(rows)
  const audited = counts(removed.kept, dual)
  const values = [rows.length, ...audited.slice(1)]
  const recordsById = new Map(rows.map((row) => [row.id, row]))
  const visibleHistory = p.history.filter((event) => {
    if (event.section !== 'Triagem') return false
    const record = recordsById.get(event.data.row)
    return (
      !dual ||
      (!!record && Boolean(verdict(record.data, event.data.stage, true)))
    )
  })
  function csv() {
    const fields = [
      'id',
      'report',
      'study',
      'title',
      'doi',
      'source',
      'year',
      'decision',
      'stage',
      'reason',
    ] as const
    const quote = (value: string) =>
      '"' +
      (/^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" : '') +
      value.replaceAll('"', '""') +
      '"'
    download(
      [
        fields.join(','),
        ...selected.map((row) =>
          fields.map((key) => quote(row[key])).join(','),
        ),
      ].join('\r\n'),
      'selecao.csv',
      'text/csv',
    )
  }
  if (error) return <p role="alert">{error}</p>
  if (!loaded) return <p role="status">Carregando referências…</p>
  return (
    <section className="stack">
      <p>{selected.length} relatórios com decisão registrada nesta lista.</p>
      <div className="cluster">
        <button className="button" disabled={!selected.length} onClick={csv}>
          Exportar decisões finais CSV
        </button>
        {!onlyIncluded && (
          <>
            <button
              className="button"
              onClick={() => json(visibleHistory, 'historico-triagem')}
            >
              Exportar histórico JSON
            </button>
            <button
              className="button"
              onClick={() =>
                json(
                  {
                    values,
                    preScreenRemovals: {
                      automation: removed.automated,
                      other: removed.other,
                    },
                    issues: audit(audited),
                  },
                  'contagens-prisma',
                )
              }
            >
              Exportar contagens automáticas
            </button>
            <Link to="/app/biblioteca">Exportar referências na Biblioteca</Link>
          </>
        )}
      </div>
      <ul className="stack">
        {selected.slice(offset, offset + 50).map((row) => (
          <li className="panel" key={row.id}>
            <strong>{row.title}</strong>
            <p>
              {row.decision} · {row.stage}
              {row.reason ? ' · ' + row.reason : ''}
            </p>
            <p>{[row.source, row.doi, row.year].filter(Boolean).join(' · ')}</p>
          </li>
        ))}
      </ul>
      {selected.length > 50 && (
        <div className="cluster">
          <button
            className="button"
            disabled={!offset}
            onClick={() => setOffset(offset - 50)}
          >
            Anterior
          </button>
          <button
            className="button"
            disabled={offset + 50 >= selected.length}
            onClick={() => setOffset(offset + 50)}
          >
            Próxima
          </button>
        </div>
      )}
    </section>
  )
}

export function Selection({ legacy, ...props }: Props & { legacy?: string }) {
  const [params] = useSearchParams()
  const current =
    selectionStages.find((stage) => stage.id === params.get('etapa')) ??
    selectionStages.find(
      (stage) => 'legacy' in stage && stage.legacy === legacy,
    ) ??
    selectionStages[0]
  return (
    <section className="stack">
      <nav className="selection-nav" aria-label="Etapas da seleção">
        {selectionStages.map((stage) => (
          <Link
            key={stage.id}
            to={'/app/selecao?etapa=' + stage.id}
            aria-current={stage.id === current.id ? 'step' : undefined}
          >
            {stage.name}
          </Link>
        ))}
      </nav>
      <div className="stack" key={current.id}>
        <h2>{current.name}</h2>
        {current.id === 'importacao' && <Library {...props} />}
        {current.id === 'duplicatas' && (
          <>
            <Duplicates {...props} />
            <ContextHelp route="duplicatas" />
          </>
        )}
        {current.id === 'titulos' && (
          <Review {...props} initialStage="titulo" />
        )}
        {current.id === 'textos' && <Review {...props} initialStage="texto" />}
        {current.id === 'conflitos' && (
          <Review {...props} initialStage="titulo" conflictsOnly />
        )}
        {current.id === 'incluidos' && <Reports p={props.p} onlyIncluded />}
        {current.id === 'fluxograma' && <Prisma {...props} />}
        {current.id === 'relatorios' && (
          <Reports p={props.p} onlyIncluded={false} />
        )}
      </div>
    </section>
  )
}
