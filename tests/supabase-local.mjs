import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { publicSupabaseConfig } from '../src/lib/authConfig.ts'

const api = 'http://127.0.0.1:54321'
const mailpit = 'http://127.0.0.1:54324'
const redirect = 'http://127.0.0.1:5173/'
const key = process.env.PRIORI_LOCAL_PUBLIC_KEY
if (!publicSupabaseConfig(api, key)) {
  console.error(
    'Informe a chave pública do Supabase local em PRIORI_LOCAL_PUBLIC_KEY.',
  )
  process.exit(2)
}
const makeClient = () =>
  createClient(api, key, {
    auth: {
      flowType: 'pkce',
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })
const makeSecret = () => randomUUID() + '!A_8'
function expectOk(result, operation) {
  if (result.error)
    throw Error(operation + ' não foi aprovada pela instância local.')
  return result.data
}
async function finishEmail(client, email, kind) {
  const search = new URL('/api/v1/search', mailpit)
  search.searchParams.set('query', 'to:' + email)
  for (let retry = 0; retry < 25; retry++) {
    const response = await fetch(search)
    if (!response.ok) throw Error('Mailpit local indisponível.')
    const list = await response.json()
    for (const message of list.messages ?? []) {
      const info = await fetch(
        new URL('/api/v1/message/' + encodeURIComponent(message.ID), mailpit),
      )
      if (!info.ok) continue
      const body = await info.json()
      const candidates = [
        ...(body.Text || '').matchAll(/https?:\/\/[^\s<>"]+/g),
        ...(body.HTML || '').matchAll(/https?:\/\/[^\s<>"]+/g),
      ]
      for (const [candidate] of candidates) {
        const url = new URL(candidate.replaceAll('&amp;', '&'))
        if (
          url.origin !== api ||
          url.pathname !== '/auth/v1/verify' ||
          url.searchParams.get('type') !== kind
        )
          continue
        const response = await fetch(url, { redirect: 'manual' })
        const target = new URL(response.headers.get('location') || redirect)
        const code = target.searchParams.get('code')
        if (target.origin !== new URL(redirect).origin || !code)
          throw Error('Callback PKCE local inesperado.')
        return expectOk(
          await client.auth.exchangeCodeForSession(code),
          'Troca PKCE',
        )
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  throw Error('A mensagem sintética esperada não chegou ao Mailpit local.')
}
async function register(client) {
  const email = 'priori-' + randomUUID() + '@example.com'
  const password = makeSecret()
  const signup = expectOk(
    await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirect },
    }),
    'Cadastro',
  )
  assert.equal(Boolean(signup.session), false)
  await finishEmail(client, email, 'signup')
  const user = expectOk(await client.auth.getUser(), 'Validação de sessão').user
  assert.equal(Boolean(user?.email_confirmed_at), true)
  return { email, password }
}
try {
  const a = makeClient(),
    b = makeClient(),
    anon = makeClient()
  const aCred = await register(a)
  await register(b)
  const project = expectOk(
    await a
      .from('projects')
      .insert({ title: 'Projeto sintético A', data: {} })
      .select('id, revision, archived_at')
      .single(),
    'Criação própria',
  )
  assert.equal(
    expectOk(
      await a.from('projects').select('id').eq('id', project.id),
      'Leitura própria',
    ).length,
    1,
  )
  assert.equal(
    expectOk(
      await b.from('projects').select('id').eq('id', project.id),
      'Leitura de outra conta',
    ).length,
    0,
  )
  assert.equal(
    expectOk(
      await b
        .from('projects')
        .update({ title: 'Outro' })
        .eq('id', project.id)
        .select('id'),
      'Atualização de outra conta',
    ).length,
    0,
  )
  assert.equal(
    expectOk(
      await b.from('projects').delete().eq('id', project.id).select('id'),
      'Exclusão de outra conta',
    ).length,
    0,
  )
  assert.equal(Boolean((await anon.from('projects').select('id')).error), true)
  assert.equal(
    Boolean((await a.from('project_members').select('project_id')).error),
    true,
  )
  const version = expectOk(
    await a
      .from('projects')
      .update({
        title: 'Projeto editado',
        data: { design: 'Revisão sistemática' },
      })
      .eq('id', project.id)
      .eq('revision', project.revision)
      .select('revision, title')
      .single(),
    'Edição de metadados',
  )
  assert.equal(version.title, 'Projeto editado')
  assert.equal(version.revision, project.revision + 1)
  const stale = expectOk(
    await a
      .from('projects')
      .update({ title: 'Revisão antiga' })
      .eq('id', project.id)
      .eq('revision', project.revision)
      .select('id'),
    'Controle de revisão',
  )
  assert.equal(stale.length, 0)
  const archived = expectOk(
    await a
      .from('projects')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', project.id)
      .select('revision, archived_at')
      .single(),
    'Arquivamento',
  )
  assert.equal(Boolean(archived.archived_at), true)
  const restored = expectOk(
    await a
      .from('projects')
      .update({ archived_at: null })
      .eq('id', project.id)
      .select('revision, archived_at')
      .single(),
    'Restauração',
  )
  assert.equal(restored.archived_at, null)
  assert.equal(restored.revision, archived.revision + 1)
  for (const table of [
    'protocols',
    'search_strategies',
    'references',
    'screening_decisions',
    'extraction_data',
    'risk_assessments',
    'meta_analyses',
    'documents',
    'ai_interactions',
    'audit_logs',
  ]) {
    assert.equal(
      Boolean((await a.from(table).select('id').limit(1)).error),
      true,
    )
  }

  expectOk(await a.auth.signOut({ scope: 'local' }), 'Logout')
  assert.equal(Boolean((await a.from('projects').select('id')).error), true)
  expectOk(
    await a.auth.resetPasswordForEmail(aCred.email, { redirectTo: redirect }),
    'Solicitação de recuperação',
  )
  await finishEmail(a, aCred.email, 'recovery')
  const password = makeSecret()
  expectOk(await a.auth.updateUser({ password }), 'Nova senha')
  expectOk(await a.auth.signOut({ scope: 'local' }), 'Logout após recuperação')
  const initial = expectOk(
    await a.auth.signInWithPassword({ email: aCred.email, password }),
    'Login com nova senha',
  ).session
  assert(initial)
  if (process.env.PRIORI_AUTH_BROWSER === '1')
    await verifyBrowser(aCred.email, password)
  await new Promise((resolve) => setTimeout(resolve, 1200))
  const renewed = expectOk(
    await a.auth.refreshSession(),
    'Renovação de sessão',
  ).session
  assert(
    renewed && renewed.expires_at > initial.expires_at,
    'Expiração da sessão não foi estendida.',
  )
  const remaining = initial.expires_at * 1000 - Date.now()
  if (remaining > 75000)
    throw Error('A expiração do JWT local deve ser de 60 segundos.')
  await new Promise((resolve) =>
    setTimeout(resolve, Math.max(0, remaining) + 1500),
  )
  assert.equal(
    Boolean((await a.auth.getUser(initial.access_token)).error),
    true,
  )
  expectOk(
    await a.auth.refreshSession(),
    'Sessão utilizável após expirar o token anterior',
  )
  expectOk(
    await a.from('projects').delete().eq('id', project.id),
    'Limpeza do projeto sintético',
  )
  console.log(
    'Auth local, PKCE, recuperação, logout, renovação, expiração, isolamento e ciclo dos metadados aprovados.',
  )
} catch (error) {
  console.error(
    error instanceof Error &&
      /instância local|Mailpit|Callback PKCE/.test(error.message)
      ? error.message
      : 'A verificação isolada do Auth ou da Data API falhou.',
  )
  process.exitCode = 1
}

async function verifyBrowser(email, password) {
  const { chromium } = await import('playwright-core')
  const path = process.env.CHROME_PATH
  if (!path)
    throw Error(
      'Informe CHROME_PATH para a verificação de sessão no navegador.',
    )
  const browser = await chromium.launch({ executablePath: path })
  try {
    const page = await browser.newPage()
    const deadline = { timeout: 15000 }
    await page.goto(redirect + '#/entrar')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha', { exact: true }).fill(password)
    await page
      .getByRole('tabpanel')
      .getByRole('button', { name: 'Entrar', exact: true })
      .click()
    await page.getByRole('heading', { name: 'Sessão ativa' }).waitFor(deadline)
    await page.reload()
    await page.getByRole('heading', { name: 'Sessão ativa' }).waitFor(deadline)
    await page.goto(redirect + '#/app/nuvem')
    await page
      .getByRole('heading', { name: 'Projeto editado', exact: true })
      .waitFor(deadline)
    await page.locator('header .account-menu summary').click()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
    await page
      .getByText('Entre com sua conta para gerenciar os metadados', {
        exact: false,
      })
      .waitFor(deadline)
    console.log('Sessão na SPA restaurada após recarga e encerrada no logout.')
  } finally {
    await browser.close()
  }
}
