import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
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
    .locator(route.startsWith('app/') ? 'main h1' : 'main')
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
  await app('projetos?novo=1')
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
  await label('Base de origem').fill('PubMed')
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
  await page.getByLabel('Anexar ou substituir').first().setInputFiles({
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
  await label('Base de origem').fill('Embase')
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
  await page
    .getByRole('link', { name: 'Textos completos', exact: true })
    .click()
  await label('Recuperação').selectOption('Recuperado')
  await saved()
  await decide('A', 'Incluir')
  await decide('B', 'Incluir')
  await app('prisma')
  const diagram = page.locator('.prisma-print svg')
  const model = label('Modelo PRISMA 2020')
  for (const id of ['new-other', 'updated', 'updated-other', 'new']) {
    await model.selectOption(id)
    await saved()
    await diagram.locator('[data-box="identified"]').waitFor()
    assert.equal(
      await diagram.locator('[data-box="other-identified"]').count(),
      id.endsWith('-other') ? 1 : 0,
    )
    assert.equal(
      await diagram.locator('[data-box="previous"]').count(),
      id.startsWith('updated') ? 1 : 0,
    )
  }
  const box = diagram.locator('[data-box="identified"]')
  const original = await box.getAttribute('transform')
  await label('Caixa do fluxograma').selectOption('identified')
  await click('Direita')
  await saved()
  const moved = await box.getAttribute('transform')
  assert.notEqual(moved, original)
  await page.reload()
  assert.equal(await box.getAttribute('transform'), moved)
  await box.scrollIntoViewIfNeeded()
  const figureBox = await box.boundingBox()
  assert(figureBox)
  await page.mouse.move(figureBox.x + 20, figureBox.y + 30)
  await page.mouse.down()
  await page.mouse.move(figureBox.x + 48, figureBox.y + 39, { steps: 4 })
  await page.mouse.up()
  await saved()
  assert.notEqual(await box.getAttribute('transform'), moved)
  await click('Restaurar layout')
  await saved()
  assert.equal(await box.getAttribute('transform'), original)
  const svg = await readFile(await file('SVG'), 'utf8')
  assert(svg.includes('viewBox=') && svg.includes('Novos estudos incluídos'))
  const png = await readFile(await file('PNG'))
  assert(png.readUInt32BE(16) >= 1440)
  const json = JSON.parse(await readFile(await file('JSON'), 'utf8'))
  assert.deepEqual(json.recent, { studies: 1, reports: 1 })
  assert.equal(json.model, 'new')
  const printed = await page.pdf()
  assert.equal(printed.subarray(0, 5).toString(), '%PDF-')
  await file('Motivos de exclusão JSON')
  await wait('Novos relatórios incluídos · 1')
  await page.getByLabel('Edição manual').check()
  await saved()
  await label('Identificados').fill('-1')
  await wait('inteiros não negativos')
  await page.getByLabel('Edição manual').uncheck()
  await saved()
  await wait('Novos relatórios incluídos · 1')
  await app('selecao?etapa=incluidos')
  await wait('1 relatórios')
  await file('Exportar decisões finais CSV')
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
  await app('configuracoes')
  await page.getByLabel('Restaurar JSON').setInputFiles(backup)
  await page.waitForFunction(() =>
    document
      .querySelector('.desk select')
      ?.selectedOptions[0]?.textContent.includes('cópia'),
  )
  await app('stats')
  await wait('CSV numérico')
  const screenshotDir = process.env.PRIORI_SCREENSHOTS
  if (screenshotDir) await mkdir(screenshotDir, { recursive: true })
  for (const width of [375, 768, 1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: 820 })
    for (const route of [
      '',
      'academy',
      'servicos',
      'projetos',
      'entrar',
      'privacidade',
      'app/selecao?etapa=fluxograma',
      'app/nuvem',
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
      await size(width + ':' + route)
      if (!route && width >= 768)
        assert.equal(
          await page
            .getByRole('button', { name: 'Menu', exact: true })
            .isVisible(),
          false,
        )
      if (route === 'app/inicio' && width >= 900)
        assert.equal(
          await page
            .getByRole('button', { name: 'Módulos da pesquisa', exact: true })
            .isVisible(),
          false,
        )
      if (
        screenshotDir &&
        [375, 1366].includes(width) &&
        ['', 'app/inicio', 'app/selecao?etapa=fluxograma'].includes(route)
      )
        await page.screenshot({
          path: path.join(
            screenshotDir,
            (route.includes('fluxograma')
              ? 'prisma'
              : route
                ? 'painel'
                : 'home') +
              '-' +
              width +
              '.png',
          ),
          fullPage: true,
        })
    }
  }
  await page.setViewportSize({ width: 375, height: 820 })
  await go('')
  await page.getByRole('button', { name: 'Menu', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page
    .getByRole('navigation', { name: 'Navegação principal' })
    .getByRole('link', { name: 'Serviços & Kits' })
    .click()
  await wait('Contato em breve')
  assert.equal(await page.locator('a[href^="https://wa.me"]').count(), 0)
  await go('projetos')
  await wait('Não há oportunidades de pesquisa abertas')
  await click('Ativar tema escuro')
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  await size('dark:projetos')
  await app('inicio')
  await size('dark:inicio')
  await click('Ativar tema claro')
  await app('projetos')
  const archived = page.locator('article').filter({
    has: page.getByRole('heading', {
      name: 'Sintético (cópia)',
      exact: true,
    }),
  })
  await archived
    .getByRole('button', { name: 'Arquivar projeto', exact: true })
    .click()
  await saved()
  await page.reload()
  await archived
    .getByRole('button', { name: 'Restaurar projeto arquivado' })
    .click()
  await saved()
  await label('Projeto ativo').selectOption({ label: 'Sintético' })
  await app('stats')
  await wait('CSV numérico')
  await go('academy')
  await click('População')
  await wait('Resposta correta')
  await app('ia')
  await wait('Provedor de IA não configurado')
  await page.getByRole('checkbox').first().check()
  await wait('IA desativada')
  await app('nuvem')
  await wait('somente com o ambiente local Supabase')
  await app('inicio')
  await create('Volume')
  await app('biblioteca')
  assert.equal(await page.getByText(/\b0 registros\b/).count(), 1)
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
