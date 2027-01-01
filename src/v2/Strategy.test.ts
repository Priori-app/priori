import { it, expect } from 'vitest'
import { bases, adapt, templates, balanced } from './Strategy'
it('preserva os termos nas doze bases e reconhece grupos inválidos', () => {
  expect(Object.keys(templates)).toHaveLength(12)
  for (const b of bases) expect(adapt(b, 'saúde', false)).toContain('saúde')
  expect(balanced(')(()')).toBe(false)
  expect(balanced('((A) OR B)')).toBe(true)
})
