import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, BarChart3, CheckCircle2, ChevronDown, ClipboardList, LogOut, Moon, Search as SearchIcon, Sun } from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { externalUrl, site } from './config/site'
import { authError, cloudAuth, type AuthNotice, type AuthState } from './lib/auth'
import { keys, readLocal, writeLocal } from './lib/browser'
import { readForest } from './lib/forest'
import { readArticles } from './lib/screening'
import { makeDraft, readDraft, searchString } from './lib/search'
import { Forest } from './components/Forest'
import { Login } from './components/Login'
import { Projects, Services } from './components/Marketplace'
import { Screening } from './components/Screening'
import { Search } from './components/Search'

const tools = [
  { path: '/ferramentas/busca', label: 'Construtor PICO/PECO', description: 'Estruture a pergunta e a string de busca.', Icon: SearchIcon },
  { path: '/ferramentas/triagem', label: 'Triagem de artigos', description: 'Organize decisões e contagens PRISMA.', Icon: ClipboardList },
  { path: '/ferramentas/forest-plot', label: 'Forest Plot', description: 'Sintetize efeitos e exporte a figura.', Icon: BarChart3 },
] as const
const mainNav = [
  { path: '/ferramentas', label: 'Ferramentas' },
  { path: '/servicos', label: 'Serviços & Kits' },
  { path: '/projetos', label: 'Projetos & Seleção' },
] as const
const studyCount = new Intl.NumberFormat('pt-BR')

function pathFromHash() {
  const path = location.hash.slice(1)
  return path === '/entrar' || mainNav.slice(1).some(item => item.path === path) || tools.some(tool => tool.path === path)
    ? path : tools[0].path
}

function Logo() {
  return <svg className="logo" viewBox="0 0 38 38" fill="none" aria-hidden="true">
    <path d="M19 3v32" stroke="currentColor" strokeWidth="1.4" />
    <path d="m4 19 15-8 15 8-15 8Z" fill="currentColor" />
    <path d="M19 12v14" stroke="var(--card)" strokeWidth="1.2" />
  </svg>
}

function AccountMenu({ email }: { email: string }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function signOut() {
    if (!cloudAuth || busy) return
    setBusy(true)
    setMessage('')
    try {
      const { error } = await cloudAuth.signOut()
      if (error) setMessage(authError(error))
    } catch {
      setMessage('Não foi possível sair. Tente novamente.')
    } finally { setBusy(false) }
  }

  return <details className="account-menu" onKeyDown={event => {
    if (event.key === 'Escape') {
      event.currentTarget.open = false
      event.currentTarget.querySelector('summary')?.focus()
    }
  }}>
    <summary className="button" title={email}><span>{email}</span><ChevronDown aria-hidden="true" /></summary>
    <div className="panel account-popover">
      <span>{email}</span>
      <button className="button" disabled={busy} onClick={() => void signOut()}><LogOut /> {busy ? 'Saindo…' : 'Sair'}</button>
      {message && <p role="alert" className="auth-feedback error">{message}</p>}
    </div>
  </details>
}

function App() {
  const [path, setPath] = useState(pathFromHash)
  const [theme, setTheme] = useState(() => readLocal(keys.theme) === 'dark' ? 'dark' : 'light')
  const [account, setAccount] = useState<AuthState>({ email: null, recovering: false })
  const [redirectNotice, setRedirectNotice] = useState<AuthNotice | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(false)
  const [searchDraft, setSearchDraft] = useState(() => readDraft(readLocal(keys.search)) ?? makeDraft('PICO'))
  const [, refresh] = useState(0)
  const onSave = () => refresh(version => version + 1)
  const toolsPage = path.startsWith('/ferramentas')
  const orcid = externalUrl(site.orcid)
  const savedSearch = readDraft(readLocal(keys.search))
  const unsavedSearch = Boolean(searchString(searchDraft)) && JSON.stringify(searchDraft) !== JSON.stringify(savedSearch)
  const articles = readArticles(readLocal(keys.screening)) ?? []
  const forest = readForest(readLocal(keys.forest))
  const forestRows = forest?.rows.filter(row => {
    const values = forest.mode === 'generic' ? [row.value, row.lower, row.upper] : [row.eventsA, row.totalA, row.eventsB, row.totalB]
    return Boolean(row.name.trim() || values.some(value => value.trim()))
  }).length ?? 0
  const statuses = [
    savedSearch ? 'Rascunho salvo · ' + savedSearch.database : 'Sem rascunho salvo',
    articles.length ? studyCount.format(articles.length) + (articles.length === 1 ? ' artigo salvo' : ' artigos salvos') : 'Nenhum artigo salvo',
    forestRows ? studyCount.format(forestRows) + (forestRows === 1 ? ' estudo salvo' : ' estudos salvos') : 'Nenhum estudo salvo',
  ]
  const isSaved = [Boolean(savedSearch), articles.length > 0, forestRows > 0]

  useEffect(() => {
    const change = () => {
      setPath(pathFromHash())
      setRedirectNotice(null)
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('storage', onSave)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('storage', onSave)
    }
  }, [])

  useEffect(() => {
    const auth = cloudAuth
    if (!auth) return
    const unsubscribe = auth.subscribe(setAccount)
    const redirect = auth.finishRedirect()
    let mounted = true
    if (redirect) {
      setPath('/entrar')
      setCheckingAuth(true)
      void redirect.then(notice => {
        if (!mounted) return
        auth.cleanRedirect()
        setPath('/entrar')
        setRedirectNotice(notice)
        setCheckingAuth(false)
      })
    }
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const icon = document.querySelector<HTMLLinkElement>('#priori-favicon')
    if (icon) icon.href = icon.href.replace(/%23(?:1e3a5f|7da6cc)/gi, theme === 'dark' ? '%237DA6CC' : '%231E3A5F')
  }, [theme])

  return <div className="app-shell">
    <a className="skip" href="#conteudo" onClick={event => { event.preventDefault(); document.getElementById('conteudo')?.focus() }}>Ir para o conteúdo</a>
    <header className="topbar">
      <div className="container header-content">
        <a className="brand" href="#/ferramentas" aria-label={site.brand + ' · Início'}>
          <Logo /><span><strong>{site.brand}</strong><small>{site.subtitle}</small></span>
        </a>
        <nav className="top-nav" aria-label="Navegação principal">
          {mainNav.map(({ path: navPath, label }) => <a key={navPath} href={'#' + navPath}
            aria-current={path.startsWith(navPath) ? 'page' : undefined}>{label}</a>)}
        </nav>
        <div className="header-actions">
          {account.email ? <AccountMenu email={account.email} /> : <a className="button header-login" href="#/entrar"
            aria-current={path === '/entrar' ? 'page' : undefined}>Entrar</a>}
          <button className="icon-button theme" aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'} onClick={() => {
            const next = theme === 'dark' ? 'light' : 'dark'
            setTheme(next)
            writeLocal(keys.theme, next)
          }}>{theme === 'dark' ? <Sun /> : <Moon />}</button>
        </div>
      </div>
    </header>
    <main id="conteudo" className="container main" tabIndex={-1}>
      {toolsPage ? <>
        <section className="hero" aria-labelledby="tools-heading">
          <h1 id="tools-heading">Ferramentas de pesquisa</h1>
          <p>{site.tagline}</p>
        </section>
        <nav className="tool-grid" aria-label="Acesso rápido às ferramentas">
          {tools.map(({ path: toolPath, label, description, Icon }, i) => <a key={toolPath} href={'#' + toolPath}
            className="tool-card" aria-current={path === toolPath ? 'page' : undefined}>
            <Icon className="tool-symbol" aria-hidden="true" />
            <strong>{label}</strong><ArrowRight className="tool-arrow" aria-hidden="true" />
            <span className="tool-description">{description}</span>
            <span className="tool-status">{isSaved[i] ? <CheckCircle2 aria-hidden="true" /> : <i aria-hidden="true" />} {statuses[i]}</span>
          </a>)}
        </nav>
        <nav className="sub-nav" aria-label="Ferramentas de pesquisa">
          {tools.map((tool, i) => <a href={'#' + tool.path} key={tool.path} aria-current={path === tool.path ? 'page' : undefined}>
            {['PICO / PECO', 'Triagem', 'Forest Plot'][i]}
          </a>)}
        </nav>
        {path === tools[1].path ? <Screening onSave={onSave} /> : path === tools[2].path ? <Forest onSave={onSave} /> :
          <Search draft={searchDraft} onChange={setSearchDraft} unsaved={unsavedSearch} onSave={onSave} />}
      </> : path === '/entrar' ? <Login email={account.email} recovering={account.recovering} redirectNotice={redirectNotice}
        checking={checkingAuth} onRecovered={() => setAccount(current => ({ ...current, recovering: false }))} />
        : path === '/servicos' ? <Services /> : <Projects />}
    </main>
    <footer className="footer"><div className="container footer-content">
      <span><strong>{site.brand}</strong> · {site.subtitle}</span>
      <span>Dados das ferramentas armazenados neste navegador.</span>
      {orcid && <a href={orcid} target="_blank" rel="noreferrer">ORCID</a>}
    </div></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
