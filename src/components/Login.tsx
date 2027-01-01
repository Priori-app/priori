import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardList,
  Cloud,
  Eye,
  EyeOff,
  Users,
} from 'lucide-react'
import { authError, cloudAuth, type AuthNotice } from '../lib/auth'
import { useAccessControl } from './AuthGate'

const tabs = [
  { id: 'login', label: 'Entrar', action: 'Entrar' },
  { id: 'cadastro', label: 'Criar conta', action: 'Criar conta' },
  {
    id: 'recuperar',
    label: 'Recuperar senha',
    action: 'Enviar link de recuperação',
  },
] as const
type Tab = (typeof tabs)[number]
const future = [
  { Icon: Cloud, label: 'Projetos de pesquisa em nuvem' },
  { Icon: ClipboardList, label: 'Histórico de triagens entre dispositivos' },
  { Icon: Users, label: 'Candidatura integrada aos projetos' },
]

export function Login({
  email,
  recovering,
  redirectNotice,
  checking,
  onRecovered,
}: {
  email: string | null
  recovering: boolean
  redirectNotice: AuthNotice | null
  checking: boolean
  onRecovered: () => void
}) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { enablePreview } = useAccessControl()
  const tab = tabs.find((item) => item.id === params.get('modo')) ?? tabs[0]
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<AuthNotice | null>(null)
  const [invalid, setInvalid] = useState<'email' | 'password'>()
  const emailInput = useRef<HTMLInputElement>(null)
  const passwordInput = useRef<HTMLInputElement>(null)
  const tabList = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setPassword('')
    setVisible(false)
    setNotice(null)
    setInvalid(undefined)
  }, [tab.id])

  function selectTab(next: Tab) {
    setParams({ modo: next.id }, { replace: true })
  }

  function navigateTabs(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const nextIndex = {
      ArrowLeft: (index + 2) % 3,
      ArrowRight: (index + 1) % 3,
      Home: 0,
      End: 2,
    }[event.key]
    if (nextIndex === undefined || busy) return
    event.preventDefault()
    selectTab(tabs[nextIndex])
    tabList.current?.querySelectorAll('button')[nextIndex]?.focus()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cloudAuth || busy || checking) return
    const recipient = address.trim()
    if (
      !recovering &&
      (!recipient || emailInput.current?.validity.typeMismatch)
    ) {
      setInvalid('email')
      setNotice({ kind: 'error', text: 'Informe um e-mail válido.' })
      emailInput.current?.focus()
      return
    }
    const changesPassword = recovering || tab.id === 'cadastro'
    if (
      (recovering || tab.id !== 'recuperar') &&
      (!password || (changesPassword && password.length < 6))
    ) {
      setInvalid('password')
      setNotice({
        kind: 'error',
        text: changesPassword
          ? 'Use uma senha com pelo menos 6 caracteres.'
          : 'Informe sua senha.',
      })
      passwordInput.current?.focus()
      return
    }
    setInvalid(undefined)
    setNotice(null)
    setBusy(true)
    try {
      if (recovering) {
        const { error } = await cloudAuth.updatePassword(password)
        if (error) setNotice({ kind: 'error', text: authError(error) })
        else {
          setNotice({ kind: 'success', text: 'Senha atualizada.' })
          onRecovered()
        }
      } else if (tab.id === 'recuperar') {
        const { error } = await cloudAuth.resetPassword(recipient)
        setNotice(
          error
            ? { kind: 'error', text: authError(error) }
            : {
                kind: 'success',
                text: 'Se houver uma conta para este e-mail, você receberá um link de recuperação. Abra-o neste navegador.',
              },
        )
      } else if (tab.id === 'cadastro') {
        const { data, error } = await cloudAuth.signUp(recipient, password)
        setNotice(
          error
            ? { kind: 'error', text: authError(error) }
            : {
                kind: 'success',
                text: data.session
                  ? 'Conta criada.'
                  : 'Se o cadastro estiver disponível para este e-mail, você receberá um link de confirmação. Abra-o neste navegador.',
              },
        )
      } else {
        const { error } = await cloudAuth.signIn(recipient, password)
        if (error) setNotice({ kind: 'error', text: authError(error) })
      }
      setPassword('')
      setVisible(false)
    } catch {
      setNotice({
        kind: 'error',
        text: 'Não foi possível conectar à autenticação. Tente novamente.',
      })
    } finally {
      setBusy(false)
    }
  }

  async function continueWithGoogle() {
    if (!cloudAuth || busy || checking) return
    setBusy(true)
    setNotice(null)
    try {
      const { error } = await cloudAuth.google()
      if (error) setNotice({ kind: 'error', text: authError(error) })
    } catch {
      setNotice({
        kind: 'error',
        text: 'Não foi possível abrir o login do Google.',
      })
    } finally {
      setBusy(false)
    }
  }

  const feedback = notice ?? redirectNotice
  const signedIn = Boolean(email && !recovering)
  const disabled = !cloudAuth || busy || checking
  return (
    <section className="login-layout" aria-labelledby="login-title">
      <div className="login-intro">
        <h1 id="login-title">Conta Priori</h1>
        <p>
          Use projetos locais ou entre com sua conta. Recursos colaborativos
          estão previstos para uma próxima etapa.
        </p>
        <h2>Recursos planejados</h2>
        <ul>
          {future.map(({ Icon, label }) => (
            <li key={label}>
              <Icon aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="panel login-card">
        {recovering ? (
          <h2>Defina uma nova senha</h2>
        ) : signedIn ? (
          <div>
            <h2>Sessão ativa</h2>
            <p className="muted">{email}</p>
          </div>
        ) : (
          <div
            className="login-tabs"
            ref={tabList}
            role="tablist"
            aria-label="Acesso à conta"
          >
            {tabs.map((item, i) => (
              <button
                type="button"
                role="tab"
                id={'tab-' + item.id}
                aria-selected={item === tab}
                aria-controls="account-form-panel"
                tabIndex={item === tab ? 0 : -1}
                disabled={busy}
                key={item.id}
                onClick={() => selectTab(item)}
                onKeyDown={(event) => navigateTabs(event, i)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        {!cloudAuth && (
          <p className="note">
            Autenticação em nuvem ainda não ativada neste ambiente.
          </p>
        )}
        {checking && (
          <p role="status" className="muted">
            Verificando o link de autenticação…
          </p>
        )}
        {!signedIn && (
          <div
            id="account-form-panel"
            role={recovering ? undefined : 'tabpanel'}
            aria-labelledby={recovering ? undefined : 'tab-' + tab.id}
          >
            <form className="stack" onSubmit={submit} noValidate>
              {!recovering && (
                <label>
                  E-mail
                  <input
                    ref={emailInput}
                    type="email"
                    autoComplete={tab.id === 'login' ? 'username' : 'email'}
                    value={address}
                    onChange={(event) => {
                      setAddress(event.target.value)
                      setInvalid(undefined)
                    }}
                    disabled={disabled}
                    required
                    aria-invalid={invalid === 'email'}
                    aria-describedby={
                      invalid === 'email' ? 'auth-feedback' : undefined
                    }
                    placeholder="voce@exemplo.com"
                  />
                </label>
              )}
              {(recovering || tab.id !== 'recuperar') && (
                <div className="password-control">
                  <label htmlFor="account-password">
                    {recovering ? 'Nova senha' : 'Senha'}
                  </label>
                  <div className="password-field">
                    <input
                      id="account-password"
                      ref={passwordInput}
                      type={visible ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        setInvalid(undefined)
                      }}
                      disabled={disabled}
                      required
                      aria-invalid={invalid === 'password'}
                      aria-describedby={
                        invalid === 'password' ? 'auth-feedback' : undefined
                      }
                      autoComplete={
                        !recovering && tab.id === 'login'
                          ? 'current-password'
                          : 'new-password'
                      }
                    />
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
                      disabled={disabled}
                      onClick={() => setVisible(!visible)}
                    >
                      {visible ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </div>
              )}
              <button
                type="submit"
                className="button primary"
                disabled={disabled}
              >
                {busy
                  ? 'Aguarde…'
                  : recovering
                    ? 'Salvar nova senha'
                    : tab.action}
              </button>
            </form>
          </div>
        )}
        {feedback && (
          <p
            id="auth-feedback"
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            className={'auth-feedback ' + feedback.kind}
          >
            {feedback.text}
          </p>
        )}
        {!recovering &&
          !signedIn &&
          tab.id === 'login' &&
          cloudAuth?.googleEnabled && (
            <button
              type="button"
              className="button google-login"
              disabled={disabled}
              onClick={() => void continueWithGoogle()}
            >
              Continuar com Google
            </button>
          )}
        {!signedIn && !recovering && (
          <button
            className="button"
            type="button"
            onClick={() => {
              enablePreview()
              navigate('/painel')
            }}
          >
            Usar ferramentas neste navegador
          </button>
        )}
        <Link className="button" to="/app/inicio">
          Abrir área de trabalho
        </Link>
        <Link className="guest-link" to={email ? '/painel' : '/ferramentas'}>
          {email ? 'Abrir meu painel' : 'Ver ferramentas em modo leitura'}{' '}
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
