import { useState } from 'react'
import { Form, type Props } from './Desk'
import { snapshot } from '../lib/storage'
import { download } from '../lib/browser'
export const templates: Record<string, string> = {
  PICO: 'População|Intervenção|Comparação|Desfecho',
  PECO: 'População|Exposição|Comparação|Desfecho',
  PIO: 'População|Intervenção|Desfecho',
  PEO: 'População|Exposição|Desfecho',
  PCC: 'População|Conceito|Contexto',
  PICOT: 'População|Intervenção|Comparação|Desfecho|Tempo',
  PICOS: 'População|Intervenção|Comparação|Desfecho|Desenho',
  SPIDER: 'Amostra|Fenômeno|Desenho|Avaliação|Tipo de pesquisa',
  PIRD: 'População|Teste índice|Referência|Diagnóstico',
  ECLIPSE: 'Expectativa|Clientes|Local|Impacto|Profissionais|Serviço',
  CoCoPop: 'Condição|Contexto|População',
  Livre: 'A|B|C|D',
}
export const bases = [
  'PubMed',
  'Scopus',
  'Embase',
  'Web of Science',
  'CENTRAL',
  'BVS',
  'SciELO',
  'CINAHL',
  'PsycINFO',
  'ClinicalTrials.gov',
  'Europe PMC',
  'Google Scholar',
]
export function adapt(base: string, text: string, controlled: boolean) {
  const q = '"' + text.replaceAll('"', '') + '"'
  switch (base) {
    case 'PubMed':
      return q + (controlled ? '[Mesh]' : '[Title/Abstract]')
    case 'Embase':
      return (
        "'" +
        text.replaceAll("'", ' ') +
        "'" +
        (controlled ? '/exp' : ':ti,ab,kw')
      )
    case 'Scopus':
      return 'TITLE-ABS-KEY(' + q + ')'
    case 'Web of Science':
      return 'TS=(' + q + ')'
    case 'CENTRAL':
      return q + ':ti,ab,kw'
    case 'BVS':
      return (controlled ? 'mh:' : 'tw:') + q
    case 'CINAHL':
      return (controlled ? 'MH ' : 'TX ') + q
    case 'Europe PMC':
      return 'TITLE_ABS:' + q
    default:
      return q
  }
}
export function balanced(s: string) {
  let depth = 0
  for (const c of s) {
    if (c === '(') depth++
    if (c === ')' && --depth < 0) return false
  }
  return !depth
}
export function Strategy({ p, patch, save }: Props) {
  const [copyStatus, setCopyStatus] = useState('')
  const mode = Object.hasOwn(templates, p.data.modelo) ? p.data.modelo : 'PICO'
  const blocks = (templates[mode] || templates.PICO).split('|')
  const selected = bases.filter((b) => p.data['base' + b] !== 'off')
  function generate(b: string) {
    return blocks
      .filter((k) => !p.data['omit' + k])
      .map((k) => {
        const terms = ['Descritores', 'Sinônimos'].flatMap((t) =>
          (p.data[t + k] || '')
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean)
            .map((v) => adapt(b, v, t === 'Descritores')),
        )
        return terms.length ? '(' + terms.join(' OR ') + ')' : ''
      })
      .filter(Boolean)
      .join(' AND ')
  }
  const current = Object.fromEntries(
    selected.map((b) => [b, p.data['custom' + b] || generate(b)]),
  )
  const body = Object.entries(current)
    .map(([b, s]) => b + '\n' + s)
    .join('\n\n')
  return (
    <>
      <Form data={p.data} change={patch} names={['Pergunta']} />
      <label>
        Estrutura
        <select
          value={mode}
          onChange={(e) => patch({ modelo: e.target.value })}
        >
          {Object.keys(templates).map((k) => (
            <option key={k} title={templates[k]}>
              {k}
            </option>
          ))}
        </select>
      </label>
      <p>
        Insira um termo por linha. OR combina termos do mesmo bloco e AND
        combina blocos diferentes. Verifique os descritores nos portais
        oficiais. Exemplo fixo de termo: diabetes mellitus.
      </p>
      {blocks.map((k) => (
        <div key={k} className="panel stack">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={!p.data['omit' + k]}
              onChange={(e) =>
                patch({ ['omit' + k]: e.target.checked ? '' : 'off' })
              }
            />
            {k}
          </label>
          <div className="field-grid">
            {['Descritores', 'Sinônimos'].map((t) => (
              <label key={t}>
                {t} · {k}
                <textarea
                  value={p.data[t + k] || ''}
                  onChange={(e) => patch({ [t + k]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className="cluster">
        {bases.map((b) => (
          <label key={b} className="checkbox">
            <input
              type="checkbox"
              checked={selected.includes(b)}
              onChange={(e) =>
                patch({ ['base' + b]: e.target.checked ? '' : 'off' })
              }
            />
            {b}
          </label>
        ))}
      </div>
      <p className="note">
        Estratégias preliminares. Confirme campos e operadores em cada
        plataforma. Google Scholar limita agrupamentos e reprodutibilidade. O
        teste no PubMed não valida as demais bases.
      </p>
      {selected.map((b) => (
        <details key={b}>
          <summary>{b}</summary>
          <pre>
            {current[b] || 'Preencha um bloco para gerar a estratégia.'}
          </pre>
          <label>
            Edição avançada · substitui a sugestão
            <textarea
              value={p.data['custom' + b] || ''}
              onChange={(e) => patch({ ['custom' + b]: e.target.value })}
            />
          </label>
          {!balanced(current[b]) && <p>Revise os parênteses.</p>}
        </details>
      ))}
      <div className="cluster">
        <button
          className="button"
          disabled={!Object.values(current).some(Boolean)}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(body)
              setCopyStatus('Estratégias copiadas.')
            } catch {
              setCopyStatus('A cópia falhou. Use a exportação em texto.')
            }
          }}
        >
          Copiar estratégias
        </button>
        <span role="status">{copyStatus}</span>
        <button
          className="button"
          onClick={() => download(body, 'buscas.txt', 'text/plain')}
        >
          Exportar estratégias
        </button>
        {generate('PubMed') && (
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={
              'https://pubmed.ncbi.nlm.nih.gov/?term=' +
              encodeURIComponent(current.PubMed || generate('PubMed'))
            }
          >
            Testar versão adaptada para PubMed
          </a>
        )}
      </div>
      <Form
        data={p.data}
        change={patch}
        names={[
          'Base executada',
          'Interface',
          'Data da busca',
          'Total informado',
          'Filtros',
          'Responsável',
          'Arquivo exportado',
        ]}
      />
      <button
        className="button"
        onClick={() =>
          save(
            snapshot(p, 'Busca', {
              ...current,
              base: p.data['Base executada'] || '',
              total: p.data['Total informado'] || '',
              data: p.data['Data da busca'] || '',
              interface: p.data.Interface || '',
              filtros: p.data.Filtros || '',
              autor: p.data.Responsável || '',
              arquivo: p.data['Arquivo exportado'] || '',
            }),
          )
        }
      >
        Registrar busca
      </button>
      {p.history
        .filter((v) => v.section === 'Busca')
        .map((v) => (
          <details key={v.id}>
            <summary>
              {v.date} · {v.data.base}
            </summary>
            <pre>{JSON.stringify(v.data, null, 2)}</pre>
          </details>
        ))}
    </>
  )
}
