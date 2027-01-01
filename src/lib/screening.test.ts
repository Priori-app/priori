import { describe, expect, it } from 'vitest'
import { exampleArticles, exportCsv, missingExamples, parseCsv, suggestedMapping, type Article } from './screening'

describe('CSV de triagem', () => {
  it('mantém vírgulas, aspas duplas e quebras de linha dentro de campos', () => {
    expect(parseCsv('\uFEFFTítulo,Resumo,Ano\r\n"Estudo, alfa","Primeira linha\r\nDisse ""controle"".",2024\r\n'))
      .toEqual([['Título', 'Resumo', 'Ano'], ['Estudo, alfa', 'Primeira linha\r\nDisse "controle".', '2024']])
  })

  it('aceita ponto e vírgula e sugere colunas em português', () => {
    const [headers, row] = parseCsv('Resumo;DOI;Título\n"Texto; adicional";10.1/exemplo;Estudo')
    expect(suggestedMapping(headers)).toEqual({ title: 2, abstract: 0, doi: 1, year: -1, author: -1 })
    expect(row[0]).toBe('Texto; adicional')
  })

  it('rejeita aspas abertas e registros com colunas faltando', () => {
    expect(() => parseCsv('Título,Resumo\nEstudo,"Texto')).toThrow()
    expect(() => parseCsv('Título,Resumo\nEstudo')).toThrow()
  })

  it('neutraliza conteúdo interpretável como fórmula e preserva a decisão', () => {
    const item: Article = { id: '1', title: '=1+1', abstract: '', year: '', author: '', doi: '', decision: 'exclude', reason: 'Duplicata', example: false }
    expect(parseCsv(exportCsv([item]))[1]).toEqual(["'=1+1", '', '', '', '', 'Excluído', 'Duplicata', 'Não'])
  })
})

it('carrega apenas exemplos ausentes, incluindo registros com IDs antigos', () => {
  const sample = exampleArticles()
  expect(sample.map(item => item.id)).toEqual(exampleArticles().map(item => item.id))
  expect(missingExamples(sample)).toEqual([])
  const legacy = [{ ...sample[0], id: 'uuid-da-versao-anterior', decision: 'include' as const }]
  expect(missingExamples(legacy).map(item => item.id)).toEqual(sample.slice(1).map(item => item.id))
})
