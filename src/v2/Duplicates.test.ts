import { it, expect } from 'vitest'
import { entry } from '../lib/storage'
import { candidates } from './Duplicates'
it('normaliza DOI, PMID e títulos, preservando relatórios do mesmo estudo', () => {
  const a = entry('p', 'Saúde!', {
    doi: 'https://doi.org/10.1/abc',
    pmid: '345',
  })
  const b = entry('p', 'Outro', { doi: '10.1/ABC' })
  expect(candidates([a, b])[0].reason).toBe('DOI')
  expect(
    candidates([a, entry('p', 'Terceiro', { pmid: 'PMID:345' })])[0].reason,
  ).toBe('PMID')
  expect(candidates([a, entry('p', 'SAUDE')])).toHaveLength(1)
  expect(candidates([a, { ...b, study: a.study }])).toHaveLength(0)
})
