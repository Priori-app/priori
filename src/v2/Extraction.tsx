import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { snapshot, type Fields } from '../lib/storage'
import { download } from '../lib/browser'
import { useRows } from './Library'
import { eligible } from './Review'
import { Form, type Props } from './Desk'
const fields = [
  'Desenho',
  'Amostra',
  'População',
  'Intervenção',
  'Comparador',
  'Tempo',
  'Desfecho',
  'Unidade',
  'Medida',
  'Estimativa',
  'Inferior',
  'Superior',
  'Perdas',
  'Financiamento',
  'Fonte exata',
  'Notas de viés',
]
const domains = [
  'Randomização',
  'Desvios',
  'Dados ausentes',
  'Mensuração',
  'Seleção do resultado',
]
const ratings = ['Baixo', 'Algumas preocupações', 'Alto']
export function rob(values: string[]) {
  if (values.length !== 5 || values.some((v) => !ratings.includes(v)))
    return 'Pendente'
  if (values.includes('Alto')) return 'Alto'
  return values.includes('Algumas preocupações')
    ? 'Algumas preocupações'
    : 'Baixo'
}
export function tabular(s: string) {
  return s
    .trimEnd()
    .split(/\r?\n/)
    .map((line) =>
      Object.fromEntries(
        line.split('\t').map((value, i) => [fields[i], value]),
      ),
    )
}
export function csv(data: Fields[]) {
  return [fields, ...data.map((row) => fields.map((k) => row[k] || ''))]
    .map((row) =>
      row
        .map(
          (s) =>
            '"' +
            (/^[\s]*[=+@-]/.test(s) ? "'" : '') +
            s.replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n')
}
export function Extraction({ p, save }: Props) {
  const risk = useLocation().pathname.endsWith('risco')
  const { rows, error, edit } = useRows(p)
  const included = rows.filter((r) => eligible(r, p.data.dual === 'sim'))
  const [id, setId] = useState('')
  const [paste, setPaste] = useState('')
  const r = included.find((item) => item.id === id) ?? included[0]
  if (!r)
    return (
      <p>
        {error ||
          'Inclua um relatório após a avaliação do texto completo para iniciar.'}
      </p>
    )
  const update = (fields: Fields) => save({ ...p }, [edit(r, fields)])
  const instrument = r.data.instrument || 'RoB 2'
  const outcome = r.data.Desfecho
  const prefix = instrument + ' · ' + (outcome || 'geral') + ' · '
  const grade = [
    'Abordagem e certeza inicial',
    'Risco de viés',
    'Inconsistência',
    'Evidência indireta',
    'Imprecisão',
    'Viés de publicação',
    'Fatores de elevação',
    'Justificativa e nota de rodapé',
  ]
  return (
    <>
      <label>
        Relatório incluído
        <select value={r.id} onChange={(e) => setId(e.target.value)}>
          {included.map((row) => (
            <option key={row.id} value={row.id}>
              {row.title}
            </option>
          ))}
        </select>
      </label>
      {risk ? (
        <>
          <label>
            Instrumento
            <select
              value={instrument}
              onChange={(e) => update({ instrument: e.target.value })}
            >
              {['RoB 2', 'ROBINS-I', 'QUADAS-2', 'JBI', 'AMSTAR 2'].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <p>
            {outcome || 'Desfecho pendente'} · Confira a versão e o desenho no
            manual oficial antes de julgar.
          </p>
          {instrument !== 'RoB 2' && (
            <p className="note">
              Registro genérico de julgamento. O instrumento completo não está
              implementado.
            </p>
          )}
          {instrument === 'RoB 2' && (
            <>
              <p>Ensaios paralelos randomizados individualmente · 2019</p>
              <div className="field-grid">
                {domains.map((k) => (
                  <label key={k}>
                    {k}
                    <select
                      value={r.data[prefix + k] || ''}
                      onChange={(e) => update({ [prefix + k]: e.target.value })}
                    >
                      <option value="">Pendente</option>
                      {ratings.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <p>
                Sugestão preliminar:{' '}
                {rob(domains.map((k) => r.data[prefix + k]))}. Preocupações em
                vários domínios podem justificar alto risco mediante avaliação
                humana.
              </p>
            </>
          )}
          <Form
            names={[
              'Versão e unidade',
              'Julgamento humano',
              'Justificativa',
            ].map((k) => prefix + k)}
            data={r.data}
            change={update}
          />
          <h2>GRADE · {outcome || 'Defina o desfecho na extração'}</h2>
          {outcome && (
            <>
              <Form
                names={grade.map((k) => outcome + ' · ' + k)}
                data={p.data}
                change={(fields) =>
                  save({ ...p, data: { ...p.data, ...fields } })
                }
              />
              <label>
                Certeza final
                <select
                  disabled={!p.data[outcome + ' · ' + grade[7]]?.trim()}
                  value={p.data['grade:' + outcome] || ''}
                  onChange={(e) =>
                    save({
                      ...p,
                      data: { ...p.data, ['grade:' + outcome]: e.target.value },
                    })
                  }
                >
                  <option value="">Pendente</option>
                  {['Alta', 'Moderada', 'Baixa', 'Muito baixa'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </>
      ) : (
        <>
          <Form names={fields} data={r.data} change={update} />
          <button
            className="button primary"
            disabled={!outcome || !r.data['Fonte exata']}
            onClick={() =>
              save(
                snapshot(p, 'Desfecho', {
                  ...r.data,
                  study: r.study,
                  report: r.report,
                  title: r.title,
                }),
              )
            }
          >
            Enviar desfecho à metanálise
          </button>
          <button
            className="button"
            onClick={() =>
              download(
                csv(included.map((row) => row.data)),
                'extracao.csv',
                'text/csv',
              )
            }
          >
            Exportar CSV
          </button>
          <label>
            Colar linhas a partir do relatório selecionado, na ordem dos campos
            <textarea
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
            />
          </label>
          <button
            className="button"
            disabled={!paste.trim()}
            onClick={() => {
              const start = included.indexOf(r)
              const data = tabular(paste)
              if (
                start + data.length > included.length ||
                data.some((d) => 'undefined' in d)
              )
                return alert('Confira as dimensões da tabela.')
              if (
                confirm('Substituir campos de ' + data.length + ' relatórios?')
              )
                void save(
                  { ...p },
                  data.map((d, i) => ({
                    ...included[start + i],
                    data: { ...included[start + i].data, ...d },
                  })),
                )
            }}
          >
            Aplicar colagem
          </button>
        </>
      )}
    </>
  )
}
