export type Scale = 'linear' | 'log'
export type Model = 'fixed' | 'random'

export interface Effect { value: number; lower: number; upper: number }
export interface StudyEffect extends Effect { variance: number; transformed: number }
export interface Arm { events: number; total: number }

const z95 = 1.959963984540054

export function genericEffect(effect: Effect, scale: Scale): StudyEffect {
  const { value, lower, upper } = effect
  if (![value, lower, upper].every(Number.isFinite)) throw new Error('Preencha os três valores numéricos.')
  if (scale === 'log' && Math.min(value, lower, upper) <= 0) {
    throw new Error('Estimativa e limites devem ser maiores que zero na escala logarítmica.')
  }
  if (lower >= upper || value < lower || value > upper) throw new Error('IC inválido. Verifique a ordem dos limites e da estimativa.')
  const transform = scale === 'log' ? Math.log : (x: number) => x
  const se = (transform(upper) - transform(lower)) / (2 * z95)
  const variance = se ** 2
  if (!Number.isFinite(variance) || !Number.isFinite(1 / variance) || variance <= 0) {
    throw new Error('O intervalo excede a precisão numérica disponível.')
  }
  return { ...effect, transformed: transform(value), variance }
}

export function dichotomousEffect(intervention: Arm, control: Arm, measure: 'OR' | 'RR'): StudyEffect {
  for (const { events, total } of [intervention, control]) {
    if (!Number.isSafeInteger(events) || !Number.isSafeInteger(total) || total < 1 || events < 0 || events > total) {
      throw new Error('Use contagens inteiras, com total positivo e eventos entre zero e o total.')
    }
  }
  let a = intervention.events
  let b = intervention.total - a
  let c = control.events
  let d = control.total - c
  if ([a, b, c, d].includes(0)) {
    a += 0.5
    b += 0.5
    c += 0.5
    d += 0.5
  }
  const transformed = measure === 'OR'
    ? Math.log(a) - Math.log(b) - Math.log(c) + Math.log(d)
    : Math.log(a / (a + b)) - Math.log(c / (c + d))
  const variance = measure === 'OR' ? 1 / a + 1 / b + 1 / c + 1 / d
    : (b / (a + b)) / a + (d / (c + d)) / c
  return { ...interval(transformed, variance, 'log'), variance, transformed }
}

function interval(center: number, variance: number, scale: Scale): Effect {
  const back = scale === 'log' ? Math.exp : (x: number) => x
  const margin = z95 * Math.sqrt(variance)
  const effect = { value: back(center), lower: back(center - margin), upper: back(center + margin) }
  if (!Object.values(effect).every(Number.isFinite) || effect.lower >= effect.upper || (scale === 'log' && effect.lower <= 0)) {
    throw new Error('O efeito combinado excede a precisão numérica disponível.')
  }
  return effect
}

export function metaAnalysis(studies: StudyEffect[], scale: Scale, model: Model) {
  if (!studies.length) throw new Error('Adicione pelo menos um estudo válido.')
  const minimum = Math.min(...studies.map(study => study.variance))
  const fixedWeights = studies.map(study => minimum / study.variance)
  const sum = fixedWeights.reduce((total, weight) => total + weight, 0)
  const normalized = fixedWeights.map(weight => weight / sum)
  const fixedMean = studies.reduce((total, study, i) => total + normalized[i] * study.transformed, 0)
  const df = studies.length - 1
  const q = df > 0 ? studies.reduce((total, study) => {
    const residual = (study.transformed - fixedMean) / Math.sqrt(study.variance)
    return total + residual ** 2
  }, 0) : 0
  const c = fixedWeights.reduce((total, weight, i) => total + weight * (1 - normalized[i]), 0)
  const tau2 = df > 0 && q > df && c > 0 ? (q - df) * (minimum / c) : 0
  if (![q, tau2].every(Number.isFinite)) throw new Error('A heterogeneidade excede a precisão numérica disponível.')
  const extra = model === 'random' ? tau2 : 0
  const minAdjusted = minimum + extra
  const selected = studies.map(study => minAdjusted / (study.variance + extra))
  const sumSelected = selected.reduce((total, weight) => total + weight, 0)
  const weights = selected.map(weight => weight / sumSelected)
  const mean = studies.reduce((total, study, i) => total + weights[i] * study.transformed, 0)

  return {
    pooled: interval(mean, minAdjusted / sumSelected, scale),
    weights,
    q,
    df,
    p: df ? chiSquareSurvival(q, df) : null,
    tau2,
    i2: df && q > df ? 100 * (1 - df / q) : 0,
  }
}

// Probabilidade de cauda superior via função gama incompleta regularizada.
function chiSquareSurvival(q: number, df: number): number {
  if (q === 0) return 1
  const a = df / 2
  const x = q / 2
  if (x === 0) return 1
  const epsilon = 1e-13
  const coefficients = [
    676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
    12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
  ]
  const shifted = a - 1
  const series = coefficients.reduce((sum, coefficient, i) => sum + coefficient / (shifted + i + 1), 0.9999999999998099)
  const t = shifted + 7.5
  const logGamma = 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(series)
  const factor = Math.exp(a * Math.log(x) - x - logGamma)
  if (x < a + 1) {
    let term = 1 / a
    let sum = term
    for (let n = 1; n < 10000; n++) {
      term *= x / (a + n)
      sum += term
      if (term < sum * epsilon) break
    }
    return Math.max(0, 1 - factor * sum)
  }
  const tiny = 1e-300
  const bounded = (value: number) => Math.abs(value) < tiny ? (value < 0 ? -tiny : tiny) : value
  let b = x + 1 - a
  let c = 1 / tiny
  let d = 1 / b
  let fraction = d
  for (let n = 1; n < 10000; n++) {
    const term = -n * (n - a)
    b += 2
    d = 1 / bounded(term * d + b)
    c = bounded(b + term / c)
    const ratio = d * c
    fraction *= ratio
    if (Math.abs(ratio - 1) < epsilon) break
  }
  return Math.min(1, Math.max(0, factor * fraction))
}
