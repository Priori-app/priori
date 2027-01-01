import { it, expect } from 'vitest'
import { rob, tabular, csv } from './Extraction'
it('trata julgamentos humanos e TSV com ausências', () => {
  for (const value of ['Baixo', 'Algumas preocupações', 'Alto'])
    expect(rob(Array(5).fill(value))).toBe(value)
  expect(rob([])).toBe('Pendente')
  const data = tabular('A\t10\n=B\t\tC')
  expect(data[1].Amostra).toBe('')
  expect(csv(data)).toContain("'=B")
})
