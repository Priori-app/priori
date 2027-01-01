import { useState } from 'react'
import { ArrowUpRight, BookOpen, Check, ClipboardList, FileText, GraduationCap, MessageCircle, Presentation, Users } from 'lucide-react'
import { categories, externalUrl, site, whatsappUrl, type Category, type Offer } from '../config/site'
import { Integrity } from './Institutional'

const icons = { revisao: ClipboardList, artigos: FileText, apresentacoes: Presentation, mentoria: GraduationCap, kits: BookOpen }

function OfferCard({ offer }: { offer: Offer }) {
  const Icon = icons[offer.categoria]
  const pilot = offer.status !== 'ativo'
  const payment = offer.payment ? externalUrl(site.payment[offer.payment]) : undefined
  const whatsapp = whatsappUrl('Olá! Gostaria de saber mais sobre ' + offer.name + ' na Priori.')
  const href = pilot ? externalUrl(offer.interestUrl ?? '') ?? whatsapp ?? payment : payment ?? whatsapp
  const action = pilot ? 'Tenho interesse' : payment ? 'Acessar pagamento' : 'Consultar pelo WhatsApp'

  return <article className="panel offer">
    <div className="offer-heading"><div className="tool-icon"><Icon aria-hidden="true" /></div>
      {pilot && <span className="pill">{offer.status === 'piloto' ? 'Piloto' : 'Em breve'}</span>}
    </div>
    <h3>{offer.name}</h3>
    <p className="muted">{offer.audience}</p>
    <ul className="check-list">{offer.includes.map(item => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
    <dl className="offer-meta"><div><dt>Prazo típico</dt><dd>{offer.timeframe}</dd></div><div><dt>Faixa de preço</dt><dd className="mono">{offer.price}</dd></div></dl>
    {href ? <a className={'button' + (pilot ? '' : ' primary')} href={href} target="_blank" rel="noopener noreferrer">
      {pilot || payment ? <ArrowUpRight /> : <MessageCircle />}{action}
    </a> : <button type="button" disabled className="button">{pilot ? action : 'Contato indisponível'}</button>}
  </article>
}

function OfferGrid({ offers }: { offers: Offer[] }) {
  const count = offers.length
  const balance = count === 1 ? ' single-offer' : count % 3 === 2 ? ' pair-last' : count % 3 === 1 ? ' two-pairs-last' : ''
  return <div className={'offer-grid' + balance}>{offers.map(offer => <OfferCard key={offer.name} offer={offer} />)}</div>
}

export function Services() {
  const [category, setCategory] = useState<Category | 'todos'>('todos')
  const filters = [['todos', 'Todos'], ...Object.entries(categories)] as [Category | 'todos', string][]
  const services = site.services.filter(offer => category === 'todos' || offer.categoria === category)
  const kits = site.kits.filter(offer => category === 'todos' || offer.categoria === category)
  return <section className="stack page-section">
    <div className="page-heading"><h1>Serviços &amp; Kits Digitais</h1><p>Apoio técnico e materiais editáveis para sua pesquisa em saúde. As faixas de preço são ilustrativas.</p></div>
    <div className="cluster offer-filters" role="group" aria-label="Filtrar por categoria">
      {filters.map(([key, label]) => <button type="button" key={key} className="button" aria-pressed={category === key}
        onClick={() => setCategory(key)}>{label}</button>)}
    </div>
    {services.length > 0 && <section className="stack"><h2>Serviços</h2><OfferGrid offers={services} /></section>}
    {kits.length > 0 && <section className="stack"><h2>Kits Digitais</h2><OfferGrid offers={kits} /></section>}
    {!services.length && !kits.length && <p className="empty">Nenhuma oferta nesta categoria.</p>}
<h2>Amostras de estrutura dos kits</h2>{site.samples.map(sample=><p key={sample} className="mono panel">{sample}</p>)}
<h2>Equipe</h2><p>{site.team.join(' · ')||'Perfis ainda não publicados.'}</p>
<h2>Planos em avaliação</h2><div className="overflow-region"><table><tbody>{site.plans.map(([name,info])=><tr key={name}><th>{name}</th><td>{info}</td></tr>)}</tbody></table></div><p>Sem cobrança ou contratação de planos.</p>
<Integrity />
  </section>
}

const steps = [
  ['Confira as vagas', 'Leia os critérios e escolha uma função compatível com seu perfil.'],
  ['Envie sua candidatura', 'Informe sua experiência, disponibilidade e como pode contribuir.'],
  ['Aguarde a seleção', 'A equipe avalia cada perfil manualmente e considera a contribuição científica real para o projeto.'],
]

export function Projects() {
  const application = !site.projectsAreExamples && externalUrl(site.application)
const [filters,setFilters]=useState<Record<string,string>>({})
const fields=['topic','design','status'] as const
const visible=site.projects.filter(p=>fields.every(k=>!filters[k]||filters[k]===p[k]))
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
    <div className="field-grid">{fields.map((k,i)=><label key={k}>{['Área temática','Método','Status'][i]}<select onChange={e=>setFilters({...filters,[k]:e.target.value})}><option value="">Todos</option>{[...new Set(site.projects.map(p=>p[k]))].map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
<p>O perfil na área de trabalho é privado. Nenhum dado é enviado automaticamente. {application?'Preencha o formulário externo para se candidatar.':'Candidaturas indisponíveis.'}</p>
<Integrity/>
<div className="card-grid">{visible.map(project => <article className="panel offer" key={project.topic}>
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
