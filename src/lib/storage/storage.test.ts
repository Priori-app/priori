import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import {
  create,
  commit,
  entry,
  page,
  migrate,
  backup,
  restore,
  clear,
  list,
  designs,
} from './index'
it('isola contas e projetos, recusa revisão antiga e restaura uma cópia', async () => {
  for (const d of designs) expect(create('a', 'Projeto', d).design).toBe(d)
  const p = create('a', 'A', designs[0])
  const saved = await commit(p, [entry(p.id, 'Referência')])
  await expect(commit(p)).rejects.toThrow()
  const copy = await restore('b', await backup(saved))
  expect(copy.id).not.toBe(p.id)
  expect((await page(copy)).total).toBe(1)
  await clear('a')
  expect(await list('a')).toHaveLength(0)
  expect(await list('b')).toHaveLength(1)
})
it('recusa legado inválido e não duplica migração', async () => {
  await expect(migrate([null, '{}', null])).rejects.toThrow()
  await migrate([null, '[]', null])
  await expect(migrate([null, '[]', null])).rejects.toThrow()
})

import { makeDraft } from '../search'
import { makeForest } from '../forest'
import { article } from '../screening'
it('converte busca, decisão e medidas do MVP e preserva cópia', async () => {
  await clear('local')
  const draft = makeDraft('PECO')
  draft.blocks[1].terms[0].text = 'Teste'
  const raw = [
    draft,
    [{ ...article('Estudo'), decision: 'include' }],
    makeForest(),
  ].map((v) => JSON.stringify(v))
  const p = await migrate(raw)
  expect(p.data['SinônimosExposição']).toBe('Teste')
  expect(p.data.measure).toBe('RR')
  expect((await page(p, 0)).rows[0].data.tituloindividual).toBe('Incluir')
  expect(JSON.parse(p.data.legacy)).toEqual(raw)
})

import { attachment } from './index'
it('verifica assinatura, proprietário e remoção de PDF', async () => {
  const p = create('pdf', 'PDF', designs[0])
  const r = entry(p.id, 'Relato')
  await commit(p, [r])
  const pdf = (s: string) => new Blob([s], { type: 'application/pdf' })
  await expect(attachment(p, r, pdf('ABC'))).rejects.toThrow()
  await expect(
    attachment(p, r, new Blob(['%PDF-'], { type: 'text/html' })),
  ).rejects.toThrow()
  await expect(
    attachment(
      p,
      r,
      new Blob(['%PDF-', new Uint8Array(25000000)], {
        type: 'application/pdf',
      }),
    ),
  ).rejects.toThrow()
  await attachment(p, r, pdf('%PDF-1.4'))
  expect((await attachment(p, r))?.size).toBe(8)
  await expect(attachment({ ...p, owner: 'outro' }, r)).rejects.toThrow()
  await attachment(p, r, null)
  expect(await attachment(p, r)).toBeUndefined()
})
