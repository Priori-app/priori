import { BarChart3, ClipboardList, Search } from 'lucide-react'
import { keys, readLocal } from './browser'
import { readForest } from './forest'
import { readArticles } from './screening'
import { readDraft } from './search'

export const researchTools = [
  { slug: 'busca', path: '/ferramentas/busca', tab: 'PICO / PECO', label: 'Construtor PICO/PECO', description: 'Estruture a pergunta e monte uma estratégia de busca por base bibliográfica.', Icon: Search },
  { slug: 'triagem', path: '/ferramentas/triagem', tab: 'Triagem', label: 'Triagem PRISMA', description: 'Classifique artigos, acompanhe o progresso e registre os motivos de exclusão.', Icon: ClipboardList },
  { slug: 'forest-plot', path: '/ferramentas/forest-plot', tab: 'Forest Plot', label: 'Forest Plot', description: 'Combine estimativas e exporte o gráfico para o manuscrito.', Icon: BarChart3 },
] as const

export const signupPath = '/entrar?modo=cadastro'
export const loginPath = '/entrar?modo=login'
export const lastToolKey = 'priori:last-tool:v1'
const format = new Intl.NumberFormat('pt-BR')

export function workspaceStatus(allowed: boolean) {
  const search = allowed ? readDraft(readLocal(keys.search)) : null
  const articles = allowed ? readArticles(readLocal(keys.screening)) ?? [] : []
  const forest = allowed ? readForest(readLocal(keys.forest)) : null
  const rows = forest?.rows.filter(row => {
    const values = forest.mode === 'generic' ? [row.value, row.lower, row.upper] : [row.eventsA, row.totalA, row.eventsB, row.totalB]
    return Boolean(row.name.trim() || values.some(value => value.trim()))
  }).length ?? 0
  const screened = articles.filter(article => article.decision !== 'pending').length
  const total = format.format(articles.length)
  const studies = format.format(rows)
  return [
    { badge: search ? 'rascunho' : '', text: search ? 'Rascunho salvo · ' + search.database : 'Sem rascunho salvo' },
    { badge: articles.length ? total + (articles.length === 1 ? ' artigo' : ' artigos') : '',
      text: articles.length ? format.format(screened) + ' de ' + total + ' artigos triados' : 'Nenhum artigo salvo' },
    { badge: rows ? studies + (rows === 1 ? ' estudo' : ' estudos') : '',
      text: rows ? studies + (rows === 1 ? ' estudo salvo' : ' estudos salvos') : 'Nenhum estudo salvo' },
  ]
}
