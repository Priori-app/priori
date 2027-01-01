import { removalRows } from './prismaModel'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { create, designs, type Project, type Fields } from '../lib/storage'
import { readLocal, writeLocal } from '../lib/browser'
import { Form, type Props } from './Desk'
import { useRows } from './Library'
import { counts } from './Prisma'
import { verdict } from './Review'

export function Overview({
  p,
  size,
  latest,
}: {
  p: Project
  size: number
  latest: Project
}) {
  const { rows, loaded, error } = useRows(p)
  const dual = p.data.dual === 'sim'
  const screeningRows = removalRows(rows).kept
  const data = counts(screeningRows, dual)
  const duplicates = data[1]
  const conflicts = screeningRows.filter(
    (r) =>
      !r.data.duplicate &&
      ['titulo', 'texto'].some(
        (stage) => verdict(r.data, stage, dual) === 'Conflito',
      ),
  ).length
  const destination = readLocal('last:' + p.id)
  const fallback = designs.indexOf(p.design) < 5 ? 'protocolo' : 'manuscrito'
  return (
    <div className="stack">
      <dl className="metrics">
        <div className="panel">
          <dt>Projetos ativos</dt>
          <dd>{size}</dd>
        </div>
        <div className="panel">
          <dt>Referências do projeto</dt>
          <dd>{loaded ? rows.length : '—'}</dd>
        </div>
        <div className="panel">
          <dt>Decisões de título concluídas</dt>
          <dd>{loaded ? `${data[2]} / ${data[0] - duplicates}` : '—'}</dd>
        </div>
        <div className="panel">
          <dt>Estudos incluídos</dt>
          <dd>{loaded ? data[9] : '—'}</dd>
        </div>
      </dl>
      {error && <p role="alert">{error}</p>}
      <div className="panel stack">
        <h2>{p.title}</h2>
        <p>
          {p.design} · Último projeto atualizado: {latest.title}
        </p>
        <h3>Pendências metodológicas</h3>
        <ul>
          <li>
            {p.history.some(
              (v) =>
                v.section === 'Protocolo' &&
                v.data[
                  'Elegibilidade · critérios de inclusão e exclusão'
                ]?.trim(),
            )
              ? 'Critérios registrados em versão do protocolo'
              : 'Registre os critérios em uma versão do protocolo'}
          </li>
          <li>
            {loaded
              ? `${data[0] - duplicates - data[2]} registros sem decisão final de título · ${conflicts} registros em conflito`
              : 'Contagens indisponíveis'}
          </li>
          <li>
            {loaded
              ? `${data[4] - data[5] - data[6]} relatórios aguardam recuperação ou decisão de texto completo`
              : 'Aguardando dados do projeto'}
          </li>
        </ul>
        {p.data.legacy && (
          <p className="note">
            Cópia do MVP. Revise termos, decisões de título e medidas importadas
            antes de continuar.
          </p>
        )}
        <Link
          className="button primary"
          to={
            '/app/' +
            (typeof destination === 'string' &&
            /^[a-z]+(?:\?etapa=[a-z]+)?$/.test(destination)
              ? destination
              : fallback)
          }
        >
          Continuar trabalhando
        </Link>
      </div>
    </div>
  )
}

export function ProjectList({
  all,
  owner,
  save,
  exportProject,
  createProject,
  openProject,
}: {
  all: Project[]
  owner: string
  save: Props['save']
  exportProject: (p: Project) => Promise<void>
  createProject: (p: Project) => void
  openProject: (p: Project) => void
}) {
  const [params] = useSearchParams()
  const [creating, setCreating] = useState(params.has('novo'))
  const [design, setDesign] = useState<Project['design']>(designs[0])
  const guidance =
    design === 'Revisão de escopo'
      ? 'Estruture a pergunta em PCC e planeje o mapeamento das evidências.'
      : design === 'Relato de caso'
        ? 'Organize a narrativa e confira consentimento e diretrizes de relato.'
        : design === 'Estudo transversal' || design === 'Estudo de coorte'
          ? 'Defina objetivos, população, variáveis e plano de análise.'
          : 'Defina pergunta e objetivos. Para revisões, planeje protocolo, busca, seleção, extração e síntese.'
  return (
    <section className="stack">
      <div>
        <button
          className="button primary"
          onClick={() => setCreating(!creating)}
          aria-expanded={creating}
        >
          Novo projeto
        </button>
      </div>
      {creating && (
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault()
            const fields = new FormData(e.currentTarget)
            const title = String(fields.get('title')).trim()
            if (!title) return
            const project = create(owner, title, design)
            for (const field of ['Área da saúde', 'Pergunta', 'Objetivo geral'])
              project.data[field] = String(fields.get(field)).trim()
            createProject(project)
            setCreating(false)
          }}
        >
          <div className="field-grid">
            <label>
              Título provisório
              <input name="title" required maxLength={240} />
            </label>
            <label>
              Tipo de estudo
              <select
                value={design}
                onChange={(e) => setDesign(e.target.value as Project['design'])}
              >
                {designs.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Área de interesse
              <input name="Área da saúde" />
            </label>
            <label>
              Pergunta de pesquisa
              <textarea name="Pergunta" />
            </label>
            <label>
              Objetivo geral
              <textarea name="Objetivo geral" />
            </label>
          </div>
          <p className="note">{guidance}</p>
          <button className="button primary">Criar projeto</button>
        </form>
      )}
      {!all.length && (
        <p className="panel">Crie seu primeiro projeto de pesquisa.</p>
      )}
      {all.map((project) => (
        <article className="panel stack" key={project.id}>
          <h2>{project.title}</h2>
          <p>
            {project.design} ·{' '}
            {project.data.archived === 'sim'
              ? 'Arquivado'
              : project.data['Etapa atual'] || 'Etapa não informada'}{' '}
            · {new Date(project.updated).toLocaleString('pt-BR')}
          </p>
          <p>
            {project.history.filter((v) => v.section === 'Triagem').length}{' '}
            eventos de triagem ·{' '}
            {project.history.filter((v) => v.section === 'Protocolo').length}{' '}
            versões de protocolo
          </p>
          <div className="cluster">
            {project.data.archived !== 'sim' && (
              <button className="button" onClick={() => openProject(project)}>
                Abrir {project.title}
              </button>
            )}
            <button
              className="button"
              onClick={() =>
                save({
                  ...project,
                  data: {
                    ...project.data,
                    archived: project.data.archived === 'sim' ? '' : 'sim',
                  },
                })
              }
            >
              {project.data.archived === 'sim'
                ? 'Restaurar projeto arquivado'
                : 'Arquivar projeto'}
            </button>
            <button className="button" onClick={() => exportProject(project)}>
              Exportar JSON
            </button>
          </div>
          <details>
            <summary>Editar informações</summary>
            <form
              key={project.title}
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const title = String(
                  new FormData(e.currentTarget).get('title'),
                ).trim()
                if (title) void save({ ...project, title })
              }}
            >
              <label>
                Título
                <input name="title" required defaultValue={project.title} />
              </label>
              <button className="button">Renomear</button>
            </form>
            <Form
              data={project.data}
              change={(fields) =>
                save({ ...project, data: { ...project.data, ...fields } })
              }
              names={[
                'Área da saúde',
                'Instituição',
                'Responsável',
                'Objetivo geral',
                'Objetivos específicos',
                'Pergunta',
                'Cronograma',
                'Registro',
                'Etapa atual',
              ]}
            />
          </details>
        </article>
      ))}
    </section>
  )
}

export function Profile({ owner }: { owner: string }) {
  const key = 'priori:academic-profile:' + owner
  const [fields, setFields] = useState<Fields>(
    () => (readLocal(key) as Fields | null) ?? {},
  )
  const [error, setError] = useState(false)
  return (
    <section className="panel stack">
      <h2>Perfil acadêmico individual</h2>
      <p>
        Privado neste navegador. Os colaboradores ficam no projeto. Os campos
        antigos continuam nos backups de seus projetos.
      </p>
      <Form
        data={fields}
        names={[
          'Formação',
          'Instituição',
          'Áreas',
          'Lattes',
          'ORCID',
          'Idiomas',
          'Experiência',
          'Competências',
          'Disponibilidade',
        ]}
        change={(next) => {
          const value = { ...fields, ...next }
          setFields(value)
          setError(!writeLocal(key, value))
        }}
      />
      {error && (
        <p role="alert">Não foi possível salvar o perfil neste navegador.</p>
      )}
    </section>
  )
}
