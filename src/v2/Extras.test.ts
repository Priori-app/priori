import { it, expect } from 'vitest'
import { manifest } from './Extras'
import { create, designs, bundle } from '../lib/storage'
it('mantém dados privados fora do manifesto padrão', () => {
  const b = { project: create('privado', 'segredo', designs[0]), records: [] }
  expect(JSON.stringify(manifest(b, false))).not.toContain('segredo')
  expect(bundle.parse(manifest(b, true).backup)).toEqual(b)
})
