import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { cloudProjectClient } from '../lib/auth'
import {
  cloudProjects,
  type CloudProject,
  type ProjectDraft,
} from '../lib/storage/cloud'
import { designs } from '../lib/storage'
import { json } from './Desk'

export function CloudProjects({ owner }: { owner?: string }) {
  if (!cloudProjectClient)
    return (
      <section className="stack">
        <h1>Projetos em nuvem</h1>
        <p>
          Disponíveis somente com o ambiente local Supabase configurado para
          desenvolvimento.
        </p>
        <Link to="/app/projetos">Abrir projetos neste dispositivo</Link>
      </section>
    )
  if (!owner)
    return (
      <section className="stack">
        <h1>Projetos em nuvem</h1>
        <p>
          Entre com sua conta para gerenciar os metadados no ambiente de
          desenvolvimento.
        </p>
        <Link to="/entrar?modo=login">Entrar</Link>
        <Link to="/app/projetos">Abrir projetos neste dispositivo</Link>
      </section>
    )
  return <CloudAccount key={owner} owner={owner} />
}

function CloudAccount({ owner }: { owner: string }) {
  const repository = useMemo(
    () =>
      cloudProjectClient &&
      cloudProjects(cloudProjectClient, { kind: 'cloud', owner }),
    [owner],
  )
  const [items, setItems] = useState<CloudProject[]>([])
  const [selected, setSelected] = useState<CloudProject | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [title, setTitle] = useState('')
  const [design, setDesign] = useState<ProjectDraft['design']>(designs[0])
  useEffect(() => {
    if (!repository) return
    let active = true
    setBusy(true)
    repository
      .list()
      .then((rows) => {
        if (active) {
          setItems(rows)
          setError('')
        }
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      active = false
    }
  }, [repository, refresh])

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      await action()
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Falha de conexão com o Supabase.',
      )
    } finally {
      setBusy(false)
    }
  }
  function upsert(project: CloudProject) {
    setItems((current) => [
      project,
      ...current.filter((p) => p.id !== project.id),
    ])
    setStatus('Metadados salvos no Supabase de desenvolvimento.')
  }
  function clearForm() {
    setSelected(null)
    setTitle('')
    setDesign(designs[0])
  }
  return (
    <section className="stack">
      <h1>Projetos em nuvem</h1>
      <p className="note">
        Ambiente de desenvolvimento. Apenas título, tipo de estudo, estado de
        arquivo e versão ficam no Supabase. Protocolos, artigos, triagem e PDFs
        continuam no dispositivo. O acesso à conta não importa nem transfere
        projetos.
      </p>
      <Link to="/app/projetos">Abrir projetos neste dispositivo</Link>
      {error && (
        <p className="note" role="alert">
          {error}
        </p>
      )}
      <p role="status">{busy ? 'Consultando o Supabase…' : status}</p>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (!repository || !title.trim()) return
          void run(async () => {
            const project = selected
              ? await repository.update(
                  selected,
                  { title, design },
                  Boolean(selected.archived_at),
                )
              : await repository.create({ title, design })
            upsert(project)
            clearForm()
          })
        }}
      >
        <h2>{selected ? 'Editar metadados' : 'Criar projeto de metadados'}</h2>
        <div className="field-grid">
          <label>
            Título
            <input
              required
              maxLength={240}
              value={title}
              disabled={busy}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Tipo de estudo
            <select
              value={design}
              disabled={busy}
              onChange={(e) =>
                setDesign(e.target.value as ProjectDraft['design'])
              }
            >
              {designs.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="cluster">
          <button className="button primary" disabled={busy}>
            {selected ? 'Salvar edições' : 'Criar na nuvem'}
          </button>
          {selected && (
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={clearForm}
            >
              Cancelar edição
            </button>
          )}
        </div>
      </form>
      <div className="cluster">
        <button
          className="button"
          disabled={busy}
          onClick={() => {
            clearForm()
            setBusy(true)
            setError('')
            setRefresh((v) => v + 1)
          }}
        >
          Atualizar lista
        </button>
      </div>
      {!items.length && !busy && !error && (
        <p>Nenhum projeto na nuvem nesta conta.</p>
      )}
      {items.length >= 100 && (
        <p>Mostrando os 100 projetos atualizados mais recentemente.</p>
      )}
      {items.map((project) => (
        <article className="panel stack" key={project.id}>
          <h2>{project.title}</h2>
          <p>
            {project.data.design || 'Tipo não informado'} ·{' '}
            {project.archived_at ? 'Arquivado' : 'Ativo'} · revisão{' '}
            {project.revision}
          </p>
          <div className="cluster">
            <button
              className="button"
              disabled={busy}
              onClick={() => {
                if (repository)
                  void run(async () => {
                    const current = await repository.read(project.id)
                    if (!current) throw Error('Projeto indisponível.')
                    setSelected(current)
                    setTitle(current.title)
                    setDesign(current.data.design || designs[0])
                  })
              }}
            >
              Consultar e editar
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={() => {
                if (repository)
                  void run(async () => {
                    const next = await repository.update(
                      project,
                      {
                        title: project.title,
                        design: project.data.design || designs[0],
                      },
                      !project.archived_at,
                    )
                    upsert(next)
                    if (selected?.id === next.id) clearForm()
                  })
              }}
            >
              {project.archived_at ? 'Restaurar' : 'Arquivar'}
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={() => {
                if (repository)
                  void run(async () => {
                    const current = await repository.read(project.id)
                    if (!current) throw Error('Projeto indisponível.')
                    json(
                      { scope: 'cloud-metadata', schema: 1, project: current },
                      'priori-metadados',
                    )
                  })
              }}
            >
              Exportar metadados JSON
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}
