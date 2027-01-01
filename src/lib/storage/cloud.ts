import type { SupabaseClient } from '@supabase/supabase-js'
import type { Project } from './index'
export async function copyMetadata(client: SupabaseClient, p: Project) {
  const { error } = await client
    .from('projects')
    .insert({ title: p.title, data: { design: p.design } })
  if (error) throw error
}
