import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { designs } from './index'
import type { ProjectScope } from './scope'

const projectMetadata = z.object({
  id: z.uuid(),
  owner_id: z.uuid(),
  title: z.string().min(1),
  data: z.object({ design: z.enum(designs).optional() }),
  archived_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  revision: z.int().nonnegative(),
})
const editable = z.object({
  title: z.string().trim().min(1).max(240),
  design: z.enum(designs),
})
export type CloudProject = z.infer<typeof projectMetadata>
export type ProjectDraft = z.infer<typeof editable>

const fields =
  'id,owner_id,title,data,archived_at,created_at,updated_at,revision'
export function cloudProjects(client: SupabaseClient, scope: ProjectScope) {
  if (scope.kind !== 'cloud') throw Error('Escopo da nuvem inválido.')
  const owner = z.uuid().parse(scope.owner)
  const parse = (value: unknown) => {
    const project = projectMetadata.parse(value)
    if (project.owner_id !== owner)
      throw Error('Projeto fora do escopo da conta.')
    return project
  }
  const scoped = () => client.from('projects')
  function failure(error: unknown) {
    if (error)
      throw Error(
        'O Supabase não confirmou a operação. Verifique a sessão e a conexão.',
      )
  }
  return {
    async list() {
      const { data, error } = await scoped()
        .select(fields)
        .retry(false)
        .eq('owner_id', owner)
        .order('updated_at', { ascending: false })
        .limit(100)
      failure(error)
      return (data ?? []).map(parse)
    },
    async read(id: string) {
      const { data, error } = await scoped()
        .select(fields)
        .retry(false)
        .eq('owner_id', owner)
        .eq('id', z.uuid().parse(id))
        .maybeSingle()
      failure(error)
      return data ? parse(data) : null
    },
    async create(draft: ProjectDraft) {
      const { title, design } = editable.parse(draft)
      const { data, error } = await scoped()
        .insert({ title, data: { design } })
        .select(fields)
        .retry(false)
        .single()
      failure(error)
      return parse(data)
    },
    async update(
      project: CloudProject,
      draft: ProjectDraft,
      archived: boolean,
    ) {
      const current = parse(project)
      const { title, design } = editable.parse(draft)
      const archived_at = archived
        ? current.archived_at || new Date().toISOString()
        : null
      const { data, error } = await scoped()
        .update({ title, data: { design }, archived_at })
        .eq('id', current.id)
        .eq('owner_id', owner)
        .eq('revision', current.revision)
        .select(fields)
        .retry(false)
        .maybeSingle()
      failure(error)
      if (!data)
        throw Error(
          'A versão mudou ou o projeto ficou indisponível. Recarregue para conferir.',
        )
      return parse(data)
    },
  }
}
