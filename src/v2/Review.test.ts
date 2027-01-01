import { it, expect } from 'vitest'
import { verdict, eligible } from './Review'
import { entry } from '../lib/storage'
it('oculta decisão isolada e exige consenso e recuperação', () => {
  const r = entry('p', 'Teste', { tituloA: 'Incluir' })
  expect(verdict(r.data, 'titulo', true)).toBe('')
  r.data.tituloB = 'Excluir'
  expect(verdict(r.data, 'titulo', true)).toBe('Conflito')
  Object.assign(r.data, {
    tituloconsenso: 'Incluir',
    textoA: 'Incluir',
    textoB: 'Incluir',
  })
  expect(eligible(r, true)).toBe(false)
  r.data.recovery = 'Recuperado'
  expect(eligible(r, true)).toBe(true)
})
