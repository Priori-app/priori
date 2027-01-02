import { lazy, Suspense } from 'react'
const Academy = lazy(() =>
  import('./v2/Extras').then((m) => ({ default: m.Academy })),
)
const Desk = lazy(() => import('./v2/Desk'))
const CloudProjects = lazy(() =>
  import('./v2/CloudProjects').then((m) => ({ default: m.CloudProjects })),
)
import {
  StrictMode,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  HashRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { ChevronDown, LogOut, Moon, Sun } from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import './v2/desk.css'
import { externalUrl, site } from './config/site'
import {
  authError,
  cloudAuth,
  cloudProjectClient,
  signedOut,
  type AuthNotice,
  type AuthState,
} from './lib/auth'
import { deviceScope } from './lib/storage/scope'
import { keys, readLocal, writeLocal } from './lib/browser'
import { type DecisionChange } from './lib/screening'
import {
  makeDraft,
  readDraft,
  searchExample,
  searchString,
  type Draft,
} from './lib/search'
import {
  lastToolKey,
  loginPath,
  researchTools,
  signupPath,
  workspaceStatus,
} from './lib/workspace'
import {
  AccessProvider,
  AuthGate,
  useAccessControl,
} from './components/AuthGate'
import { Forest } from './components/Forest'
import { Dashboard, Home, Legal } from './components/Institutional'
import { Login } from './components/Login'
import { Projects, Services } from './components/Marketplace'
import { Screening } from './components/Screening'
import { Search } from './components/Search'

const mainNav = [
  { path: '/', label: 'Início' },
  { path: '/ferramentas', label: 'Ferramentas' },
  { path: '/servicos', label: 'Serviços & Kits' },
  { path: '/projetos', label: 'Projetos' },
] as const

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 38 38" fill="none" aria-hidden="true">
      <path d="M19 3v32" stroke="currentColor" strokeWidth="1.4" />
      <path d="m4 19 15-8 15 8-15 8Z" fill="currentColor" />
      <path d="M19 12v14" stroke="var(--card)" strokeWidth="1.2" />
    </svg>
  )
}

function Workspace({
  draft,
  setDraft,
  screeningHistory,
}: {
  draft: Draft
  setDraft: (value: Draft) => void
  screeningHistory: RefObject<DecisionChange[]>
}) {
  const { pathname } = useLocation()
  const { canUse } = useAccessControl()
  const selected =
    researchTools.find((tool) => tool.path === pathname) ?? researchTools[0]
  const [, refresh] = useState(0)
  const saved = canUse ? readDraft(readLocal(keys.search)) : null
  const unsaved =
    canUse &&
    Boolean(searchString(draft)) &&
    JSON.stringify(draft) !== JSON.stringify(saved)
  const status = workspaceStatus(canUse)
  const onSave = () => refresh((version) => version + 1)

  useEffect(() => {
    if (canUse) writeLocal(lastToolKey, selected.path)
  }, [canUse, selected.path])

  useEffect(() => {
    window.addEventListener('storage', onSave)
    return () => window.removeEventListener('storage', onSave)
  }, [])

  return (
    <>
      <div className="workspace-heading">
        <h1>Ferramentas de pesquisa</h1>
      </div>
      <nav className="sub-nav" aria-label="Ferramentas de pesquisa">
        {researchTools.map((tool, i) => (
          <Link
            to={tool.path}
            key={tool.slug}
            aria-current={selected === tool ? 'page' : undefined}
          >
            {tool.tab}
            {status[i].badge && (
              <span className="pill tool-badge">{status[i].badge}</span>
            )}
          </Link>
        ))}
      </nav>
      <AuthGate>
        {selected.slug === 'triagem' ? (
          <Screening onSave={onSave} history={screeningHistory} />
        ) : selected.slug === 'forest-plot' ? (
          <Forest onSave={onSave} />
        ) : (
          <Search
            draft={draft}
            onChange={setDraft}
            unsaved={unsaved}
            onSave={onSave}
          />
        )}
      </AuthGate>
    </>
  )
}

function Layout({
  account,
  redirectNotice,
  checkingAuth,
  onRecovered,
}: {
  account: AuthState
  redirectNotice: AuthNotice | null
  checkingAuth: boolean
  onRecovered: () => void
}) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { canUse, preview, exitPreview } = useAccessControl()
  const screeningHistory = useRef<DecisionChange[]>([])
  const [anonymousDevice, setAnonymousDevice] = useState(false)
  const verifiedOwner = account.recovering ? undefined : account.id
  const scope = deviceScope(anonymousDevice ? undefined : verifiedOwner)
  const [theme, setTheme] = useState(() =>
    readLocal(keys.theme) === 'dark' ? 'dark' : 'light',
  )
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const orcid = externalUrl(site.orcid)
  const workspaceKey = canUse ? (account.email ?? 'prévia') : 'leitura'
  const [workInProgress, setWorkInProgress] = useState<{
    owner: string
    draft: Draft
  }>()
  const draft =
    workInProgress?.owner === workspaceKey
      ? workInProgress.draft
      : canUse
        ? (readDraft(readLocal(keys.search)) ?? makeDraft('PICO'))
        : searchExample('PubMed')

  useEffect(() => {
    screeningHistory.current = []
    setWorkInProgress(undefined)
  }, [workspaceKey])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const icon = document.querySelector<HTMLLinkElement>('#priori-favicon')
    if (icon)
      icon.href = icon.href.replace(
        /%23(?:1e3a5f|7da6cc)/gi,
        theme === 'dark' ? '%237DA6CC' : '%231E3A5F',
      )
  }, [theme])

  async function endSession() {
    if (preview) {
      exitPreview()
      navigate('/')
      return
    }
    if (!cloudAuth || signingOut) return
    setSigningOut(true)
    setSignOutError('')
    try {
      const { error } = await cloudAuth.signOut()
      if (error) setSignOutError(authError(error))
      else navigate('/')
    } catch {
      setSignOutError('Não foi possível sair. Tente novamente.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="app-shell">
      <a
        className="skip"
        href="#conteudo"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('conteudo')?.focus()
        }}
      >
        Ir para o conteúdo
      </a>
      <header className="topbar">
        <div className="container header-content">
          <Link className="brand" to="/" aria-label={site.brand + ' · Início'}>
            <Logo />
            <span>
              <strong>{site.brand}</strong>
              <small>{site.subtitle}</small>
            </span>
          </Link>
          <PublicMenu key={pathname}>
            {mainNav.map(({ path, label }) => (
              <NavLink end={path === '/'} key={path} to={path}>
                {label}
              </NavLink>
            ))}
            <NavLink to="/app/inicio">Área de trabalho</NavLink>
          </PublicMenu>
          <div className="header-actions">
            {account.email || preview ? (
              <details
                className="account-menu"
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.currentTarget.open = false
                    event.currentTarget.querySelector('summary')?.focus()
                  }
                }}
              >
                <summary
                  className="button"
                  title={account.email ?? 'Prévia local'}
                >
                  <span>{account.email ?? 'Prévia local'}</span>
                  <ChevronDown aria-hidden="true" />
                </summary>
                <div className="panel account-popover">
                  {account.email && <span>{account.email}</span>}
                  <Link
                    className="guest-link"
                    to="/painel"
                    onClick={(event) => {
                      const menu = event.currentTarget.closest('details')
                      if (menu) menu.open = false
                    }}
                  >
                    Meu painel
                  </Link>
                  <button
                    className="button"
                    disabled={signingOut}
                    onClick={() => void endSession()}
                  >
                    <LogOut />{' '}
                    {preview
                      ? 'Sair da prévia'
                      : signingOut
                        ? 'Saindo…'
                        : 'Sair'}
                  </button>
                  {signOutError && (
                    <p role="alert" className="auth-feedback error">
                      {signOutError}
                    </p>
                  )}
                </div>
              </details>
            ) : (
              <>
                <Link
                  className="button header-login"
                  to={loginPath}
                  aria-current={
                    pathname === '/entrar' && search !== '?modo=cadastro'
                      ? 'page'
                      : undefined
                  }
                >
                  Entrar
                </Link>
                <Link
                  className="button header-signup"
                  to={signupPath}
                  aria-current={
                    pathname === '/entrar' && search === '?modo=cadastro'
                      ? 'page'
                      : undefined
                  }
                >
                  Criar conta
                </Link>
              </>
            )}
            <button
              className="icon-button theme"
              aria-label={
                theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'
              }
              onClick={() => {
                const next = theme === 'dark' ? 'light' : 'dark'
                setTheme(next)
                writeLocal(keys.theme, next)
              }}
            >
              {theme === 'dark' ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main
        id="conteudo"
        className={
          'container main' +
          (pathname === '/ferramentas/forest-plot' ? ' forest-page' : '')
        }
        tabIndex={-1}
      >
        {account.issue && (
          <p className="note" role="status">
            {account.issue === 'expired'
              ? 'Sua sessão expirou. Entre novamente para acessar a conta.'
              : 'Não foi possível validar a sessão. Verifique a conexão e entre novamente.'}{' '}
            O espaço local anônimo continua disponível.
          </p>
        )}
        <Routes>
          <Route
            path="/academy"
            element={
              <Suspense fallback="Carregando…">
                <Academy />
              </Suspense>
            }
          />
          <Route
            path="/app/nuvem"
            element={
              <Suspense fallback="Carregando…">
                <CloudProjects
                  key={verifiedOwner ?? 'anonymous'}
                  owner={verifiedOwner}
                />
              </Suspense>
            }
          />
          <Route
            path="/app/*"
            element={
              <Suspense fallback="Carregando…">
                <Desk
                  key={scope.owner}
                  owner={scope.owner}
                  scopeControl={
                    <div className="cluster">
                      {verifiedOwner && (
                        <button
                          className="button"
                          onClick={() => setAnonymousDevice(!anonymousDevice)}
                        >
                          {anonymousDevice
                            ? 'Usar espaço local da conta'
                            : 'Usar espaço local anônimo'}
                        </button>
                      )}
                      {cloudProjectClient && (
                        <Link className="button" to="/app/nuvem">
                          Projetos em nuvem
                        </Link>
                      )}
                    </div>
                  }
                />
              </Suspense>
            }
          />
          <Route path="/" element={<Home />} />
          <Route
            path="/ferramentas/*"
            element={
              <Workspace
                key={workspaceKey}
                draft={draft}
                setDraft={(next) =>
                  setWorkInProgress({ owner: workspaceKey, draft: next })
                }
                screeningHistory={screeningHistory}
              />
            }
          />
          <Route path="/servicos" element={<Services />} />
          <Route path="/projetos" element={<Projects />} />
          <Route path="/privacidade" element={<Legal type="privacidade" />} />
          <Route path="/termos" element={<Legal type="termos" />} />
          <Route
            path="/painel"
            element={
              <Dashboard
                email={account.email}
                endSession={() => void endSession()}
                busy={signingOut}
                error={signOutError}
              />
            }
          />
          <Route
            path="/entrar"
            element={
              <Login
                email={account.email}
                recovering={account.recovering}
                redirectNotice={redirectNotice}
                checking={checkingAuth}
                onRecovered={onRecovered}
              />
            }
          />
          <Route
            path="*"
            element={
              <section className="stack">
                <h1>Página não encontrada</h1>
                <Link className="button" to="/">
                  Voltar ao início
                </Link>
              </section>
            }
          />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container footer-content">
          <span>
            <strong>{site.brand}</strong> · {site.subtitle}
          </span>
          <nav className="cluster" aria-label="Informações legais">
            <Link to="/privacidade">Privacidade</Link>
            <Link to="/termos">Termos</Link>
            {orcid && (
              <a href={orcid} target="_blank" rel="noreferrer">
                ORCID
              </a>
            )}
          </nav>
          <small>
            Responsável legal · {site.legal.name} ·{' '}
            <a href={'mailto:' + site.legal.email}>{site.legal.email}</a>
          </small>
        </div>
      </footer>
    </div>
  )
}

function App() {
  const navigate = useNavigate()
  const navigateRef = useRef(navigate)
  navigateRef.current = navigate
  const [account, setAccount] = useState<AuthState>(signedOut)
  const [redirectNotice, setRedirectNotice] = useState<AuthNotice | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(false)

  useEffect(() => {
    const auth = cloudAuth
    if (!auth) return
    const redirect = auth.finishRedirect()
    setCheckingAuth(true)
    const unsubscribe = auth.subscribe((state) => {
      setAccount(state)
      if (!redirect) setCheckingAuth(Boolean(state.checking))
    })
    let active = true
    if (redirect) {
      setCheckingAuth(true)
      navigateRef.current('/entrar', { replace: true })
      void redirect.then((notice) => {
        if (!active) return
        auth.cleanRedirect()
        setRedirectNotice(notice)
        setCheckingAuth(false)
      })
    }
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!account.expiresAt) return
    const remaining = Math.max(0, account.expiresAt * 1000 - Date.now())
    const timer = window.setTimeout(
      () =>
        setAccount((current) =>
          current.expiresAt === account.expiresAt
            ? { ...signedOut, issue: 'expired' }
            : current,
        ),
      Math.min(remaining, 2_147_483_647),
    )
    return () => window.clearTimeout(timer)
  }, [account.expiresAt])

  const sessionActive = Boolean(
    account.email && account.id && account.expiresAt * 1000 > Date.now(),
  )
  const authenticated = sessionActive && !account.recovering
  return (
    <AccessProvider authenticated={authenticated}>
      <Layout
        account={
          sessionActive ? account : { ...signedOut, issue: account.issue }
        }
        redirectNotice={redirectNotice}
        checkingAuth={checkingAuth}
        onRecovered={() =>
          setAccount((current) => ({ ...current, recovering: false }))
        }
      />
    </AccessProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

function PublicMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="public-menu">
      <button
        className="button public-menu-toggle"
        aria-expanded={open}
        aria-controls="public-nav"
        onClick={() => setOpen(!open)}
      >
        Menu
      </button>
      <nav
        id="public-nav"
        data-open={open}
        className="top-nav"
        aria-label="Navegação principal"
      >
        {children}
      </nav>
    </div>
  )
}
