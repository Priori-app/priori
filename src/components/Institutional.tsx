import {
  ArrowRight,
  FileSpreadsheet,
  GitMerge,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { site } from '../config/site'
import { lastToolKey, researchTools, workspaceStatus } from '../lib/workspace'
import { readLocal } from '../lib/browser'
import { useAccessControl } from './AuthGate'

const workflow = [
  ['Protocolo & PICO', 'Construtor de pergunta disponível', true],
  ['Busca bibliográfica', 'Estratégias preliminares para 12 bases', true],
  ['Triagem PRISMA', 'Triagem e contagens disponíveis', true],
  ['Extração & Metanálise', 'Extração e síntese experimental', true],
  ['Revisão & Submissão', 'Manuscrito estruturado disponível', true],
] as const

export function Integrity() {
  return (
    <div className="note integrity">
      <ShieldCheck aria-hidden="true" />
      <p>
        <strong>Integridade acadêmica.</strong> Oferecemos apoio técnico,
        formatação, mentoria e ferramentas. Não vendemos autoria, coautoria,
        dados fabricados ou trabalhos acadêmicos prontos.
      </p>
    </div>
  )
}

export function Home() {
  const openProjects = site.projects
    .filter((project) => project.status === 'Aberto')
    .slice(0, 2)
  return (
    <div className="home-layout">
      <section className="home-intro">
        <h1>{site.tagline}</h1>
        <p>
          Organize projetos, desenvolva estratégias de busca, selecione estudos
          e analise evidências científicas em um único ambiente de pesquisa em
          saúde.
        </p>
        <div className="cluster">
          <Link className="button primary" to="/app/inicio">
            Iniciar pesquisa
          </Link>
          <Link className="button" to="/ferramentas">
            Explorar ferramentas <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="home-section" aria-labelledby="workflow-title">
        <h2 id="workflow-title">Fluxo da pesquisa</h2>
        <ol className="workflow">
          {workflow.map(([label, text, available], index) => (
            <li key={label}>
              <strong>{label}</strong>
              <span className={available ? 'workflow-live' : undefined}>
                {text}
              </span>
              {index < workflow.length - 1 && (
                <ArrowRight className="workflow-arrow" aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>
        <p className="muted">
          As estratégias são geradas localmente. Execute e confira as buscas
          diretamente em cada base.
        </p>
      </section>

      <section className="home-section" aria-labelledby="featured-tools">
        <h2 id="featured-tools">Ferramentas de pesquisa</h2>
        <div className="home-tools">
          {researchTools.map(({ path, label, description, Icon }) => (
            <Link className="panel home-tool" key={path} to={path}>
              <Icon aria-hidden="true" />
              <div>
                <h3>{label}</h3>
                <p>{description}</p>
              </div>
              <ArrowRight aria-hidden="true" />
            </Link>
          ))}
          <Link to="/app/selecao" className="panel home-tool">
            <GitMerge aria-hidden="true" />
            <div>
              <h3>Seleção de Estudos &amp; PRISMA 2020</h3>
              <span className="pill">Área de trabalho</span>
            </div>
          </Link>
          <Link to="/app/extracao" className="panel home-tool">
            <FileSpreadsheet aria-hidden="true" />
            <div>
              <h3>Planilha de extração de dados</h3>
              <span className="pill">Área de trabalho</span>
            </div>
          </Link>
        </div>
      </section>

      <div className="home-directories">
        <section className="panel stack">
          <h2>Serviços em destaque</h2>
          <ul className="directory-list">
            {site.services
              .filter((offer) => offer.status === 'ativo')
              .slice(0, 3)
              .map((offer) => (
                <li key={offer.name}>{offer.name}</li>
              ))}
          </ul>
          <Link className="guest-link" to="/servicos">
            Ver serviços e kits <ArrowRight aria-hidden="true" />
          </Link>
        </section>
        <section className="panel stack">
          <h2>Projetos abertos</h2>
          {openProjects.length ? (
            <ul className="directory-list">
              {openProjects.map((project) => (
                <li key={project.topic}>
                  {project.topic}
                  <span className="muted">
                    {project.design} · {project.stage}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">
              Não há oportunidades de pesquisa abertas no momento.
            </p>
          )}
          <Link className="guest-link" to="/projetos">
            Ver projetos <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      </div>
      <Integrity />
    </div>
  )
}

export function Dashboard({
  email,
  endSession,
  busy,
  error,
}: {
  email: string | null
  endSession: () => void
  busy: boolean
  error: string
}) {
  const { canUse, preview, requestAccess } = useAccessControl()
  const status = workspaceStatus(canUse)
  const last = canUse ? readLocal(lastToolKey) : null
  const destination =
    researchTools.find((tool) => tool.path === last)?.path ?? '/ferramentas'
  return (
    <section className="page-section stack">
      <div className="page-heading">
        <h1>Painel do pesquisador</h1>
        <p>
          {preview
            ? 'Prévia local para testes'
            : (email ?? 'Acesse sua conta gratuita para abrir o painel.')}
        </p>
      </div>
      {canUse ? (
        <>
          <div className="cluster">
            <Link className="button primary" to={destination}>
              Continuar de onde parou <ArrowRight aria-hidden="true" />
            </Link>
            <button className="button" disabled={busy} onClick={endSession}>
              {preview ? 'Sair da prévia' : busy ? 'Saindo…' : 'Sair da conta'}
            </button>
          </div>
          {error && (
            <p className="auth-feedback error" role="alert">
              {error}
            </p>
          )}
          <ul className="dashboard-tools">
            {researchTools.map(({ path, label, Icon }, i) => (
              <li key={path}>
                <Link className="panel home-tool" to={path}>
                  <Icon aria-hidden="true" />
                  <div>
                    <h3>{label}</h3>
                    <p>{status[i].text}</p>
                  </div>
                  <ArrowRight aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="note">
            Os dados deste painel são os que estão salvos neste navegador. A
            sincronização em nuvem entre dispositivos será ativada em uma fase
            futura.
          </p>
        </>
      ) : (
        <div className="panel stack">
          <p>
            O painel reúne seus rascunhos, o progresso da triagem e os estudos
            salvos no Forest Plot.
          </p>
          <button className="button primary" onClick={requestAccess}>
            Acessar meu painel
          </button>
          <Link className="guest-link" to="/ferramentas">
            Ver ferramentas em modo leitura <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  )
}

export function Legal({ type }: { type: 'privacidade' | 'termos' }) {
  const privacy = type === 'privacidade'
  return (
    <article className="legal stack">
      <div className="page-heading">
        <h1>{privacy ? 'Privacidade' : 'Termos de uso'}</h1>
      </div>
      {privacy ? (
        <>
          <section className="stack">
            <h2>Dados no seu navegador</h2>
            <p>
              A Priori usa armazenamento local (<code>localStorage</code>) para
              guardar preferências, rascunhos, decisões de triagem e
              configurações do Forest Plot. Essa informação fica no navegador
              utilizado e pode ser removida nas configurações do navegador. Faça
              backups antes de limpar os dados ou trocar de dispositivo.
            </p>
          </section>
          <section className="stack">
            <h2>Conta e autenticação</h2>
            <p>
              Quando configurada, a autenticação usa Supabase Auth. O serviço
              processa seu e-mail e os dados necessários para criar, verificar e
              recuperar a conta e manter a sessão. Se o acesso via Google
              estiver habilitado e você o escolher, a autenticação também passa
              pelo Google.
            </p>
            <p>
              A área de trabalho usa IndexedDB para projetos e PDFs neste
              dispositivo. O acesso local é opcionalmente restrito por
              configuração. As ferramentas anteriores mantêm o fluxo de prévia
              ou login. A navegação e as demonstrações são públicas. Em
              ambientes sem configuração de autenticação, a prévia local permite
              testar os controles sem criar conta. O login não sincroniza
              rascunhos ou artigos entre dispositivos nesta fase.
            </p>
          </section>
          <section className="stack">
            <h2>Destinos externos</h2>
            <p>
              Ao abrir um endereço externo, como PubMed, WhatsApp, pagamento ou
              candidatura, o serviço de destino aplica suas próprias regras de
              privacidade. Ao testar uma estratégia no PubMed, a string é
              enviada na URL para a base bibliográfica.
            </p>
          </section>
        </>
      ) : (
        <>
          <section className="stack">
            <h2>Acesso e responsabilidade</h2>
            <p>
              A navegação e os exemplos são públicos. O cadastro gratuito,
              quando o Supabase Auth estiver configurado, é necessário para
              editar, importar, copiar e exportar resultados. Em ambientes de
              teste sem Supabase, é possível ativar uma prévia local.
            </p>
            <p>
              Use a Priori como apoio ao trabalho científico. Cabe ao
              pesquisador conferir as estratégias, decisões e resultados em
              fontes e ferramentas adequadas antes de usar o material em uma
              submissão.
            </p>
          </section>
          <section className="stack">
            <h2>Arquivos e armazenamento</h2>
            <p>
              Importe somente materiais que você tem autorização para utilizar.
              Rascunhos e resultados podem ficar armazenados no navegador por
              meio de <code>localStorage</code>. Em dispositivos compartilhados,
              faça o backup necessário e limpe os dados ao terminar.
            </p>
          </section>
          <section className="stack">
            <h2>Serviços e projetos</h2>
            <p>
              Preços e prazos dependem do escopo. Kits e planos futuros têm
              disponibilidade indicada na página de serviços. A autoria depende
              das contribuições científicas efetivamente realizadas.
            </p>
          </section>
        </>
      )}
      <section className="stack">
        <h2>Responsável legal</h2>
        <p>
          {site.legal.name} ·{' '}
          <a href={'mailto:' + site.legal.email}>{site.legal.email}</a>
        </p>
      </section>
      <Integrity />
      <p className="note">
        Este texto é uma base informativa e não constitui revisão jurídica
        definitiva. Recomenda-se revisão profissional antes da operação
        comercial.
      </p>
    </article>
  )
}
