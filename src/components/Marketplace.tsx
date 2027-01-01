import { ArrowUpRight, BookOpen, Check, ClipboardList, Download, FileText, GraduationCap, MessageCircle, Presentation, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import { externalUrl, site, whatsappUrl } from '../config/site'

const serviceIcons = [FileText, Presentation, GraduationCap]
const kitIcons = [ClipboardList, Presentation]

function OfferCard({ offer, Icon }: { offer: typeof site.services[number]; Icon: LucideIcon }) {
  const payment = offer.payment ? externalUrl(site.payment[offer.payment]) : undefined
  const whatsapp = whatsappUrl('Olá! Gostaria de saber mais sobre ' + offer.name + ' na Priori.')
  const href = payment ?? whatsapp
  return <article className="panel offer">
    <div className="tool-icon"><Icon /></div>
    <h3>{offer.name}</h3>
    <p className="muted">{offer.audience}</p>
    <ul className="check-list">{offer.includes.map(item => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
    <dl className="offer-meta"><div><dt>Prazo típico</dt><dd>{offer.timeframe}</dd></div><div><dt>Faixa de preço</dt><dd className="mono">{offer.price}</dd></div></dl>
    {href ? <a className="button primary" href={href} target="_blank" rel="noreferrer">
      {payment ? <ArrowUpRight /> : <MessageCircle />}{payment ? 'Acessar pagamento' : 'Consultar pelo WhatsApp'}
    </a> : <button type="button" disabled className="button">{offer.payment ? <Download /> : <MessageCircle />} {offer.payment ? 'Pagamento indisponível' : 'Contato indisponível'}</button>}
  </article>
}

export function Services() {
  return <section className="stack page-section">
    <div className="page-heading"><h1>Serviços &amp; Kits Digitais</h1><p>Apoio técnico e materiais editáveis para sua pesquisa em saúde.</p></div>
    <div className="note integrity"><ShieldCheck aria-hidden="true" /><p><strong>Integridade acadêmica.</strong> Oferecemos apoio técnico, formatação, mentoria e ferramentas. Não vendemos autoria, coautoria ou trabalhos prontos.</p></div>
    <h2>Serviços</h2>
    <div className="card-grid">{site.services.map((offer, i) => <OfferCard key={offer.name} offer={offer} Icon={serviceIcons[i] ?? FileText} />)}</div>
    <h2>Kits Digitais</h2>
    <div className={site.kits.length === 2 ? 'card-grid kit-grid' : 'card-grid'}>{site.kits.map((offer, i) => <OfferCard key={offer.name} offer={offer} Icon={kitIcons[i] ?? BookOpen} />)}</div>
  </section>
}

const steps = [
  ['Confira as vagas', 'Leia os critérios e escolha uma função compatível com seu perfil.'],
  ['Envie sua candidatura', 'Informe sua experiência, disponibilidade e como pode contribuir.'],
  ['Aguarde a seleção', 'A equipe avalia cada perfil manualmente e considera a contribuição científica real para o projeto.'],
]

export function Projects() {
  const application = externalUrl(site.application)
  return <section className="stack page-section">
    <div className="page-heading"><h1>Projetos &amp; Seleção</h1><p>Encontre pesquisas colaborativas e veja como participar da equipe.</p></div>
    <div className="panel stack">
      <h2>Como funciona</h2>
      <ol className="card-grid project-steps">{steps.map(([title, description], i) => <li key={title}>
        <span className="tool-icon mono" aria-hidden="true">{i + 1}</span>
        <div><h3>{title}</h3><p className="muted">{description}</p></div>
      </li>)}</ol>
    </div>
    <div className="section-head"><div><h2>Projetos de pesquisa</h2>{site.projectsAreExamples && <p>Projetos fictícios para demonstração.</p>}</div></div>
    <div className="card-grid">{site.projects.map(project => <article className="panel offer" key={project.topic}>
      <span className={'pill ' + (project.status === 'Aberto' ? 'accent-pill' : '')}>{project.status}</span>
      <h3>{project.topic}</h3>
      <p className="muted">{project.design} · {project.stage}</p>
      <div><h4><Users aria-hidden="true" /> Funções e vagas</h4><ul className="check-list">{project.roles.map(role => <li key={role}><Check aria-hidden="true" />{role}</li>)}</ul></div>
      <div><h4>Critérios</h4><p className="muted">{project.criteria}</p></div>
      {project.status === 'Aberto' && (application ? <a className="button primary" href={application} target="_blank" rel="noreferrer">Candidatar-se <ArrowUpRight /></a>
        : <button className="button" disabled title="Formulário indisponível">Candidatar-se <ArrowUpRight /><span className="sr-only"> (formulário indisponível)</span></button>)}
    </article>)}</div>
  </section>
}
