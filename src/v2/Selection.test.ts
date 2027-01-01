import { expect, it } from 'vitest'
import { entry } from '../lib/storage'
import { screeningReport } from './Selection'
import { counts, audit } from './Prisma'
it('consolida decisões finais sem confundir relatórios, estudos, dúvidas ou duplicatas', () => {
  const a = entry('p', 'Relatório A', {
    source: 'PubMed',
    tituloA: 'Incluir',
    tituloB: 'Excluir',
    tituloconsenso: 'Incluir',
    recovery: 'Recuperado',
    textoA: 'Incluir',
    textoB: 'Incluir',
  })
  const b = {
    ...entry('p', 'Relatório B', { ...a.data, source: 'BVS' }),
    study: a.study,
  }
  const c = entry('p', 'Excluído', {
    ...a.data,
    textoA: 'Excluir',
    textoB: 'Excluir',
    textoAwhy: 'Outro',
    textoBwhy: 'Outro',
  })
  const d = entry('p', 'Dúvida', { tituloA: 'Dúvida', tituloB: 'Dúvida' })
  const e = entry('p', 'Duplicata', { duplicate: a.id })
  const rows = [a, b, c, d, e]
  expect(
    screeningReport(rows, true).map((r) => [r.source, r.decision, r.reason]),
  ).toEqual([
    ['PubMed', 'Incluído', ''],
    ['BVS', 'Incluído', ''],
    ['PubMed', 'Excluído', 'Outro'],
  ])
  const totals = counts(rows, true)
  expect(totals).toEqual([5, 1, 3, 0, 3, 0, 3, 1, 2, 1])
  expect(audit(totals)).toHaveLength(1)
  expect(
    audit(
      counts(
        rows.filter((row) => row !== d),
        true,
      ),
    ),
  ).toEqual([])
})
