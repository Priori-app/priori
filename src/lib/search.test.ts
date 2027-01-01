import { expect, it } from 'vitest'
import { readDraft, searchExample, searchString } from './search'

it('omite blocos desmarcados e mantém rascunhos anteriores compatíveis', () => {
  const sample = searchExample('PubMed')
  expect(searchString(readDraft(sample)!)).toContain('"placebo"[Title/Abstract]')
  sample.blocks[2].included = false
  const restored = readDraft(JSON.parse(JSON.stringify(sample)))
  expect(restored?.blocks[2].included).toBe(false)
  expect(searchString(restored!)).not.toContain('placebo')
  expect(searchString(restored!)).toContain('[Mesh]')
})
