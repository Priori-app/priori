import { formatResult } from './formatResult'
import { useRef, useState } from 'react'
import { interaction, influence, egger } from '../lib/stats/diagnostics'
import { type StudyEffect, type Scale } from '../lib/stats'
import { figure } from './Prisma'
type Input = {
  rows: StudyEffect[]
  names: string[]
  scale: Scale
  model: string
  groups: string
  change: (groups: string) => void
  measure: string
}
export function Diagnostics({
  rows,
  names,
  scale,
  model,
  groups,
  change,
  measure,
}: Input) {
  const [show, setShow] = useState(false)
  const ref = useRef<SVGSVGElement>(null)
  const se = rows.map((r) => Math.sqrt(r.variance))
  const z = rows.map((r) => r.transformed)
  const min = Math.min(...z),
    max = Math.max(...z)
  const test = measure === 'MD' ? egger(rows) : null
  function details() {
    try {
      return influence(rows, scale, model).map(({ q, without }, i) => (
        <p key={i} className="mono">
          {names[i]} · Q {formatResult(q)} · sem o estudo{' '}
          {formatResult(without.value)} [{formatResult(without.lower)},{' '}
          {formatResult(without.upper)}]
        </p>
      ))
    } catch (e) {
      return <p>{String(e)}</p>
    }
  }
  function compare() {
    try {
      const result = interaction(rows, groups.trim().split('\n'), scale)
      return (
        <>
          <p>
            Q entre grupos {formatResult(result.q)} · gl {result.df} · p{' '}
            {formatResult(result.p, 'probability')}
          </p>
          {result.estimates.map((r) => (
            <p key={r.name}>
              {r.name} · {formatResult(r.pooled.value)} [
              {formatResult(r.pooled.lower)}, {formatResult(r.pooled.upper)}]
            </p>
          ))}
        </>
      )
    } catch (e) {
      return <p>{String(e)}</p>
    }
  }
  const largest = Math.max(...se)
  return (
    <details>
      <summary>Análises exploratórias</summary>
      <h3>Influência e sensibilidade</h3>
      <button className="button" onClick={() => setShow(!show)}>
        Omitir um estudo por vez
      </button>
      {show && details()}
      <h3>Subgrupos</h3>
      <p>
        Interação sob efeito comum, sem ajuste por multiplicidade. Defina grupos
        independentes no protocolo.
      </p>
      <label>
        Um grupo por linha na ordem dos estudos
        <textarea value={groups} onChange={(e) => change(e.target.value)} />
      </label>
      {groups && compare()}
      <h3>Gráfico de funil</h3>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        ref={ref}
        viewBox="0 0 500 300"
        width="500"
        height="300"
        style={{ maxWidth: '100%' }}
      >
        <rect width="500" height="300" fill="white" />
        <path stroke="#18181B" fill="none" d="M50 20V250H470" />
        <text x="10" y="18">
          EP 0
        </text>
        <text x="2" y="244">
          {largest.toPrecision(2)}
        </text>
        {z.map((v, i) => (
          <circle
            key={i}
            cx={max === min ? 260 : 60 + (400 * (v - min)) / (max - min)}
            cy={20 + (220 * se[i]) / largest}
            r="4"
            fill="#1E3A5F"
          >
            <title>{names[i]}</title>
          </circle>
        ))}
        <text x="45" y="270">
          {min.toPrecision(3)}
        </text>
        <text x="215" y="270">
          {measure} · {scale}
        </text>
        <text x="430" y="270">
          {max.toPrecision(3)}
        </text>
      </svg>
      <button className="button" onClick={() => figure(ref.current, 'svg')}>
        Exportar funil SVG
      </button>
      <p>
        {rows.length < 10
          ? 'Egger indisponível com menos de dez estudos.'
          : test
            ? 'Egger · intercepto ' +
              formatResult(test.intercept) +
              ' · p ' +
              formatResult(test.p, 'probability')
            : 'Egger indisponível. Apenas MD com precisão variável e variância residual positiva.'}{' '}
        Assimetria isolada não comprova viés de publicação.
      </p>
    </details>
  )
}
