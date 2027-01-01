import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, BarChart3, BookOpen, CheckCircle2, ClipboardList, Moon, Search as SearchIcon, Sun, Users } from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { externalUrl, site } from './config/site'
import { keys, readLocal, writeLocal } from './lib/browser'
import { readForest } from './lib/forest'
import { readArticles } from './lib/screening'
import { readDraft } from './lib/search'
import { Forest } from './components/Forest'
import { Projects, Services } from './components/Marketplace'
import { Screening } from './components/Screening'
import { Search } from './components/Search'

const tools = [
  { path: '/ferramentas/busca', label: 'Construtor PICO/PECO', description: 'Estruture a pergunta e a string de busca.', Icon: SearchIcon },
  { path: '/ferramentas/triagem', label: 'Triagem de artigos', description: 'Organize decisões e contagens PRISMA.', Icon: ClipboardList },
  { path: '/ferramentas/forest-plot', label: 'Forest Plot', description: 'Sintetize efeitos e exporte a figura.', Icon: BarChart3 },
] as const
const mainNav = [
  { path: '/ferramentas', label: 'Ferramentas', Icon: SearchIcon },
  { path: '/servicos', label: 'Serviços & Kits', Icon: BookOpen },
  { path: '/projetos', label: 'Projetos & Seleção', Icon: Users },
] as const
const studyCount = new Intl.NumberFormat('pt-BR')

function pathFromHash() {
  const path = location.hash.slice(1)
  return mainNav.slice(1).some(item => item.path === path) || tools.some(tool => tool.path === path) ? path : tools[0].path
}

function Logo() {
  return <svg className="logo" viewBox="0 0 38 38" fill="none" aria-hidden="true">
    <path d="M19 3v32" stroke="currentColor" strokeWidth="1.4" />
    <path d="m4 19 15-8 15 8-15 8Z" fill="currentColor" />
    <path d="M19 12v14" stroke="var(--card)" strokeWidth="1.2" />
  </svg>
}

function App() {
  const [path, setPath] = useState(pathFromHash)
  const [theme, setTheme] = useState(() => {
    const saved = readLocal(keys.theme)
    return saved === 'dark' || saved === 'light' ? saved : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  const [, refresh] = useState(0)
  const onSave = () => refresh(version => version + 1)
  const toolsPage = path.startsWith('/ferramentas')
  const orcid = externalUrl(site.orcid)
  const draft = readDraft(readLocal(keys.search))
  const articles = readArticles(readLocal(keys.screening)) ?? []
  const forest = readForest(readLocal(keys.forest))
  const forestRows = forest?.rows.filter(row => {
    const values = forest.mode === 'generic' ? [row.value, row.lower, row.upper] : [row.eventsA, row.totalA, row.eventsB, row.totalB]
    return Boolean(row.name.trim() || values.some(value => value.trim()))
  }).length ?? 0
  const statuses = [
    draft ? 'Rascunho salvo · ' + draft.database : 'Sem rascunho salvo',
    articles.length ? studyCount.format(articles.length) + (articles.length === 1 ? ' artigo salvo' : ' artigos salvos') : 'Nenhum artigo salvo',
    forestRows ? studyCount.format(forestRows) + (forestRows === 1 ? ' estudo salvo' : ' estudos salvos') : 'Nenhum estudo salvo',
  ]
  const isSaved = [Boolean(draft), articles.length > 0, forestRows > 0]

  useEffect(() => {
    const change = () => setPath(pathFromHash())
    window.addEventListener('hashchange', change)
    window.addEventListener('storage', onSave)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('storage', onSave)
    }
  }, [])

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  return <div className="app-shell">
    <a className="skip" href="#conteudo" onClick={event => { event.preventDefault(); document.getElementById('conteudo')?.focus() }}>Ir para o conteúdo</a>
    <header className="topbar">
      <div className="container header-content">
        <a className="brand" href={'#' + tools[0].path} aria-label={site.brand + ' · Início'}>
          <Logo /><span><strong>{site.brand}</strong><small>{site.subtitle}</small></span>
        </a>
        <nav className="top-nav" aria-label="Navegação principal">
          {mainNav.map(({ path: navPath, label, Icon }) => <a key={navPath} href={'#' + (navPath === '/ferramentas' ? tools[0].path : navPath)}
            aria-current={path.startsWith(navPath) ? 'page' : undefined}><Icon aria-hidden="true" />{label}</a>)}
        </nav>
        <button className="icon-button theme" aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'} onClick={() => {
          const next = theme === 'dark' ? 'light' : 'dark'
          setTheme(next)
          writeLocal(keys.theme, next)
        }}>{theme === 'dark' ? <Sun /> : <Moon />}</button>
      </div>
    </header>
    <main id="conteudo" className="container main" tabIndex={-1}>
      {toolsPage ? <>
        <section className="hero" aria-labelledby="tools-heading">
          <div className="hero-copy">
            <h1 id="tools-heading">Ferramentas de pesquisa</h1>
            <p>{site.tagline}</p>
          </div>
          <div className="hero-mark" aria-hidden="true"><i /><i /><i /><i /><b /></div>
        </section>
        <nav className="card-grid tool-grid" aria-label="Acesso rápido às ferramentas">
          {tools.map(({ path: toolPath, label, description, Icon }, i) => <a key={toolPath} href={'#' + toolPath}
            className="tool-card" aria-current={path === toolPath ? 'page' : undefined}>
            <div className="tool-top"><span className="tool-icon"><Icon aria-hidden="true" /></span><ArrowRight className="tool-arrow" aria-hidden="true" /></div>
            <strong>{label}</strong><span className="tool-description">{description}</span>
            <span className="tool-status">{isSaved[i] ? <CheckCircle2 aria-hidden="true" /> : <i aria-hidden="true" />} {statuses[i]}</span>
          </a>)}
        </nav>
        <nav className="sub-nav" aria-label="Ferramentas de pesquisa">
          {tools.map((tool, i) => <a href={'#' + tool.path} key={tool.path} aria-current={path === tool.path ? 'page' : undefined}>
            {['PICO / PECO', 'Triagem', 'Forest Plot'][i]}
          </a>)}
        </nav>
        {path === tools[1].path ? <Screening onSave={onSave} /> : path === tools[2].path ? <Forest onSave={onSave} /> : <Search onSave={onSave} />}
      </> : path === '/servicos' ? <Services /> : <Projects />}
    </main>
    <footer className="footer"><div className="container footer-content">
      <span><strong>{site.brand}</strong> · {site.subtitle}</span>
      <span>Dados das ferramentas armazenados neste navegador.</span>
      {orcid && <a href={orcid} target="_blank" rel="noreferrer">ORCID</a>}
    </div></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
