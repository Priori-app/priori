import { formatResult } from './formatResult'
import { Diagnostics } from './Diagnostics'
import { parseCsv } from '../lib/screening'
import { useRef } from 'react'
import { continuous, pool } from '../lib/stats/advanced'
import { genericEffect, dichotomousEffect } from '../lib/stats'
import { snapshot } from '../lib/storage'
import { download } from '../lib/browser'
import { figure } from './Prisma'
import { type Props } from './Desk'
export function Analysis({ p, patch, save }: Props) {
  const ref = useRef<SVGSVGElement>(null)
  const model = p.data.model || 'DL'
  const measure = p.data.measure || 'MD'
  const mode = p.data.mode || 'Genérico'
  const text = p.data.input || ''
  const scale = ['MD', 'SMD'].includes(measure) ? 'linear' : 'log'
  const method =
    'Priori 2.0 · ' +
    model +
    ' · ' +
    measure +
    ' · ' +
    mode +
    ' · inverso da variância, IC 95% Wald, escala ' +
    scale
  function calculate() {
    try {
      if (
        !['DL', 'fixo', 'REML'].includes(model) ||
        !['MD', 'SMD', 'OR', 'RR', 'HR'].includes(measure)
      )
        throw Error('Confira modelo e medida.')
      const names = new Set<string>()
      const rows = text
        .trim()
        .split('\n')
        .map((line) => {
          const [name, ...raw] = line.split('\t')
          if (!name.trim() || names.has(name))
            throw Error('Informe um identificador único por estudo.')
          names.add(name)
          const v = raw.map((x) =>
            x.trim() ? Number(x.replace(',', '.')) : NaN,
          )
          if (mode === 'Contínuo' && scale === 'linear')
            return continuous(v, measure === 'SMD')
          if (
            mode === '2×2' &&
            (measure === 'RR' || measure === 'OR') &&
            v.length === 4
          ) {
            if (!v[0] && !v[2])
              throw Error(
                'Sem eventos em ambos os braços. Revise a elegibilidade.',
              )
            return dichotomousEffect(
              { events: v[0], total: v[1] },
              { events: v[2], total: v[3] },
              measure,
            )
          }
          if (mode !== 'Genérico' || v.length !== 3)
            throw Error('Confira medida, modo e colunas.')
          return genericEffect({ value: v[0], lower: v[1], upper: v[2] }, scale)
        })
      const output = pool(rows, scale, model)
      const all = [...rows, output.result.pooled]
      const f = scale === 'linear' ? (v: number) => v : Math.log
      const min = Math.min(0, ...all.map((v) => f(v.lower)))
      const max = Math.max(0, ...all.map((v) => f(v.upper)))
      const x = (v: number) => 230 + 300 * ((f(v) - min) / (max - min))

      if (max === min || !Number.isFinite(max - min))
        throw Error('Escala não representável')
      return { ...output, rows, names: [...names], x }
    } catch (e) {
      return String(e)
    }
  }
  const out = text.trim() ? calculate() : 'Cole os dados para calcular.'
  const options = {
    mode: ['Genérico', 'Contínuo', '2×2'],
    measure: ['MD', 'SMD', 'RR', 'OR', 'HR'],
    model: ['DL', 'REML', 'fixo'],
  }
  return (
    <>
      <label>
        Nome do desfecho
        <input
          value={p.data.outcome || ''}
          onChange={(e) => patch({ outcome: e.target.value })}
        />
      </label>
      <div className="field-grid">
        {Object.entries(options).map(([key, values], i) => (
          <label key={key}>
            {['Entrada', 'Medida', 'Modelo'][i]}
            <select
              value={p.data[key] || values[0]}
              onChange={(e) => patch({ [key]: e.target.value })}
            >
              {values.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {p.history
        .filter((v) => v.section === 'Desfecho')
        .map((v) => (
          <button
            className="button"
            key={v.id}
            onClick={() => {
              const d = v.data
              if (
                !options.measure.includes(d.Medida) ||
                (text &&
                  (measure !== d.Medida ||
                    mode !== 'Genérico' ||
                    p.data.outcome !== d.Desfecho ||
                    text
                      .split('\n')
                      .some((line) => line.split('\t')[0] === d.study)))
              )
                return alert('Confira medida, desfecho e repetição do estudo.')
              patch({
                mode: 'Genérico',
                measure: d.Medida,
                outcome: d.Desfecho,
                input: [
                  text,
                  [d.study, d.Estimativa, d.Inferior, d.Superior].join('\t'),
                ]
                  .filter(Boolean)
                  .join('\n'),
              })
            }}
          >
            Adicionar {v.data.title} · {v.data.Desfecho}
          </button>
        ))}
      <label>
        Cole colunas separadas por tabulação, sem cabeçalho. Estudo e{' '}
        {mode === 'Contínuo'
          ? 'média, DP e n de cada grupo'
          : mode === '2×2'
            ? 'eventos e total de cada grupo'
            : 'estimativa natural, inferior e superior do IC 95%'}
        <textarea
          rows={6}
          value={text}
          onChange={(e) => patch({ input: e.target.value })}
        />
      </label>
      <label>
        Importar CSV sem cabeçalho com as mesmas colunas
        <input
          type="file"
          accept=".csv"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            try {
              if (file.size > 1000000) throw Error()
              const lines = parseCsv(await file.text(), 2000)
              if (lines.some((r) => r.some((v) => /[\r\n\t]/.test(v))))
                throw Error()
              if (!text || confirm('Substituir a entrada atual?'))
                patch({ input: lines.map((r) => r.join('\t')).join('\n') })
            } catch {
              alert('Confira o CSV. Limites de 1 MB e 2.000 estudos.')
            }
          }}
        />
      </label>
      <p>{method}</p>
      <p>
        Motor experimental. Verifique os valores em software independente. Use
        somente estudos independentes e unidades compatíveis.
      </p>
      {typeof out === 'string' ? (
        <p>{out}</p>
      ) : (
        <>
          <p className="mono">
            Efeito {formatResult(out.result.pooled.value)} [
            {formatResult(out.result.pooled.lower)},{' '}
            {formatResult(out.result.pooled.upper)}]
          </p>
          <p>
            {out.rows.length > 1
              ? 'Q ' +
                formatResult(out.result.q) +
                ' · gl ' +
                out.result.df +
                ' · p ' +
                formatResult(out.result.p, 'probability') +
                ' · I² ' +
                formatResult(out.result.i2) +
                '% · τ² ' +
                formatResult(out.result.tau2)
              : 'Heterogeneidade não estimável'}
          </p>
          {!!out.prediction.length && (
            <p>
              Predição aproximada, instável com poucos estudos:{' '}
              {out.prediction.map((v) => formatResult(v)).join(' a ')}
            </p>
          )}
          <div className="overflow-region">
            <svg
              ref={ref}
              xmlns="http://www.w3.org/2000/svg"
              width="750"
              height={90 + out.rows.length * 34}
              style={{ minWidth: 750 }}
              fontFamily="monospace"
              fill="#18181b"
            >
              <rect width="100%" height="100%" fill="white" />
              <text x="15" y="22">
                {method}
              </text>
              {[...out.rows, out.result.pooled].map((r, i, all) => {
                const { x } = out
                const size = 18 * Math.sqrt(out.result.weights[i] ?? 1)
                return (
                  <g key={i} transform={'translate(0 ' + (55 + i * 34) + ')'}>
                    <text x="15">
                      {out.names[i]?.slice(0, 24) ?? 'Combinado'}
                    </text>
                    <path
                      stroke="#52525b"
                      d={'M' + x(scale === 'linear' ? 0 : 1) + ' -17v34'}
                    />
                    <path
                      stroke="#1e3a5f"
                      d={'M' + x(r.lower) + ' 0H' + x(r.upper)}
                    />
                    {i === all.length - 1 ? (
                      <polygon
                        points={[
                          x(r.lower) + ',0',
                          x(r.value) + ',-7',
                          x(r.upper) + ',0',
                          x(r.value) + ',7',
                        ].join(' ')}
                      />
                    ) : (
                      <rect
                        x={x(r.value) - size / 2}
                        y={-size / 2}
                        width={size}
                        height={size}
                      />
                    )}
                    <text x="545">
                      {[r.value, r.lower, r.upper]
                        .map((v) => formatResult(v))
                        .join(' ')}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="cluster">
            <button
              className="button"
              disabled={!p.data.outcome}
              onClick={() =>
                save(
                  snapshot(p, 'Análise', {
                    outcome: p.data.outcome,
                    groups: p.data.groups || '',
                    method,
                    input: text,
                    mode,
                    measure,
                    model,
                    result: JSON.stringify(out),
                  }),
                )
              }
            >
              Congelar análise
            </button>
            <button
              className="button"
              onClick={() =>
                download(
                  [
                    'estimativa,inferior,superior',
                    ...[...out.rows, out.result.pooled].map((r) =>
                      [r.value, r.lower, r.upper].join(','),
                    ),
                  ].join('\n'),
                  'efeitos.csv',
                  'text/csv',
                )
              }
            >
              CSV numérico
            </button>
            {['svg', 'png'].map((f) => (
              <button
                className="button"
                key={f}
                onClick={() => figure(ref.current, f)}
              >
                {f.toUpperCase()}
              </button>
            ))}
            <button className="button" onClick={() => print()}>
              Imprimir PDF
            </button>
          </div>
          <Diagnostics
            {...out}
            scale={scale}
            model={model}
            measure={measure}
            groups={p.data.groups || ''}
            change={(groups) => patch({ groups })}
          />
        </>
      )}
      {p.history
        .filter((v) => v.section === 'Análise')
        .map((v) => (
          <button
            key={v.id}
            className="button"
            onClick={() => {
              if (confirm('Substituir a entrada atual pela versão salva?'))
                patch(v.data)
            }}
          >
            {v.data.outcome} · {v.date}
          </button>
        ))}
    </>
  )
}
