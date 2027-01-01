import type { Ref } from 'react'
import type { ForestDraft } from '../lib/forest'
import type { metaAnalysis, Scale, StudyEffect } from '../lib/stats'

const standard = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function formatValue(value: number) {
  if (value !== 0 && (Math.abs(value) < 0.01 || Math.abs(value) >= 1e5)) return value.toExponential(2).replace('.', ',')
  return standard.format(value)
}

function intervalText(effect: StudyEffect | { lower: number; upper: number }) {
  return '[' + formatValue(effect.lower) + '; ' + formatValue(effect.upper) + ']'
}

function clip(text: string, limit: number) {
  const chars = Array.from(text)
  return chars.length <= limit ? text : chars.slice(0, limit - 1).join('') + '…'
}

export type PlotStudy = { name: string; data: string; effect: StudyEffect }

export function ForestChart({ draft, studies, result, scale, svgRef }: {
  draft: ForestDraft
  studies: PlotStudy[]
  result: ReturnType<typeof metaAnalysis>
  scale: Scale
  svgRef: Ref<SVGSVGElement>
}) {
  const dark = draft.darkExport
  const ink = dark ? '#EDEDEC' : '#18181B'
  const muted = dark ? '#A1A1AA' : '#52525B'
  const accent = dark ? '#7DA6CC' : '#1E3A5F'
  const rule = dark ? '#2D2D30' : '#E5E2DC'
  const width = 1190
  const chartLeft = 395
  const chartRight = 785
  const first = 138
  const rowHeight = 34
  const pooledY = first + studies.length * rowHeight + 12
  const axisY = pooledY + 36
  const height = axisY + 108
  const transform = scale === 'log' ? Math.log : (x: number) => x
  const reverse = scale === 'log' ? Math.exp : (x: number) => x
  const effects = [...studies.map(study => study.effect), result.pooled]
  const lows = effects.map(effect => transform(effect.lower))
  const highs = effects.map(effect => transform(effect.upper))
  const factor = Math.max(...lows.map(Math.abs), ...highs.map(Math.abs)) || 1
  const low = Math.min(0, ...lows.map(value => value / factor))
  const high = Math.max(0, ...highs.map(value => value / factor))
  const padding = (high - low) * 0.06
  const min = low - padding
  const max = high + padding
  const position = (x: number) => chartLeft + ((transform(x) / factor - min) / (max - min)) * (chartRight - chartLeft)
  const nullValue = scale === 'log' ? 1 : 0
  const nullX = position(nullValue)
  const combinedX = position(result.pooled.value)
  const tickValues = new Set([nullValue])
  for (const ratio of [0.06, 0.28, 0.5, 0.72, 0.94]) {
    const candidate = reverse((min + (max - min) * ratio) * factor)
    const rounded = Number(candidate.toPrecision(2))
    const x = position(rounded)
    if (Number.isFinite(x) && x >= chartLeft + 14 && x <= chartRight - 14
      && [...tickValues].every(value => Math.abs(position(value) - x) > 62)) tickValues.add(rounded)
  }
  const maxWeight = Math.max(...result.weights)
  const modelLabel = draft.model === 'fixed' ? 'Efeito fixo' : 'Efeito aleatório (DL)'
  const p = result.p === null ? '—' : result.p < 0.001 ? '< 0,001' : result.p.toFixed(3).replace('.', ',')

  return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 ' + width + ' ' + height}
    width={width} height={height} role="img" aria-label="Forest plot com estimativas, intervalos de confiança e efeito combinado"
    fontFamily="'JetBrains Mono Variable', 'DejaVu Sans Mono', Consolas, monospace" fontSize="13" fill={ink}>
    <title>{draft.title || 'Forest plot'}</title>
    <rect width={width} height={height} fill={dark ? '#1B1B1D' : '#FFFFFF'} />
    <text x="26" y="35" fontFamily="Arial, sans-serif" fontSize="22" fontWeight="700">{clip(draft.title || 'Forest plot', 90)}</text>
    <text x="26" y="59" fill={muted}>{clip((draft.example && !draft.subtitle.includes('Exemplo fictício') ? 'Exemplo fictício · ' : '') + draft.subtitle, 135)}</text>
    <g fill={muted} fontWeight="700">
      <text x="26" y="97">Estudo</text>
      <text x="232" y="97">{draft.mode === 'dichotomous' ? 'Eventos/total (I · C)' : 'Medida'}</text>
      <text x="884" y="97" textAnchor="end">Estimativa</text>
      <text x="1100" y="97" textAnchor="end">IC 95%</text>
      <text x="1164" y="97" textAnchor="end">Peso %</text>
    </g>
    <path d={'M26 111H1164 M26 ' + (pooledY - 24) + 'H1164'} stroke={rule} />
    <line x1={nullX} x2={nullX} y1="113" y2={axisY} stroke={ink} />
    <line x1={combinedX} x2={combinedX} y1="113" y2={axisY} stroke={accent} strokeDasharray="4 4" />
    {studies.map(({ name, data, effect }, i) => {
      const y = first + rowHeight * i
      const side = 15 * Math.sqrt(result.weights[i] / maxWeight)
      const left = position(effect.lower)
      const right = position(effect.upper)
      return <g key={i}>
        <title>{name + ' · ' + data}</title>
        <text x="26" y={y + 4}>{clip(name, 23)}</text>
        <text x="232" y={y + 4}>{clip(data, 20)}</text>
        <path d={'M' + left + ' ' + y + 'H' + right + ' M' + left + ' ' + (y - 4) + 'v8 M' + right + ' ' + (y - 4) + 'v8'} stroke={ink} strokeWidth="1.4" />
        <rect x={position(effect.value) - side / 2} y={y - side / 2} width={side} height={side} fill={accent} />
        <text x="884" y={y + 4} textAnchor="end">{formatValue(effect.value)}</text>
        <text x="1100" y={y + 4} textAnchor="end">{intervalText(effect)}</text>
        <text x="1164" y={y + 4} textAnchor="end">{formatValue(100 * result.weights[i])}</text>
      </g>
    })}
    <g fontWeight="700">
      <text x="26" y={pooledY + 4}>{modelLabel}</text>
      <polygon fill={accent} points={[
        [position(result.pooled.lower), pooledY], [combinedX, pooledY - 10],
        [position(result.pooled.upper), pooledY], [combinedX, pooledY + 10],
      ].map(point => point.join(',')).join(' ')} />
      <line x1={combinedX} x2={combinedX} y1={pooledY - 9} y2={pooledY + 9}
        stroke={dark ? '#1B1B1D' : '#FFFFFF'} strokeDasharray="3 3" />
      <text x="884" y={pooledY + 4} textAnchor="end">{formatValue(result.pooled.value)}</text>
      <text x="1100" y={pooledY + 4} textAnchor="end">{intervalText(result.pooled)}</text>
      <text x="1164" y={pooledY + 4} textAnchor="end">100,00</text>
    </g>
    <line x1={chartLeft} x2={chartRight} y1={axisY} y2={axisY} stroke={ink} />
    {[...tickValues].map(value => <g key={value}>
      <line x1={position(value)} x2={position(value)} y1={axisY} y2={axisY + 6} stroke={ink} />
      <text x={position(value)} y={axisY + 23} textAnchor="middle">{formatValue(value)}</text>
    </g>)}
    <text x={chartLeft} y={axisY + 47}>{clip(draft.left, 24)}</text>
    <text x={chartRight} y={axisY + 47} textAnchor="end">{clip(draft.right, 24)}</text>
    <text x="26" y={axisY + 76} fill={muted}>
      {'Heterogeneidade: Q = ' + formatValue(result.q) + ' · gl = ' + result.df + ' · p ' + (p.startsWith('<') ? p : '= ' + p) + ' · τ² = ' + formatValue(result.tau2) + ' · I² = ' + formatValue(result.i2) + '%'}
    </text>
  </svg>
}
