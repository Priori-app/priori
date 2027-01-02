import { createClient, type AuthError } from '@supabase/supabase-js'
import { publicSupabaseConfig, safeCallbackLocation } from './authConfig'
const publicUrl = import.meta.env.VITE_SUPABASE_URL
const config = publicUrl
  ? publicSupabaseConfig(
      publicUrl,
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
    )
  : null
export const localPreviewAvailable = !config
const supabase = config
  ? createClient(config.url, config.key, {
      auth: { flowType: 'pkce', detectSessionInUrl: false },
      db: { timeout: 12000 },
    })
  : null
const client = supabase?.auth
export const cloudProjectClient =
  import.meta.env.VITE_SUPABASE_CLOUD_PROJECTS === 'true' && config?.loopback
    ? supabase
    : null
const recoveryKey = 'priori:auth:password-recovery'
let recoveryUser: string | null = null
try {
  recoveryUser = sessionStorage.getItem(recoveryKey)
} catch {
  /* A sessão em memória ainda pode ser usada. */
}

function setRecoveryUser(user: string | null) {
  recoveryUser = user
  try {
    if (user) sessionStorage.setItem(recoveryKey, user)
    else sessionStorage.removeItem(recoveryKey)
  } catch {
    /* O identificador continua em memória. */
  }
}

function redirectTo() {
  return location.origin + location.pathname
}

export type AuthState = {
  id?: string
  email: string | null
  recovering: boolean
  expiresAt: number
  checking?: boolean
  issue?: 'verification' | 'expired'
}
export const signedOut: AuthState = {
  email: null,
  recovering: false,
  expiresAt: 0,
}
export type AuthNotice = { kind: 'error' | 'success'; text: string }

export function authError(error: AuthError) {
  switch (error.code) {
    case 'invalid_credentials':
      return 'E-mail ou senha incorretos.'
    case 'email_not_confirmed':
      return 'Confirme seu e-mail antes de entrar.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
    case 'weak_password':
      return 'A senha não atende aos requisitos deste ambiente. Use uma senha mais forte.'
    case 'same_password':
      return 'Escolha uma senha diferente da atual.'
    case 'signup_disabled':
      return 'A criação de contas está desativada neste ambiente.'
    case 'session_not_found':
    case 'session_expired':
      return 'Sua sessão expirou. Entre novamente.'
    default:
      return 'Não foi possível concluir a operação. Tente novamente em instantes.'
  }
}

let redirectResult: Promise<AuthNotice | null> | undefined

export const cloudAuth = client
  ? {
      googleEnabled: import.meta.env.VITE_SUPABASE_GOOGLE_ENABLED === 'true',
      signIn: (email: string, password: string) =>
        client.signInWithPassword({ email, password }),
      signUp: (email: string, password: string) =>
        client.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectTo() },
        }),
      resetPassword: (email: string) =>
        client.resetPasswordForEmail(email, { redirectTo: redirectTo() }),
      google: () =>
        client.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: redirectTo() },
        }),
      signOut: () => client.signOut({ scope: 'local' }),

      async updatePassword(password: string) {
        const result = await client.updateUser({ password })
        if (!result.error) setRecoveryUser(null)
        return result
      },

      subscribe(listener: (state: AuthState) => void) {
        let revision = 0
        let rememberedToken = ''
        let verifiedEmail: string | null = null
        let currentUserId: string | null = null
        const { data } = client.onAuthStateChange((event, session) => {
          const current = ++revision
          if (event === 'PASSWORD_RECOVERY' && session)
            setRecoveryUser(session.user.id)
          if (!session || event === 'SIGNED_OUT') {
            setRecoveryUser(null)
            currentUserId = null
            rememberedToken = ''
            verifiedEmail = null
            listener(signedOut)
            return
          }
          const {
            access_token: token,
            user,
            expires_at: expiresAt = 0,
          } = session
          if (currentUserId !== user.id) {
            listener({ ...signedOut, checking: true })
            currentUserId = user.id
            rememberedToken = ''
            verifiedEmail = null
          }
          const publish = (email: string | null) =>
            listener(
              email
                ? {
                    id: user.id,
                    email,
                    recovering: user.id === recoveryUser,
                    expiresAt,
                  }
                : {
                    ...signedOut,
                    issue:
                      expiresAt * 1000 <= Date.now()
                        ? 'expired'
                        : 'verification',
                  },
            )
          if (verifiedEmail && rememberedToken === token) {
            publish(verifiedEmail)
            return
          }
          // A sessão do armazenamento só libera a edição após validação no Supabase.
          // Execute fora do callback síncrono do SDK para evitar disputa pelo lock de Auth.
          window.setTimeout(async () => {
            if (revision !== current) return
            try {
              const { data: verified, error } = await client.getUser(token)
              if (revision !== current) return
              verifiedEmail =
                !error && verified.user?.id === user.id
                  ? (verified.user.email ?? null)
                  : null
              rememberedToken = verifiedEmail ? token : ''
              publish(verifiedEmail)
            } catch {
              if (revision === current) publish(null)
            }
          }, 0)
        })
        return () => {
          revision++
          data.subscription.unsubscribe()
        }
      },

      finishRedirect() {
        // O código PKCE chega na query. O fragmento fica reservado para as rotas da SPA.
        const current = new URL(location.href)
        const code = current.searchParams.get('code')
        const fragment = new URLSearchParams(current.hash.slice(1))
        const failed =
          current.searchParams.has('error') || fragment.has('error')
        if (!code && !failed) {
          cleanCallback()
          return redirectResult ?? null
        }
        cleanCallback()

        redirectResult ??= (async () => {
          const invalid: AuthNotice = {
            kind: 'error',
            text: 'O link de autenticação falhou ou expirou. Solicite outro e abra-o no mesmo navegador.',
          }
          try {
            if (failed || !code) return invalid
            const { data, error } = await client.exchangeCodeForSession(code)
            if (error || !data.session) return invalid
            return data.session.user.id === recoveryUser
              ? null
              : { kind: 'success', text: 'Autenticação concluída.' }
          } catch {
            return invalid
          }
        })()

        return redirectResult
      },

      cleanRedirect() {
        cleanCallback()
      },
    }
  : null

function cleanCallback() {
  const cleaned = safeCallbackLocation(location.href)
  if (cleaned.href !== location.href)
    history.replaceState(history.state, '', cleaned)
}
