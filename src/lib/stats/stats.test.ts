import { describe, expect, it } from 'vitest'
import { dichotomousEffect, genericEffect, metaAnalysis } from './index'

describe('síntese por inverso da variância', () => {
  it('calcula OR, RR e IC de uma tabela 2x2 de referência', () => {
    const intervention = { events: 20, total: 100 }
    const control = { events: 40, total: 100 }
    const or = dichotomousEffect(intervention, control, 'OR')
    expect(or.value).toBeCloseTo(0.375, 10)
    expect(or.variance).toBeCloseTo(0.104166667, 8)
    expect(or.lower).toBeCloseTo(0.1992081723, 9)
    const rr = dichotomousEffect(intervention, control, 'RR')
    expect(rr.value).toBeCloseTo(0.5, 10)
    expect(rr.variance).toBeCloseTo(0.055, 10)
    expect(rr.upper).toBeCloseTo(0.7917616476, 9)
  })

  it('corrige as quatro células em 0,5 quando uma é zero', () => {
    const intervention = { events: 0, total: 10 }
    const control = { events: 2, total: 10 }
    expect(dichotomousEffect(intervention, control, 'OR').value).toBeCloseTo(0.5 * 8.5 / (10.5 * 2.5), 12)
    expect(dichotomousEffect(intervention, control, 'RR').value).toBeCloseTo(0.2, 12)
  })

  it('usa a escala linear e a escala logarítmica na síntese', () => {
    const linear = [1, 5].map(value => genericEffect({ value, lower: value - 1.95996398454, upper: value + 1.95996398454 }, 'linear'))
    const fixed = metaAnalysis(linear, 'linear', 'fixed')
    const random = metaAnalysis(linear, 'linear', 'random')
    expect(fixed.pooled.value).toBeCloseTo(3)
    expect(fixed.weights).toEqual([0.5, 0.5])
    expect(random.pooled.upper).toBeCloseTo(6.91992797)
    expect(random.q).toBeCloseTo(8)
    expect(random.df).toBe(1)
    expect(random.p).toBeCloseTo(0.004677735, 8)
    expect(random.tau2).toBeCloseTo(7)
    expect(random.i2).toBeCloseTo(87.5)
    const log = [1, 4].map(value => genericEffect({ value, lower: value / 2, upper: value * 2 }, 'log'))
    expect(metaAnalysis(log, 'log', 'fixed').pooled.value).toBeCloseTo(2)
  })

  it('trata estudo único e heterogeneidade zero', () => {
    const study = genericEffect({ value: 0, lower: -1, upper: 1 }, 'linear')
    expect(metaAnalysis([study], 'linear', 'random')).toMatchObject({ weights: [1], q: 0, df: 0, p: null, tau2: 0, i2: 0 })
    expect(metaAnalysis([study, study], 'linear', 'random')).toMatchObject({ q: 0, df: 1, p: 1, tau2: 0, i2: 0 })
  })

  it('rejeita dados incoerentes e valores não finitos', () => {
    expect(() => genericEffect({ value: 1, lower: 0, upper: 2 }, 'log')).toThrow()
    expect(() => genericEffect({ value: Infinity, lower: 0, upper: 2 }, 'linear')).toThrow()
    expect(() => genericEffect({ value: 3, lower: 0, upper: 2 }, 'linear')).toThrow()
    expect(() => dichotomousEffect({ events: 4, total: 3 }, { events: 0, total: 3 }, 'RR')).toThrow()
  })
})
