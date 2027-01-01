import { useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardList,
  FileText,
  GraduationCap,
  MessageCircle,
  Presentation,
  Users,
} from 'lucide-react'
import {
  categories,
  externalUrl,
  site,
  whatsappUrl,
  type Category,
  type Offer,
} from '../config/site'
import { Integrity } from './Institutional'

const icons = {
  revisao: ClipboardList,
  artigos: FileText,
  apresentacoes: Presentation,
  mentoria: GraduationCap,
  kits: BookOpen,
}

function OfferCard({ offer }: { offer: Offer }) {
  const Icon = icons[offer.categoria]
  const pilot = offer.status !== 'ativo'
  const payment = offer.payment
    ? externalUrl(site.payment[offer.payment])
    : undefined
  const whatsapp = whatsappUrl(
    'Olá! Gostaria de saber mais sobre ' + offer.name + ' na Priori.',
  )
  const href = pilot
    ? (externalUrl(offer.interestUrl ?? '') ?? whatsapp ?? payment)
    : (payment ?? whatsapp)
  const action = pilot
    ? 'Tenho interesse'
    : payment
      ? 'Acessar pagamento'
      : 'Consultar pelo WhatsApp'

  return (
    <article className="panel offer">
      <div className="offer-heading">
        <div className="tool-icon">
          <Icon aria-hidden="true" />
        </div>
        {pilot && (
          <span className="pill">
            {offer.status === 'piloto' ? 'Piloto' : 'Em breve'}
          </span>
        )}
      </div>
      <h3>{offer.name}</h3>
      <p className="muted">{offer.audience}</p>
      {offer.description && <p>{offer.description}</p>}
      <ul className="check-list">
        {offer.includes.map((item) => (
          <li key={item}>
            <Check aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
      <dl className="offer-meta">
        <div>
          <dt>{offer.format ? 'Formato previsto' : 'Prazo típico'}</dt>
          <dd>{offer.format ?? offer.timeframe}</dd>
        </div>
        <div>
          <dt>
            {offer.format ? 'Preço inicial sugerido' : 'Faixa inicial estimada'}
          </dt>
          <dd className="mono">{offer.price}</dd>
        </div>
      </dl>
      {href && !offer.format ? (
        <a
          className={'button' + (pilot ? '' : ' primary')}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {pilot || payment ? <ArrowUpRight /> : <MessageCircle />}
          {action}
        </a>
      ) : (
        <button type="button" disabled className="button">
          {offer.format ? 'Disponível em breve' : 'Contato em breve'}
        </button>
      )}
    </article>
  )
}

function OfferGrid({ offers }: { offers: Offer[] }) {
  const count = offers.length
  const balance =
    count === 1
      ? ' single-offer'
      : count % 3 === 2
        ? ' pair-last'
        : count % 3 === 1
          ? ' two-pairs-last'
          : ''
  return (
    <div className={'offer-grid' + balance}>
      {offers.map((offer) => (
        <OfferCard key={offer.name} offer={offer} />
      ))}
    </div>
  )
}

export function Services() {
  const [category, setCategory] = useState<Category | 'todos'>('todos')
  const filters = [['todos', 'Todos'], ...Object.entries(categories)] as [
    Category | 'todos',
    string,
  ][]
  const services = site.services.filter(
    (offer) => category === 'todos' || offer.categoria === category,
  )
  const kits = site.kits.filter(
    (offer) => category === 'todos' || offer.categoria === category,
  )
  return (
    <section className="stack page-section">
      <div className="page-heading">
        <h1>Serviços &amp; Kits Digitais</h1>
        <p>
          Apoio técnico e materiais editáveis para sua pesquisa em saúde. Os
          preços dependem do escopo contratado. Prazo de retorno quando houver
          contato disponível: {site.replyTime}.
        </p>
      </div>
      <div
        className="cluster offer-filters"
        role="group"
        aria-label="Filtrar por categoria"
      >
        {filters.map(([key, label]) => (
          <button
            type="button"
            key={key}
            className="button"
            aria-pressed={category === key}
            onClick={() => setCategory(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {services.length > 0 && (
        <section className="stack">
          <h2>Serviços</h2>
          <OfferGrid offers={services} />
        </section>
      )}
      {kits.length > 0 && (
        <section className="stack">
          <h2>Kits Digitais</h2>
          <OfferGrid offers={kits} />
        </section>
      )}
      {!services.length && !kits.length && (
        <p className="empty">Nenhuma oferta nesta categoria.</p>
      )}
      <section className="stack">
        <h2>Prévias dos kits</h2>
        {site.kits.map((kit) => (
          <details key={kit.name} className="panel">
            <summary>{kit.name}</summary>
            <ul>
              {kit.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p>Estrutura prevista. Arquivo indisponível.</p>
          </details>
        ))}
      </section>
      <section className="stack">
        <h2>Equipe</h2>
        {site.team.map((person) => (
          <article key={person.name} className="panel stack">
            <h3>{person.name}</h3>
            <p>{person.affiliation}</p>
            <p>{person.bio}</p>
            <p>{person.distinction}</p>
            <a href={person.orcid} target="_blank" rel="noreferrer">
              ORCID
            </a>
          </article>
        ))}
      </section>
      <section className="stack">
        <h2>Planos da plataforma</h2>
        <div className="overflow-region">
          <table>
            <thead>
              <tr>
                <th>Plano</th>
                <th>Preço e disponibilidade</th>
                <th>Recursos</th>
              </tr>
            </thead>
            <tbody>
              {site.plans.map(([name, price, info]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{price}</td>
                  <td>{info}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Integrity />
    </section>
  )
}

export function Projects() {
  const application = externalUrl(site.application)
  const [filters, setFilters] = useState<Record<string, string>>({})
  const fields = ['topic', 'design', 'status'] as const
  const visible = site.projects.filter((p) =>
    fields.every((k) => !filters[k] || filters[k] === p[k]),
  )
  return (
    <section className="stack page-section">
      <div className="page-heading">
        <h1>Projetos &amp; Seleção</h1>
        <p>
          Encontre pesquisas colaborativas e veja como participar da equipe.
        </p>
      </div>
      {site.projects.length === 0 ? (
        <div className="panel stack">
          <h2>Não há oportunidades de pesquisa abertas no momento.</h2>
          <p>Futuras oportunidades poderão ser divulgadas nesta área.</p>
        </div>
      ) : (
        <>
          <div className="field-grid">
            {fields.map((k, i) => (
              <label key={k}>
                {['Área temática', 'Método', 'Status'][i]}
                <select
                  onChange={(e) =>
                    setFilters({ ...filters, [k]: e.target.value })
                  }
                >
                  <option value="">Todos</option>
                  {[...new Set(site.projects.map((p) => p[k]))].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <p>
            O perfil na área de trabalho é privado. Nenhum dado é enviado
            automaticamente.{' '}
            {application
              ? 'Preencha o formulário externo para se candidatar.'
              : 'Candidaturas indisponíveis.'}
          </p>
          <div className="card-grid">
            {visible.map((project) => (
              <article className="panel offer" key={project.topic}>
                <span
                  className={
                    'pill ' + (project.status === 'Aberto' ? 'accent-pill' : '')
                  }
                >
                  {project.status}
                </span>
                <h3>{project.topic}</h3>
                <p className="muted">
                  {project.design} · {project.stage}
                </p>
                <div>
                  <h4>
                    <Users aria-hidden="true" /> Funções e vagas
                  </h4>
                  <ul className="check-list">
                    {project.roles.map((role) => (
                      <li key={role}>
                        <Check aria-hidden="true" />
                        {role}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Critérios</h4>
                  <p className="muted">{project.criteria}</p>
                </div>
                {project.status === 'Aberto' &&
                  (application ? (
                    <a
                      className="button primary"
                      href={application}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Candidatar-se <ArrowUpRight />
                    </a>
                  ) : (
                    <button
                      className="button"
                      disabled
                      title="Formulário indisponível"
                    >
                      Candidatar-se <ArrowUpRight />
                      <span className="sr-only">
                        {' '}
                        (formulário indisponível)
                      </span>
                    </button>
                  ))}
              </article>
            ))}
          </div>
        </>
      )}
      <p>
        A autoria depende das contribuições científicas efetivamente realizadas.
      </p>
      <Integrity />
    </section>
  )
}
