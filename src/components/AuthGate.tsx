import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { localPreviewAvailable } from '../lib/auth'

const previewKey = 'priori:local-preview'
type Access = {
  canUse: boolean
  preview: boolean
  enablePreview: () => void
  exitPreview: () => void
  requestAccess: () => void
  requireAccess: () => boolean
}

const AccessContext = createContext<Access | null>(null)

export function AccessProvider({
  authenticated,
  children,
}: {
  authenticated: boolean
  children: ReactNode
}) {
  const [localPreview, setLocalPreview] = useState(() => {
    try {
      return sessionStorage.getItem(previewKey) === 'on'
    } catch {
      return false
    }
  })
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const preview = localPreview && !authenticated
  const canUse = authenticated || preview
  const accessRef = useRef(canUse)
  accessRef.current = canUse

  function togglePreview(enabled: boolean) {
    accessRef.current = enabled
    setLocalPreview(enabled)
    setOpen(false)
    try {
      if (enabled) sessionStorage.setItem(previewKey, 'on')
      else sessionStorage.removeItem(previewKey)
    } catch {
      /* A prévia continua disponível na navegação atual. */
    }
  }

  const requestAccess = useCallback(() => {
    if (!accessRef.current) setOpen(true)
  }, [])
  const requireAccess = useCallback(() => {
    if (accessRef.current) return true
    requestAccess()
    return false
  }, [requestAccess])

  useEffect(() => {
    const modal = dialog.current
    if (!modal) return
    if (open && !canUse && !modal.open) modal.showModal()
    else if ((!open || canUse) && modal.open) modal.close()
  }, [open, canUse])

  return (
    <AccessContext.Provider
      value={{
        canUse,
        preview,
        requireAccess,
        requestAccess,
        enablePreview: () => togglePreview(true),
        exitPreview: () => togglePreview(false),
      }}
    >
      {children}
      <dialog
        className="access-dialog panel"
        ref={dialog}
        aria-labelledby="access-title"
        onClose={() => setOpen(false)}
      >
        <div className="stack">
          <div className="dialog-heading">
            <h2 id="access-title">Como você quer usar a Priori?</h2>
            <button
              type="button"
              className="icon-button"
              autoFocus
              aria-label="Fechar"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
          </div>
          <p className="muted">
            Use a edição, a importação e a exportação neste dispositivo. A conta
            é opcional para trabalhar localmente.
          </p>
          <div className="cluster">
            <Link
              className="button primary"
              to="/entrar?modo=cadastro"
              onClick={() => setOpen(false)}
            >
              Criar conta gratuita
            </Link>
            <Link
              className="button"
              to="/entrar?modo=login"
              onClick={() => setOpen(false)}
            >
              Entrar
            </Link>
          </div>
          {localPreviewAvailable && (
            <div className="stack">
              <p className="note">
                Autenticação em nuvem ainda não ativada neste ambiente.
              </p>
            </div>
          )}
          <button
            className="button"
            type="button"
            onClick={() => togglePreview(true)}
          >
            Usar as ferramentas neste navegador
          </button>
        </div>
      </dialog>
    </AccessContext.Provider>
  )
}

export function useAccessControl() {
  const access = useContext(AccessContext)
  if (!access) throw new Error('Use AccessProvider para controlar o acesso.')
  return access
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { canUse, preview, requestAccess } = useAccessControl()
  function intercept(event: SyntheticEvent, selector: string) {
    const target = event.target instanceof Element ? event.target : null
    if (
      canUse ||
      !target?.closest(selector) ||
      target.closest('[data-preview-control]')
    )
      return
    event.preventDefault()
    event.stopPropagation()
    requestAccess()
  }

  return (
    <>
      {!canUse && (
        <div className="read-only-strip">
          <span>
            <strong>Modo leitura.</strong> Você está vendo dados fictícios de
            demonstração.
          </span>
          <button className="text-action" type="button" onClick={requestAccess}>
            Liberar ferramentas
          </button>
        </div>
      )}
      {preview && (
        <p className="read-only-strip">
          <strong>Prévia local.</strong> Suas ações ficam guardadas neste
          navegador.
        </p>
      )}
      <div
        onClickCapture={(event) =>
          intercept(
            event,
            'button, input, select, textarea, label, a[data-requires-access]',
          )
        }
        onChangeCapture={(event) => intercept(event, 'input, select, textarea')}
        onPasteCapture={(event) => intercept(event, 'input, textarea')}
        onCopyCapture={(event) => intercept(event, '.query')}
        onKeyDownCapture={(event) => {
          if (
            !['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(
              event.key,
            )
          )
            intercept(event, 'input, select, textarea')
        }}
      >
        {children}
      </div>
    </>
  )
}
