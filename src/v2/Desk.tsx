import { FolderOpen, FlaskConical, Settings2 } from 'lucide-react'
import { ProjectList, Overview, Profile } from './Projects'
import { Selection, selectionStages } from './Selection'
import { Academy, AI, Package, ContextHelp } from './Extras'
import { lazy } from 'react'
const Analysis = lazy(() =>
  import('./Analysis').then((m) => ({ default: m.Analysis })),
)
import { Extraction } from './Extraction'
import { Library } from './Library'
import { Strategy } from './Strategy'
import { Documents } from './Documents'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  backup,
  clear,
  commit,
  create,
  legacyData,
  list,
  migrate,
  restore,
  type Project,
  type Entry,
  type Fields,
} from '../lib/storage'
import { download, readLocal, writeLocal } from '../lib/browser'
export type Props = {
  p: Project
  save: (next: Project, rows?: Entry[], remove?: string[]) => Promise<void>
  patch: (data: Fields) => void
}
export const sections = [
  'Visão geral',
  'Meus projetos',
  'Biblioteca',
  'Protocolo',
  'Estratégia de busca',
  'Duplicatas',
  'Triagem',
  'PRISMA 2020',
  'Extração de dados',
  'Risco de viés & GRADE',
  'Metanálise / Stats',
  'Priori IA',
  'Equipe',
  'Recursos contextualizados',
  'Manuscrito & Relato',
  'Configurações',
]
export const paths = [
  'inicio',
  'projetos',
  'biblioteca',
  'protocolo',
  'busca',
  'duplicatas',
  'triagem',
  'prisma',
  'extracao',
  'risco',
  'stats',
  'ia',
  'equipe',
  'academy',
  'manuscrito',
  'configuracoes',
]
export function Form({
  names,
  data,
  change,
}: {
  names: readonly string[]
  data: Fields
  change: (fields: Fields) => void
}) {
  return (
    <div className="field-grid">
      {names.map((name) => (
        <label key={name}>
          {name}
          <textarea
            rows={2}
            value={data[name] ?? ''}
            onChange={(e) => change({ [name]: e.target.value })}
          />
        </label>
      ))}
    </div>
  )
}
export function json(value: unknown, name = 'priori') {
  download(JSON.stringify(value, null, 2), name + '.json', 'application/json')
}
export default function Desk({
  owner,
  scopeControl,
}: {
  owner: string
  scopeControl?: ReactNode
}) {
  const key = 'priori:active:' + owner
  const [all, setAll] = useState<Project[]>([])
  const [id, setId] = useState(String(readLocal(key) ?? ''))
  const [message, setMessage] = useState('Carregando…')
  const [menu, setMenu] = useState(false)
  const navigate = useNavigate()
  const queue = useRef(Promise.resolve())
  const revisions = useRef(new Map<string, number>())
  const failed = useRef(new Set<string>())
  const active = all.filter((project) => project.data.archived !== 'sim')
  const p = active.find((item) => item.id === id) ?? active[0]
  const location = useLocation()
  const route = location.pathname.split('/')[2] || 'inicio'
  function select(id: string) {
    setId(id)
    writeLocal(key, id)
  }
  function refresh() {
    list(owner)
      .then((items) => {
        setAll(items)
        setMessage('')
      })
      .catch(() => setMessage('Erro ao carregar o armazenamento local.'))
  }
  useEffect(refresh, [owner])
  function save(next: Project, rows: Entry[] = [], remove: string[] = []) {
    setAll((items) => [next, ...items.filter((item) => item.id !== next.id)])
    setMessage('Salvando')
    const task = queue.current
      .then(async () => {
        if (failed.current.has(next.id))
          throw Error('Recarregue antes de editar novamente.')
        const saved = await commit(
          {
            ...next,
            revision: revisions.current.get(next.id) ?? next.revision,
          },
          rows,
          remove,
        )
        revisions.current.set(next.id, saved.revision)
        setAll((items) => items.map((item) => (item === next ? saved : item)))
        if (queue.current === task) setMessage('Salvo neste dispositivo')
      })
      .catch((e) => {
        failed.current.add(next.id)
        setMessage('Erro ao salvar · ' + e.message)
      })
    queue.current = task
    return task
  }
  const patch = (fields: Fields) =>
    save({ ...p, data: { ...p.data, ...fields } })
  const props = { p, save, patch }
  const settings = route === 'configuracoes'
  const overview = route === 'inicio'
  const projects = route === 'projetos'
  const selection =
    route === 'selecao' ||
    selectionStages.some((stage) => 'legacy' in stage && stage.legacy === route)
  useEffect(() => {
    if (p && !overview && !settings && !projects && route !== 'academy')
      writeLocal('last:' + p.id, route + (selection ? location.search : ''))
  }, [p?.id, route, overview, settings, projects, selection, location.search])

  async function exportProject(project: Project) {
    await queue.current
    const saved = (await list(owner)).find((item) => item.id === project.id)
    if (saved) json(await backup(saved))
  }
  const groups = [
    {
      title: 'Espaço de trabalho',
      icon: FolderOpen,
      links: ['inicio', 'projetos', 'biblioteca'],
    },
    {
      title: 'Pesquisa ativa',
      icon: FlaskConical,
      links: [
        'protocolo',
        'busca',
        'selecao',
        'extracao',
        'risco',
        'stats',
        'manuscrito',
      ],
    },
    {
      title: 'Recursos complementares',
      icon: Settings2,
      links: ['ia', 'equipe', 'configuracoes'],
    },
  ]
  return (
    <div className="desk">
      <aside className="desk-side">
        <button
          className="button desk-menu-toggle"
          type="button"
          aria-expanded={menu}
          aria-controls="desk-nav"
          onClick={() => setMenu(!menu)}
        >
          Módulos da pesquisa
        </button>
        <nav id="desk-nav" data-open={menu} aria-label="Área de trabalho">
          {groups.map(({ title, icon: Icon, links }) => (
            <section key={title}>
              <h2>
                <Icon size={16} aria-hidden="true" />
                {title}
              </h2>
              {links.map((path) => (
                <NavLink
                  key={path}
                  end={path !== 'selecao'}
                  className={
                    path === 'selecao' && selection ? 'active' : undefined
                  }
                  to={'/app/' + path}
                  onClick={() => setMenu(false)}
                >
                  {path === 'selecao'
                    ? 'Seleção de Estudos & PRISMA 2020'
                    : sections[paths.indexOf(path)]}
                </NavLink>
              ))}
            </section>
          ))}
        </nav>
      </aside>
      <section className="stack desk-content">
        <h1>
          {selection
            ? 'Seleção de Estudos & PRISMA 2020'
            : (sections[paths.indexOf(route)] ?? 'Pesquisa')}
        </h1>
        <div className="cluster">
          <span>
            {owner === 'local' ? 'Espaço local' : 'Conta · neste dispositivo'}
          </span>
          <span role="status">{message}</span>
          {scopeControl}
        </div>
        {p && (
          <div className="panel cluster project-toolbar">
            <label>
              Projeto ativo
              <select value={p.id} onChange={(e) => select(e.target.value)}>
                {active.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <button className="button" onClick={() => exportProject(p)}>
              Exportar projeto JSON
            </button>
          </div>
        )}
        {overview && (
          <section className="stack">
            <div className="cluster">
              <Link className="button primary" to="/app/projetos?novo=1">
                Novo projeto
              </Link>
            </div>
            {!p ? (
              <p className="panel">Crie seu primeiro projeto de pesquisa.</p>
            ) : (
              <Overview
                key={p.id}
                p={p}
                size={active.length}
                latest={active[0]}
              />
            )}
          </section>
        )}
        {!p &&
          !overview &&
          !projects &&
          !settings &&
          !['ia', 'academy'].includes(route) && (
            <div className="panel stack">
              <p>Crie ou restaure um projeto para usar este módulo.</p>
              <Link to="/app/projetos?novo=1">Meus projetos</Link>
            </div>
          )}
        {projects && (
          <ProjectList
            all={all}
            owner={owner}
            save={save}
            exportProject={exportProject}
            createProject={(project) => {
              select(project.id)
              void save(project)
              navigate('/app/projetos')
            }}
            openProject={(project) => {
              select(project.id)
              navigate('/app/inicio')
            }}
          />
        )}
        {settings && (
          <>
            <section className="panel stack">
              <h2>Aparência e preferências</h2>
              <p>
                O controle de tema no cabeçalho salva a preferência neste
                navegador.
              </p>
            </section>
            <Profile owner={owner} />
            <section className="panel stack">
              <h2>Armazenamento local e backup</h2>
              <label>
                Restaurar JSON em novo projeto
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    try {
                      if (file.size > 50000000) throw Error()
                      await queue.current
                      const project = await restore(
                        owner,
                        JSON.parse(await file.text()),
                      )
                      select(project.id)
                      refresh()
                    } catch {
                      setMessage(
                        'Backup inválido, grande demais ou sem espaço.',
                      )
                    }
                  }}
                />
              </label>
              {owner === 'local' && (
                <button
                  className="button"
                  onClick={async () => {
                    try {
                      const raw = legacyData()
                      if (!raw.some(Boolean))
                        throw Error('Nenhum dado do MVP encontrado.')
                      json(raw, 'backup-mvp')
                      if (
                        confirm('Importar cópia do MVP após conferir o backup?')
                      ) {
                        await queue.current
                        select((await migrate(raw)).id)
                        refresh()
                      }
                    } catch (e) {
                      setMessage(String(e))
                    }
                  }}
                >
                  Backup e migração do MVP
                </button>
              )}
              <button
                className="button"
                onClick={async () => {
                  await queue.current
                  json(
                    await Promise.all((await list(owner)).map(backup)),
                    'todos',
                  )
                }}
              >
                Exportar espaço local
              </button>
              {p && <Package {...props} />}
            </section>
            <section className="panel stack">
              <h2>Privacidade e integrações</h2>
              <p>
                Os dados ficam no navegador. Sincronização e IA remota
                indisponíveis.
              </p>
              <Link to="/privacidade">Política de Privacidade</Link>
            </section>
            <section className="panel stack">
              <h2>Gerenciamento do espaço</h2>
              <p>Faça backups antes de limpar os dados.</p>
              <button
                className="button"
                onClick={async () => {
                  if (
                    confirm(
                      'Apagar todos os projetos locais deste espaço? Exporte primeiro. A conta remota e o MVP serão preservados.',
                    )
                  ) {
                    await queue.current
                    await clear(owner)
                    refresh()
                  }
                }}
              >
                Apagar projetos deste espaço
              </button>
            </section>
          </>
        )}
        {route === 'ia' && <AI />}
        {route === 'academy' && <Academy />}
        {p && (
          <div className="stack" key={p.id + route}>
            {route === 'equipe' && (
              <section className="panel stack">
                <h2>Colaboradores do projeto</h2>
                <Form data={p.data} change={patch} names={['Participantes']} />
              </section>
            )}
            {(route === 'protocolo' || route === 'manuscrito') && (
              <Documents {...props} />
            )}
            {route === 'busca' && <Strategy {...props} />}
            {route === 'biblioteca' && <Library {...props} />}
            {selection && (
              <Selection
                {...props}
                legacy={route === 'selecao' ? undefined : route}
              />
            )}
            {(route === 'extracao' || route === 'risco') && (
              <Extraction {...props} />
            )}
            {route === 'stats' && <Analysis {...props} />}
            <ContextHelp route={route} />
            {!['ia', 'academy', 'inicio', 'projetos', 'configuracoes'].includes(
              route,
            ) && (
              <details>
                <summary>Priori IA · instruções para revisão</summary>
                <AI />
              </details>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
