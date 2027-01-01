import { it, expect } from 'vitest'
import { interaction, influence, egger } from '../diagnostics'
import { continuous } from '../advanced'
const rows = [0, 2, 4, 6].map((v) => continuous([v, 1, 2, 0, 1, 2], false))
it('decompõe Q total 20 em 4 dentro e 16 entre grupos', () => {
  const { q, p } = interaction(rows, ['A', 'A', 'B', 'B'], 'linear')
  expect(q).toBeCloseTo(16, 10)
  expect(p).toBeCloseTo(0.000063342484, 9)
})
it('omite cada estudo e soma contribuições', () => {
  const out = influence(rows, 'linear', 'DL')
  expect(out[0].without.value).toBeCloseTo(4, 12)
  expect(out.reduce((s, r) => s + r.q, 0)).toBeCloseTo(20, 12)
})
it('Egger requer precisão variável e dez estudos. Resíduos ortogonais preservam intercepto', () => {
  const data = Array.from({ length: 10 }, (_, i) => ({
    ...rows[0],
    variance: 1 / (i + 1) ** 2,
    transformed: (2 + ([1, -2, 1][i] || 0)) / (i + 1),
  }))
  expect(egger(data.slice(1))).toBeNull()
  expect(egger(Array(10).fill(rows[0]))).toBeNull()
  expect(egger(data)?.intercept).toBeCloseTo(2, 10)
  expect(egger(data)?.se).toBeCloseTo(
    Math.sqrt(0.75 * (0.1 + 30.25 / 82.5)),
    10,
  )
})
