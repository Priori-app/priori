import { it, expect } from 'vitest'
import { audit, counts } from './Prisma'
import { entry } from '../lib/storage'
it('separa estudos, relatórios e dúvidas', () => {
  const a = entry('p', 'A', {
    tituloindividual: 'Incluir',
    recovery: 'Recuperado',
    textoindividual: 'Incluir',
  })
  const b = { ...entry('p', 'B', a.data), study: a.study }
  expect(counts([a, b], false).slice(-2)).toEqual([2, 1])
  expect(audit(counts([a, b], false))).toEqual([])
  expect(
    audit(counts([entry('p', 'C', { tituloindividual: 'Dúvida' })], false)),
  ).toHaveLength(1)
  expect(audit([-1])).toHaveLength(1)
})
