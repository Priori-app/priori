import { expect, it } from 'vitest'
import { formatResult } from './formatResult'
it('formata apenas a apresentação e conserva valores pequenos', () => {
  expect(formatResult(1.9999999999998)).toBe('2,00')
  expect(formatResult(1e-8, 'probability')).toBe('< 0,001')
  expect(formatResult(1e-8)).toBe('1,00e-8')
  expect(formatResult(Infinity)).toBe('—')
  expect(formatResult(null)).toBe('—')
})
