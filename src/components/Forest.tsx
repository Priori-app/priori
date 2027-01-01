import { useRef, useState } from 'react'
import { Download, FlaskConical, Plus, Trash2 } from 'lucide-react'
import { downloadBlob, keys, readLocal, writeLocal } from '../lib/browser'
import { blankStudy, forestExample, makeForest, maxStudies, measures, readForest, type ForestDraft, type StudyField } from '../lib/forest'
import { dichotomousEffect, genericEffect, metaAnalysis, type Scale } from '../lib/stats'
import { useAccessControl } from './AuthGate'
import { ToolHelp } from './ToolHelp'
import { ForestChart, type PlotStudy } from './ForestChart'

const generic = [['value', 'Estimativa'], ['lower', 'IC 95% inferior'], ['upper', 'IC 95% superior']] as const
const dichotomous = [['eventsA', 'Eventos (I)'], ['totalA', 'Total (I)'], ['eventsB', 'Eventos (C)'], ['totalB', 'Total (C)']] as const
const measureNames = { OR: 'OR · Razão de chances', RR: 'RR · Risco relativo', HR: 'HR · Razão de riscos instantâneos', DM: 'DM · Diferença de médias' }
const textFields = [['title', 'Título'], ['subtitle', 'Subtítulo'], ['left', 'Rótulo à esquerda'], ['right', 'Rótulo à direita']] as const

function numeric(value: string) {
  const clean = value.trim().replace(',', '.')
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(clean) ? Number(clean) : NaN
}

export function Forest({ onSave }: { onSave: () => void }) {
  const { canUse, requireAccess } = useAccessControl()
  const [draft, setDraft] = useState(() => canUse ? readForest(readLocal(keys.forest)) ?? makeForest() : forestExample())
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const fields = draft.mode === 'generic' ? generic : dichotomous
  const scale: Scale = draft.measure === 'DM' ? 'linear' : 'log'
  const studies: PlotStudy[] = []
  const errors = new Map<number, string>()
  draft.rows.forEach((row, i) => {
    if (!row.name.trim() && fields.every(([key]) => !row[key].trim())) return
    const name = row.name.trim() || 'Estudo ' + (i + 1)
    try {
      if (draft.mode === 'generic') {
        const effect = genericEffect({ value: numeric(row.value), lower: numeric(row.lower), upper: numeric(row.upper) }, scale)
        studies.push({ name, data: draft.measure, effect })
      } else {
        const a = { events: numeric(row.eventsA), total: numeric(row.totalA) }
        const b = { events: numeric(row.eventsB), total: numeric(row.totalB) }
        const effect = dichotomousEffect(a, b, draft.measure === 'RR' ? 'RR' : 'OR')
        studies.push({ name, data: a.events + '/' + a.total + ' · ' + b.events + '/' + b.total, effect })
      }
    } catch (error) {
      errors.set(i, error instanceof Error ? error.message : 'Estudo inválido.')
    }
  })

  let result: ReturnType<typeof metaAnalysis> | undefined
  let calculationError = ''
  if (studies.length && !errors.size) {
    try { result = metaAnalysis(studies.map(study => study.effect), scale, draft.model) }
    catch (error) { calculationError = error instanceof Error ? error.message : 'Falha no cálculo.' }
  }

  function update(next: ForestDraft) {
    if (!requireAccess()) return
    setDraft(next)
    const saved = writeLocal(keys.forest, next)
    setMessage(saved ? '' : 'O navegador não permitiu salvar o rascunho.')
    if (saved) onSave()
  }

  function edit(index: number, field: StudyField, value: string) {
    update({ ...draft, rows: draft.rows.map((row, i) => i === index ? { ...row, [field]: value } : row) })
  }

  async function exportPlot(format: 'svg' | 'png') {
    const plot = svg.current
    if (!plot || busy || !requireAccess()) return
    const content = new XMLSerializer().serializeToString(plot)
    const vector = new Blob([content], { type: 'image/svg+xml;charset=utf-8' })
    if (format === 'svg') {
      downloadBlob(vector, 'priori-forest-plot.svg')
      setMessage('SVG gerado.')
      return
    }
    const url = URL.createObjectURL(vector)
    setBusy(true)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = plot.width.baseVal.value * 2
      canvas.height = plot.height.baseVal.value * 2
      const context = canvas.getContext('2d')
      if (!context) throw new Error()
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const imageBlob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
      if (!imageBlob) throw new Error()
      if (!requireAccess()) return
      downloadBlob(imageBlob, 'priori-forest-plot-2x.png')
      setMessage('PNG 2× gerado.')
    } catch { setMessage('Não foi possível gerar o PNG. Tente baixar o SVG.') }
    finally {
      URL.revokeObjectURL(url)
      setBusy(false)
    }
  }

  function loadExample() {
    if (!requireAccess()) return
    if (draft.rows.some(row => Object.values(row).some(value => value.trim()))
      && !window.confirm('Substituir os estudos atuais pelo exemplo fictício?')) return
    update(forestExample())
  }

  return <section aria-labelledby="tool-title" className="stack">
    <div className="section-head">
      <div><h2 id="tool-title">Gerador de Forest Plot</h2><p>Combine estimativas por inverso da variância e exporte a figura.</p></div>
      {(result || errors.size > 0) && <button className="button" onClick={loadExample}><FlaskConical /> Carregar exemplo</button>}
    </div>
    <div className="forest-workspace">
      <div className="panel stack">
        <div className="field-grid three">
          <label>Modo dos estudos<select value={draft.mode} onChange={event => {
            const mode = event.target.value as ForestDraft['mode']
            const measure = mode === 'dichotomous' && !['OR', 'RR'].includes(draft.measure) ? 'RR' : draft.measure
            update({ ...draft, mode, measure })
          }}><option value="generic">Efeito genérico</option><option value="dichotomous">Dicotômico (2×2)</option></select></label>
          <label>Medida de efeito<select value={draft.measure} onChange={event => update({ ...draft, measure: event.target.value as ForestDraft['measure'] })}>
            {measures.filter(measure => draft.mode === 'generic' || ['OR', 'RR'].includes(measure)).map(measure => <option key={measure} value={measure}>{measureNames[measure]}</option>)}
          </select></label>
          <label>Modelo<select value={draft.model} onChange={event => update({ ...draft, model: event.target.value as ForestDraft['model'] })}>
            <option value="random">Aleatório · DerSimonian-Laird</option><option value="fixed">Fixo · Inverso da variância</option>
          </select></label>
        </div>
        <div className="cluster">
          <span className="pill">{scale === 'log' ? 'Escala logarítmica · nulidade 1' : 'Escala linear · nulidade 0'}</span>
          {draft.example && <span className="pill">Exemplo fictício</span>}
        </div>
        <div className="overflow-region" role="region" aria-label={canUse ? "Tabela editável de estudos" : "Tabela de estudos de exemplo"} tabIndex={0}>
          <table>
            <thead><tr><th scope="col">Estudo</th>{fields.map(([key, label]) => <th scope="col" key={key}>{label}</th>)}<th scope="col"><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>{draft.rows.map((row, i) => <tr key={i}>
              <td><input className="study-name" readOnly={!canUse} aria-label={'Nome do estudo ' + (i + 1)} placeholder={'Estudo ' + (i + 1)} value={row.name} onChange={event => edit(i, 'name', event.target.value)} /></td>
              {fields.map(([key, label]) => <td key={key}><input readOnly={!canUse} aria-invalid={errors.has(i)} aria-describedby={errors.has(i) ? 'study-error-' + i : undefined}
                aria-label={label + ' do estudo ' + (i + 1)} inputMode={draft.mode === 'generic' ? 'decimal' : 'numeric'} value={row[key]} onChange={event => edit(i, key, event.target.value)} /></td>)}
              <td><button className="icon-button" aria-label={'Remover estudo ' + (i + 1)} onClick={() => update({ ...draft, rows: draft.rows.filter((_, index) => index !== i) })}><Trash2 /></button></td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="cluster"><button className="button" disabled={draft.rows.length >= maxStudies}
          onClick={() => update({ ...draft, rows: [...draft.rows, blankStudy()] })}><Plus /> Adicionar estudo</button>
        {draft.example && <button className="button" onClick={() => update(makeForest())}>Limpar exemplo</button>}</div>
        {(errors.size > 0 || calculationError) && <div className="note" role="status">
          {calculationError}
          <ul>{[...errors].map(([index, error]) => <li id={'study-error-' + index} key={index}>Estudo {index + 1} — {error}</li>)}</ul>
        </div>}
      </div>
      <div className="panel stack">
        <div><h3>Figura e exportação</h3><p className="muted">O tema de exportação também é aplicado à prévia.</p></div>
        {result ? <div className="overflow-region plot-region" role="region" aria-label="Visualização do Forest Plot" tabIndex={0}>
          <ForestChart draft={draft} studies={studies} result={result} scale={scale} svgRef={svg} />
        </div> : <div className="empty stack">
          <p>{errors.size || calculationError ? 'Corrija os dados indicados para exibir a figura.' : 'Adicione um estudo completo para visualizar o gráfico.'}</p>
          {!errors.size && !calculationError && <button className="button" onClick={loadExample}><FlaskConical /> Carregar exemplo</button>}
        </div>}
        <div className="cluster">
          <button disabled={!result || busy} className="button primary" onClick={() => void exportPlot('svg')}><Download /> Baixar SVG</button>
          <button disabled={!result || busy} className="button" onClick={() => void exportPlot('png')}><Download /> {busy ? 'Gerando PNG…' : 'Baixar PNG (2×)'}</button>
        </div>
        <p role="status" className="status-text">{message}</p>
        <div className="help-group">
          <ToolHelp label="I²">Percentual da variabilidade das estimativas associado à heterogeneidade entre estudos.</ToolHelp>
          <ToolHelp label="τ²">Estimativa da variância dos efeitos verdadeiros entre estudos na escala de cálculo.</ToolHelp>
          <ToolHelp label="Q de Cochran">Estatística que compara a dispersão observada com a esperada sob um efeito comum.</ToolHelp>
          <ToolHelp label="DerSimonian-Laird">Método para estimar a variância entre estudos no modelo de efeitos aleatórios.</ToolHelp>
        </div>
        <div className="field-grid">{textFields.map(([key, label]) => <label key={key}>{label}
          <input value={draft[key]} readOnly={!canUse} maxLength={key === 'subtitle' ? 130 : key === 'title' ? 85 : 24}
            onChange={event => update({ ...draft, [key]: event.target.value })} /></label>)}</div>
        <label className="checkbox"><input type="checkbox" checked={draft.darkExport}
          onChange={event => update({ ...draft, darkExport: event.target.checked })} /> Exportar em tema escuro</label>
        <p className="note">Confira os resultados em software estatístico de referência antes da submissão. Dados dicotômicos com alguma célula zero recebem 0,5 nas quatro células do estudo.</p>
      </div>
    </div>
  </section>
}
