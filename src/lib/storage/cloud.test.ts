import { createClient } from '@supabase/supabase-js'
import { expect, it } from 'vitest'
import { cloudProjects } from './cloud'
import { deviceScope } from './scope'

const owner = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const row = {
  id,
  owner_id: owner,
  title: 'Síntese',
  revision: 4,
  data: { design: 'Revisão sistemática' },
  archived_at: null,
  created_at: '2027-01-01',
  updated_at: '2027-01-01',
}

it('separa os espaços e filtra o catálogo remoto pelo dono', async () => {
  expect(deviceScope()).toEqual({ kind: 'anonymous', owner: 'local' })
  expect(deviceScope(owner)).toEqual({ kind: 'account-device', owner })
  const client = createClient('http://127.0.0.1:54321', 'public-fixture', {
    auth: { persistSession: false },
    global: {
      fetch: async (input) => {
        const query = new URL(String(input)).searchParams
        expect(query.get('owner_id')).toBe('eq.' + owner)
        return Response.json([{ ...row, owner_id: id }])
      },
    },
  })
  await expect(
    cloudProjects(client, { kind: 'cloud', owner }).list(),
  ).rejects.toThrow('fora do escopo')
})
it('envia só campos editáveis e condiciona atualização à revisão carregada', async () => {
  const client = createClient('http://127.0.0.1:54321', 'public-fixture', {
    auth: { persistSession: false },
    global: {
      fetch: async (input, init) => {
        const request = new URL(String(input))
        expect(request.searchParams.get('revision')).toBe('eq.4')
        expect(request.searchParams.get('id')).toBe('eq.' + id)
        expect(request.searchParams.get('owner_id')).toBe('eq.' + owner)
        expect(Object.keys(JSON.parse(String(init?.body))).sort()).toEqual([
          'archived_at',
          'data',
          'title',
        ])
        return Response.json([])
      },
    },
  })
  const repo = cloudProjects(client, { kind: 'cloud', owner })
  await expect(
    repo.update(
      { ...row, data: { design: 'Revisão sistemática' } },
      { title: 'Revisão', design: 'Revisão sistemática' },
      true,
    ),
  ).rejects.toThrow('versão mudou')
})
it('informa falha de rede sem exibir informação do transporte', async () => {
  const client = createClient('http://127.0.0.1:54321', 'public-fixture', {
    auth: { persistSession: false },
    global: {
      fetch: async () => {
        throw Error('transporte detalhado')
      },
    },
  })
  await expect(
    cloudProjects(client, { kind: 'cloud', owner }).list(),
  ).rejects.toThrow('Supabase não confirmou')
})
