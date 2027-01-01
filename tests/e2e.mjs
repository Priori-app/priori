import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({
  preview: { port: 4177, strictPort: true, host: '127.0.0.1' },
})
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
})
const page = await browser.newPage({ viewport: { width: 375, height: 820 } })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(e)
})
const click = (name) => page.getByRole('button', { name, exact: true }).click()
const label = (name) => page.getByLabel(new RegExp('^' + name)).first()
const wait = (t) => page.getByText(t, { exact: false }).first().waitFor()
const saved = () => wait('Salvo neste dispositivo')
async function go(route) {
  await page.goto('http://127.0.0.1:4177/#/' + route)
  await page.waitForTimeout(130)
  await page
    .locator(route.startsWith('app/') ? '.desk h1' : 'main')
    .first()
    .waitFor()
}
async function size(route) {
  const diff = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  )
  if (diff) errors.push([route, diff])
}
const app = (r) => go('app/' + r)
async function file(name) {
  const [d] = await Promise.all([page.waitForEvent('download'), click(name)])
  assert.equal(await d.failure(), null)
  return await d.path()
}
async function upload(name, text) {
  await page
    .getByLabel('Importar CSV')
    .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) })
  await click('Confirmar importação')
  await saved()
}
async function create(title) {
  await label('Título provisório').fill(title)
  await click('Criar projeto')
  await saved()
}
async function run() {
  const focused = process.argv.includes('--pdf')
  if (focused) {
    await go('')
    await size('home')
  }
  await app('inicio')
  await create('Sintético')
  if (!focused) {
    await app('protocolo')
    await page.locator('.desk textarea').first().fill('Pergunta sintética')
    await click('Salvar versão')
    await saved()
    await file('Word')
    await app('busca')
    await page.locator('.desk textarea').first().fill('diabetes')
    await click('Registrar busca')
    await saved()
  }
  await app('biblioteca')
  await upload('a.csv', 'Title,DOI\nAlpha,10.1000/test')
  const pdf = await page.pdf()
  const external = []
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).hostname === '127.0.0.1')
      return route.continue()
    external.push(route.request().url())
    return route.abort()
  })
  await page.getByText('Alpha', { exact: true }).first().click()
  await page.getByText('PDF e notas locais').first().click()
  page.once('dialog', (d) => d.accept())
  await page
    .getByLabel('Anexar ou substituir')
    .first()
    .setInputFiles({
      name: 'exemplo.pdf',
      mimeType: 'application/pdf',
      buffer: pdf,
    })
  await page.waitForFunction(
    () => document.querySelector('.desk canvas')?.width > 300,
  )
  await page.getByLabel('Nota da página').first().fill('Observação sintética')
  await saved()
  await click('Fechar PDF')
  await click('Consultar anexo')
  await page.waitForFunction(
    () => document.querySelector('.desk canvas')?.width > 300,
  )
  assert.equal(
    await page.getByLabel('Nota da página').first().inputValue(),
    'Observação sintética',
  )
  await size('biblioteca')
  page.once('dialog', (d) => d.accept())
  await click('Remover PDF')
  await page.locator('.desk canvas').waitFor({ state: 'detached' })
  assert.deepEqual(external, [])
  await page.unroute('**/*')
  if (focused) {
    assert.deepEqual(errors, [])
    console.log('PDF OK')
    return
  }
  await upload('b.ris', 'TY  - JOUR\nTI  - Alpha\nDO  - 10.1000/test\nER  -\n')
  await app('duplicatas')
  await click('Manter primeiro e retirar duplicata')
  await saved()
  await app('triagem')
  await label('Revisão').selectOption('dupla')
  await saved()
  async function decide(who, action) {
    await label('Revisor').selectOption(who)
    await click(action)
    await saved()
    await page.waitForTimeout(100)
  }
  await decide('A', 'Incluir')
  await decide('B', 'Excluir')
  await wait('Resultado: Conflito')
  await decide('consenso', 'Incluir')
  await label('Etapa').selectOption('texto')
  await label('Recuperação').selectOption('Recuperado')
  await saved()
  await decide('A', 'Incluir')
  await decide('B', 'Incluir')
  await app('prisma')
  await file('SVG')
  await app('extracao')
  await label('Desfecho').fill('Sintético')
  await saved()
  await label('Fonte exata').fill('Tabela 1')
  await saved()
  await click('Enviar desfecho à metanálise')
  await saved()
  await app('risco')
  await page.locator('.desk textarea').first().fill('Avaliação sintética')
  await saved()
  await app('stats')
  await label('Nome do desfecho').fill('Teste')
  await page
    .locator('.desk textarea')
    .first()
    .fill('A\t1\t0\t2\nB\t2\t1\t3\nC\t4\t3\t5')
  await page.getByText('Análises exploratórias').click()
  await click('Omitir um estudo por vez')
  await wait('sem o estudo')
  await label('Um grupo').fill('X\nX\nY')
  await wait('Q entre grupos')
  await click('Congelar análise')
  await saved()
  for (const f of ['CSV numérico', 'SVG', 'PNG']) await file(f)
  await page.reload()
  await wait('CSV numérico')
  const backup = await file('Exportar projeto JSON')
  await app('inicio')
  await page.getByLabel('Restaurar JSON').setInputFiles(backup)
  await page.waitForFunction(() =>
    document
      .querySelector('.desk select')
      ?.selectedOptions[0]?.textContent.includes('cópia'),
  )
  await app('stats')
  await wait('CSV numérico')
  for (const width of [375, 1366]) {
    await page.setViewportSize({ width, height: 820 })
    for (const route of [
      '',
      'academy',
      'servicos',
      'projetos',
      'entrar',
      'privacidade',
      'termos',
      'painel',
      'ferramentas',
      'ferramentas/triagem',
      'ferramentas/forest-plot',
      ...'inicio projetos biblioteca protocolo busca duplicatas triagem prisma extracao risco stats ia equipe academy manuscrito configuracoes'
        .split(' ')
        .map((r) => 'app/' + r),
    ]) {
      await go(route)
      await size(route)
    }
  }
  await go('academy')
  await click('População')
  await wait('Resposta correta')
  await app('ia')
  await wait('Provedor de IA não configurado')
  await page.getByRole('checkbox').first().check()
  await wait('IA desativada')
  await app('inicio')
  await create('Volume')
  await app('biblioteca')
  console.time('CSV')
  await upload(
    'volume.csv',
    'Title,DOI\n' +
      Array.from(
        { length: 5500 },
        (_, i) => 'Synthetic ' + i + ',10.1000/' + i,
      ).join('\n'),
  )
  await wait('5500 registros')
  console.timeEnd('CSV')
  for (const [r, t] of [
    ['duplicatas', '0 pares candidatos'],
    ['triagem', '/ 5500'],
  ]) {
    console.time(r)
    await app(r)
    await wait(t)
    console.timeEnd(r)
  }
  assert.deepEqual(errors, [])
  console.log('OK', browser.version())
}
try {
  await run()
} catch (e) {
  console.log(
    page.url(),
    (await page.locator('body').innerText()).slice(-850),
    errors,
  )
  throw e
} finally {
  await browser.close()
  server.httpServer.close()
}
