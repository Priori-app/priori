export const columns = [
  ['title', 'Título'], ['abstract', 'Resumo'], ['year', 'Ano'],
  ['author', 'Autor/Revista'], ['doi', 'DOI'],
] as const
export type Column = typeof columns[number][0]
export type Decision = 'pending' | 'include' | 'exclude' | 'maybe'
export const labels: Record<Decision, string> = { pending: 'Pendente', include: 'Incluído', exclude: 'Excluído', maybe: 'Dúvida' }
export const reasons = ['População inelegível', 'Intervenção/exposição inelegível', 'Desfecho inelegível', 'Desenho inelegível', 'Duplicata', 'Outro']
export const maxArticles = 5000

export type Article = Record<Column, string> & {
  id: string; decision: Decision; reason: string; example: boolean
}

export type DecisionChange = Pick<Article, 'id' | 'decision' | 'reason'>

export function article(title: string): Article {
  return { id: crypto.randomUUID(), title, abstract: '', year: '', author: '', doi: '', decision: 'pending', reason: '', example: false }
}

export function readArticles(source: unknown): Article[] | null {
  if (!Array.isArray(source) || source.length > maxArticles) return null
  const ids = new Set<string>()
  for (const item of source) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id || ids.has(item.id)
      || !columns.every(([key]) => typeof item[key] === 'string') || !item.title.trim()
      || typeof item.decision !== 'string' || !Object.hasOwn(labels, item.decision) || typeof item.reason !== 'string'
      || typeof item.example !== 'boolean') return null
    ids.add(item.id)
  }
  return source.map(({ id, title, abstract, year, author, doi, decision, reason, example }) =>
    ({ id, title, abstract, year, author, doi, decision, reason, example }))
}

function parse(text: string, separator: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let state: 'start' | 'plain' | 'quoted' | 'closed' = 'start'
  function endCell() {
    row.push(cell)
    cell = ''
    state = 'start'
  }
  function endRow() {
    endCell()
    if (row.some(value => value.trim())) rows.push(row)
    row = []
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (state === 'quoted') {
      if (char !== '"') cell += char
      else if (text[i + 1] === '"') {
        cell += '"'
        i++
      } else state = 'closed'
    } else if (char === separator) endCell()
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      endRow()
    } else if (char === '"' && state === 'start' && !cell.trim()) {
      cell = ''
      state = 'quoted'
    } else if (state === 'closed') {
      if (char !== ' ' && char !== '\t') throw new Error('Há caracteres após o fechamento de um campo entre aspas.')
    } else {
      cell += char
      if (char.trim()) state = 'plain'
    }
  }
  if (state === 'quoted') throw new Error('O CSV contém um campo com aspas abertas.')
  endRow()
  return rows
}

export function parseCsv(source: string, limit = maxArticles): string[][] {
  const text = source.replace(/^\uFEFF/, '')
  // Detecta o delimitador pelo primeiro registro lógico, ignorando campos entre aspas.
  const counts = new Map([ [',', 0], [';', 0], ['\t', 0] ])
  let quoted = false
  let hasContent = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    if (quoted) continue
    if ((char === '\r' || char === '\n') && hasContent) break
    if (counts.has(char)) counts.set(char, (counts.get(char) ?? 0) + 1)
    if (char.trim() || char === '\t') hasContent = true
  }
  const [delimiter] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
  const rows = parse(text, delimiter)
  if (rows.length < 2) throw new Error('O CSV precisa de uma linha de cabeçalho e pelo menos um registro.')
  if (rows.length - 1 > limit) throw new Error('Limite de registros excedido: '+limit)
  if (rows.some(row => row.length !== rows[0].length)) throw new Error('O CSV contém linhas com uma quantidade diferente de colunas.')
  return rows
}

export function normalized(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
}

export function suggestedMapping(header: string[]): Record<Column, number> {
  const aliases: Record<Column, string[]> = {
    title: ['titulo', 'title', 'article title'],
    abstract: ['resumo', 'abstract'],
    year: ['ano', 'year', 'publication year'],
    author: ['autor/revista', 'autor', 'autores', 'author', 'authors', 'revista', 'journal', 'source title'],
    doi: ['doi', 'digital object identifier'],
  }
  return Object.fromEntries(columns.map(([key]) =>
    [key, header.findIndex(label => aliases[key].includes(normalized(label.trim())))])) as Record<Column, number>
}

function csvCell(text: string) {
  // Evita a interpretação de dados importados como fórmulas em planilhas.
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function exportCsv(items: Article[]) {
  return '\uFEFF' + [
    [...columns.map(([, label]) => label), 'Decisão', 'Motivo', 'Exemplo'],
    ...items.map(item => [...columns.map(([key]) => item[key]), labels[item.decision], item.reason, item.example ? 'Sim' : 'Não']),
  ].map(row => row.map(csvCell).join(',')).join('\r\n')
}

export function exampleArticles(): Article[] {
  return [
    ['Empagliflozina e hospitalização por insuficiência cardíaca', 'Ensaio fictício com adultos com diabetes tipo 2 e acompanhamento de 24 meses.', '2023'],
    ['Perfil lipídico após intervenção dietética', 'Coorte fictícia em adultos sem tratamento com inibidores de SGLT2.', '2021'],
    ['Uso de dapagliflozina em diabetes tipo 2', 'Resumo fictício sem detalhes suficientes sobre o grupo de comparação.', '2024'],
    ['Risco cardiometabólico em adolescentes', 'Estudo fictício transversal de prevalência em população pediátrica.', '2022'],
    ['Inibidores de SGLT2 e eventos cardiovasculares', 'Ensaio fictício controlado por placebo com desfecho cardiovascular composto.', '2025'],
  ].map(([title, abstract, year], i) => ({ id: 'priori-exemplo-v1-' + (i + 1), title, abstract, year, author: 'Revista fictícia ' + (i + 1), doi: '', decision: 'pending', reason: '', example: true }))
}

export function missingExamples(items: Article[]): Article[] {
  const ids = new Set(items.map(item => item.id))
  // Versões anteriores atribuíam um UUID a cada exemplo.
  const legacyTitles = new Set(items.filter(item => item.example).map(item => item.title))
  return exampleArticles().filter(item => !ids.has(item.id) && !legacyTitles.has(item.title))
}
