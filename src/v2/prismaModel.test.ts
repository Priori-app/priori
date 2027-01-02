import { expect, it } from 'vitest'
import { entry } from '../lib/storage'
import {
  models,
  includedUnion,
  isOther,
  removalRows,
  reviewTotals,
  reasonsFromText,
  layoutPoints,
  readCount,
} from './prismaModel'
import { connector, wrap } from './PrismaDiagram'

it('preserva os quatro modelos e não substitui ausentes por zero', () => {
  expect(Object.keys(models)).toEqual([
    'new',
    'new-other',
    'updated',
    'updated-other',
  ])
  expect(readCount('')).toBeNull()
  expect(readCount('-1')).toBeNull()
  expect(reviewTotals(3, 4, 1)).toBe(6)
  expect(reviewTotals(3, 4, null)).toBeNull()
  expect(reviewTotals(3, 4, 5)).toBeNull()
  expect(reviewTotals(0, 4, null)).toBe(4)
})
it('separa fontes e conta duplicatas removidas somente uma vez', () => {
  const a = entry('p', 'A')
  const b = entry('p', 'B', {
    sourceKind: 'citations',
    preScreenRemoval: 'automation',
    preScreenReason: 'Ferramenta documentada',
    duplicate: a.id,
  })
  const c = entry('p', 'C', {
    sourceKind: 'registers',
    preScreenRemoval: 'automation',
    preScreenReason: 'Ferramenta documentada',
  })
  expect(isOther(b)).toBe(true)
  expect(isOther(c)).toBe(false)
  expect(removalRows([a, b, c])).toMatchObject({
    automated: 1,
    other: 0,
    kept: [a, b],
  })
})
it('consolida relatórios de um estudo entre fontes por identificador', () => {
  const a = entry('p', 'A', {
    tituloindividual: 'Incluir',
    textoindividual: 'Incluir',
    recovery: 'Recuperado',
  })
  const b = {
    ...entry('p', 'B', { ...a.data, sourceKind: 'websites' }),
    study: a.study,
  }
  expect(includedUnion([a, b], false)).toEqual({ studies: 1, reports: 2 })
})
it('detecta motivos repetidos e valida posições e conexões', () => {
  expect(reasonsFromText('População | 2\nPopulação | 2\nOutro | -1')).toEqual({
    entries: [['População', 2]],
    missing: ['População | 2', 'Outro | -1'],
  })
  expect(layoutPoints('{"a":{"x":16,"y":0},"b":{"x":1e20,"y":0}}')).toEqual({
    a: { x: 16, y: 0 },
  })
  const from = { id: 'a', x: 0, y: 0, lines: ['A'] },
    to = { id: 'b', x: 200, y: 0, lines: ['B'] }
  expect(connector(from, to, 100)).toMatchObject({ x1: 100, x2: 200 })
  expect(wrap('Texto longo sem corte', 11).join(' ')).toBe(
    'Texto longo sem corte',
  )
})
