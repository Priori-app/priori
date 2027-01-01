import { Academy, AI, Package } from './Extras'
import { lazy } from 'react'
const Analysis = lazy(() =>
  import('./Analysis').then((m) => ({ default: m.Analysis })),
)
import { Extraction } from './Extraction'
import { Prisma } from './Prisma'
import { Review } from './Review'
import { Duplicates } from './Duplicates'
import { Library } from './Library'
import { Strategy } from './Strategy'
import { Documents } from './Documents'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  backup,
  clear,
  commit,
  create,
  designs,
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
  'Extração',
  'Risco de viés & GRADE',
  'Metanálise / Stats',
  'Priori IA',
  'Equipe',
  'Academy',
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
export default function Desk({ owner }: { owner: string }) {
  const key = 'priori:active:' + owner
  const [all, setAll] = useState<Project[]>([])
  const [id, setId] = useState(String(readLocal(key) ?? ''))
  const [message, setMessage] = useState('Carregando…')
  const [title, setTitle] = useState('')
  const [design, setDesign] = useState<Project['design']>(designs[0])
  const queue = useRef(Promise.resolve())
  const revisions = useRef(new Map<string, number>())
  const failed = useRef(new Set<string>())
  const p = all.find((item) => item.id === id) ?? all[0]
  const route = useLocation().pathname.split('/')[2] || 'inicio'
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
  const overview = route === 'inicio' || route === 'projetos'
  useEffect(() => {
    if (p && !overview && !settings) writeLocal('last:' + p.id, route)
  }, [p?.id, route, overview, settings])
  return (
    <div className="desk">
      <nav aria-label="Área de trabalho">
        {sections.map((label, i) => (
          <NavLink key={label} to={'/app/' + paths[i]}>
            {label}
          </NavLink>
        ))}
      </nav>
      <section className="stack">
        <h1>{sections[paths.indexOf(route)] ?? 'Pesquisa'}</h1>
        <div className="cluster">
          <span>
            {owner === 'local' ? 'Local anônimo' : 'Conta · neste dispositivo'}
          </span>
          <span role="status">{message}</span>
        </div>
        {p && (
          <div className="cluster">
            <label>
              Projeto ativo
              <select value={p.id} onChange={(e) => select(e.target.value)}>
                {all.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="button"
              onClick={async () => {
                await queue.current
                json(await backup(p))
              }}
            >
              Exportar projeto JSON
            </button>
          </div>
        )}
        {(overview || settings || !p) && (
          <div className="panel stack">
            <form
              className="cluster"
              onSubmit={(e) => {
                e.preventDefault()
                if (!title.trim()) return
                const project = create(owner, title, design)
                select(project.id)
                void save(project)
                setTitle('')
              }}
            >
              <label>
                Título provisório
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                Tipo de estudo
                <select
                  value={design}
                  onChange={(e) =>
                    setDesign(e.target.value as Project['design'])
                  }
                >
                  {designs.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <button className="button primary">Criar projeto</button>
            </form>
            <label>
              Restaurar JSON em novo projeto
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  try {
                    if (f.size > 50000000) throw Error()
                    const project = await restore(
                      owner,
                      JSON.parse(await f.text()),
                    )
                    select(project.id)
                    refresh()
                  } catch {
                    setMessage('Backup inválido, grande demais ou sem espaço.')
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
                    if (!raw.some(Boolean)) throw Error('Sem dados do MVP')
                    json(raw, 'backup-mvp')
                    if (
                      confirm('Importar cópia do MVP após conferir o backup?')
                    ) {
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
            {settings && (
              <>
                <button
                  className="button"
                  onClick={async () =>
                    json(await Promise.all(all.map(backup)), 'todos')
                  }
                >
                  Exportar espaço local
                </button>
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
              </>
            )}
          </div>
        )}
        {p && (
          <div className="stack" key={p.id + route}>
            {overview && (
              <>
                {p.data.legacy && (
                  <p className="note">
                    Cópia do MVP. Revise a estratégia, os blocos livres, as
                    decisões importadas na etapa de título e as medidas antes de
                    continuar. Os dados originais continuam nas ferramentas
                    anteriores.
                  </p>
                )}
                <p>
                  {p.design} · Atualização{' '}
                  {new Date(p.updated).toLocaleString('pt-BR')}
                </p>
                <Form
                  data={p.data}
                  change={patch}
                  names={[
                    'Área da saúde',
                    'Objetivo geral',
                    'Objetivos específicos',
                    'Pergunta',
                    'Instituição',
                    'Responsável',
                    'Participantes',
                    'Cronograma',
                    'Registro',
                    'Etapa atual',
                  ]}
                />
                <Link
                  to={
                    '/app/' +
                    (readLocal('last:' + p.id) ||
                      (designs.indexOf(p.design) < 5
                        ? 'protocolo'
                        : 'manuscrito'))
                  }
                >
                  Continuar trabalho
                </Link>
              </>
            )}
            {(settings || route === 'equipe') && (
              <Form
                data={p.data}
                change={patch}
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
                  'Participantes',
                ]}
              />
            )}
            {(route === 'protocolo' || route === 'manuscrito') && (
              <Documents {...props} />
            )}
            {route === 'busca' && <Strategy {...props} />}
            {route === 'biblioteca' && <Library {...props} />}
            {route === 'duplicatas' && <Duplicates {...props} />}
            {route === 'triagem' && <Review {...props} />}
            {route === 'prisma' && <Prisma {...props} />}
            {(route === 'extracao' || route === 'risco') && (
              <Extraction {...props} />
            )}
            {route === 'stats' && <Analysis {...props} />}
            {route === 'ia' && <AI />}
            {route === 'academy' && <Academy />}
            {(settings || overview) && <Package {...props} />}
            {!['ia', 'academy'].includes(route) && (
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
