import { jStat } from 'jstat'
import { pool } from './advanced'
import { metaAnalysis, type Scale, type StudyEffect } from './index'

export function interaction(
  rows: StudyEffect[],
  labels: string[],
  scale: Scale,
) {
  if (labels.length !== rows.length || labels.some((s) => !s.trim()))
    throw Error('Informe um grupo por estudo.')
  const groups = new Map<string, StudyEffect[]>()
  rows.forEach((r, i) => {
    const k = labels[i].trim()
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(r)
  })
  if (groups.size < 2) throw Error('Defina pelo menos dois grupos.')
  const estimates = Array.from(groups, ([name, list]) => ({
    name,
    ...metaAnalysis(list, scale, 'fixed'),
  }))
  const q = Math.max(
    0,
    metaAnalysis(rows, scale, 'fixed').q -
      estimates.reduce((sum, e) => sum + e.q, 0),
  )
  const df = estimates.length - 1
  const p = 1 - jStat.chisquare.cdf(q, df)
  if (!Number.isFinite(p)) throw Error('Interação não estimável')
  return { q, df, p, estimates }
}
export function influence(rows: StudyEffect[], scale: Scale, model: string) {
  if (rows.length < 2 || rows.length > 300)
    throw Error('Sensibilidade disponível para 2 a 300 estudos.')
  const fixed = metaAnalysis(rows, scale, 'fixed')
  const center =
    scale === 'log' ? Math.log(fixed.pooled.value) : fixed.pooled.value
  return rows.map((r, i) => ({
    q: (r.transformed - center) ** 2 / r.variance,
    without: pool(
      rows.filter((_, j) => i !== j),
      scale,
      model,
    ).result.pooled,
  }))
}
export function egger(rows: StudyEffect[]) {
  const n = rows.length
  if (n < 10) return null
  const x = rows.map((r) => 1 / Math.sqrt(r.variance))
  const y = rows.map((r, i) => r.transformed * x[i])
  const mean = (a: number[]) => a.reduce((sum, v) => sum + v, 0) / n
  const mx = mean(x),
    my = mean(y)
  const ss = x.reduce((sum, v) => sum + (v - mx) ** 2, 0)
  if (ss <= Number.EPSILON * n * mx ** 2) return null
  const slope = x.reduce((sum, v, i) => sum + (v - mx) * (y[i] - my), 0) / ss
  const intercept = my - slope * mx
  const residual = y.reduce(
    (sum, v, i) => sum + (v - intercept - slope * x[i]) ** 2,
    0,
  )
  if (residual <= Number.EPSILON * y.reduce((sum, v) => sum + v * v, 0))
    return null
  const se = Math.sqrt((residual / (n - 2)) * (1 / n + mx ** 2 / ss))
  const p = 2 * jStat.studentt.cdf(-Math.abs(intercept / se), n - 2)
  return [p, intercept, se].every(Number.isFinite) && se > 0
    ? { intercept, se, p }
    : null
}
