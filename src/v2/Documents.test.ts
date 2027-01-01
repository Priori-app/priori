import { it, expect } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import { create, designs } from '../lib/storage'
import { freeze, protocol, word } from './Documents'
it('congela a pergunta e escapa o XML do Word', async () => {
  const p = create('a', 'Teste', designs[0])
  p.data.Pergunta = 'A & B'
  const version = freeze(p, 'Protocolo', protocol).history[0]
  p.data.Pergunta = 'Outra'
  expect(
    strFromU8(unzipSync(await word(version.data))['word/document.xml']),
  ).toContain('A &amp; B')
})
