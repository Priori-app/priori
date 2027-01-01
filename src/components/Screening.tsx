import { useEffect, useState } from 'react'
import { ArrowDownToLine, ChevronLeft, ChevronRight, FileUp, FlaskConical, Plus, Trash2 } from 'lucide-react'
import { download, keys, readLocal, writeLocal } from '../lib/browser'
import { article, columns, exampleArticles, exportCsv, labels, maxArticles, normalized, parseCsv, readArticles, reasons, suggestedMapping, type Article, type Decision } from '../lib/screening'

const number = new Intl.NumberFormat('pt-BR')
const filters = ['all', 'pending', 'include', 'exclude', 'maybe'] as const

export function Screening({ onSave }: { onSave: () => void }) {
  const [items, setItems] = useState(() => readArticles(readLocal(keys.screening)) ?? [])
  const [draft, setDraft] = useState('')
  const [pasting, setPasting] = useState(false)
  const [filter, setFilter] = useState<typeof filters[number]>('all')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<string>()
  const [message, setMessage] = useState('')
  const [csv, setCsv] = useState<string[][]>()
  const [mapping, setMapping] = useState(() => suggestedMapping([]))
  const counts: Record<Decision, number> = { pending: 0, include: 0, exclude: 0, maybe: 0 }
  const exclusions = new Map<string, number>()
  for (const item of items) {
    counts[item.decision]++
    if (item.decision === 'exclude') {
      const reason = item.reason.trim() || 'Sem motivo informado'
      exclusions.set(reason, (exclusions.get(reason) ?? 0) + 1)
    }
  }

  const visible = items.filter(item => (filter === 'all' || item.decision === filter)
    && normalized(columns.map(([key]) => item[key]).join(' ')).includes(normalized(query.trim())))
  const index = Math.max(0, visible.findIndex(item => item.id === active))
  const selected = visible[index]

  function save(next: Article[], notice = '') {
    setItems(next)
    const saved = writeLocal(keys.screening, next)
    setMessage(saved ? notice : 'Sem espaço ou permissão para guardar os dados. Exporte um backup antes de sair.')
    if (saved) onSave()
  }

  function append(incoming: Article[]) {
    if (items.length + incoming.length > maxArticles) {
      setMessage('A triagem comporta até 5.000 artigos. Faça um backup antes de liberar espaço.')
      return false
    }
    save([...items, ...incoming], number.format(incoming.length) + ' artigo(s) adicionado(s).')
    setFilter('all')
    setQuery('')
    setActive(incoming[0]?.id)
    return true
  }

  function choose(decision: Decision) {
    if (!selected) return
    save(items.map(item => item.id === selected.id
      ? { ...item, decision, reason: decision === 'exclude' ? item.reason : '' }
      : item))
  }

  function move(offset: number) {
    const next = visible[index + offset]
    if (next) setActive(next.id)
  }

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (!selected || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.repeat
        || (event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable]')) return
      switch (event.key.toLowerCase()) {
        case 'i': choose('include'); break
        case 'e': choose('exclude'); break
        case 'd': choose('maybe'); break
        case 'arrowleft': case 'arrowup': move(-1); break
        case 'arrowright': case 'arrowdown': move(1); break
        default: return
      }
      event.preventDefault()
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })

  async function importFile(file: File, format: 'csv' | 'json') {
    setMessage('')
    if (format === 'csv') setCsv(undefined)
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('O limite por arquivo é 10 MB.')
      const text = await file.text()
      if (format === 'csv') {
        const parsed = parseCsv(text)
        setMapping(suggestedMapping(parsed[0]))
        setCsv(parsed)
      } else {
        const data = JSON.parse(text) as { version?: number; articles?: unknown } | null
        const incoming = data?.version === 1 ? readArticles(data.articles) : null
        if (!incoming) throw new Error('Backup inválido. Selecione um JSON de backup do Priori.')
        if (items.length && !window.confirm('Substituir a triagem atual pelos artigos do backup?')) return
        save(incoming, 'Backup restaurado.')
        setFilter('all')
        setQuery('')
        setActive(undefined)
        setCsv(undefined)
      }
    } catch (error) {
      setMessage(error instanceof SyntaxError ? 'Não foi possível ler o JSON.' : error instanceof Error ? error.message : 'Falha ao importar o arquivo.')
    }
  }

  function importMapped() {
    if (!csv || mapping.title < 0) return
    const incoming = csv.slice(1).flatMap(row => {
      const title = row[mapping.title]?.trim()
      if (!title) return []
      const item = article(title)
      for (const [key] of columns) item[key] = (row[mapping[key]] ?? '').trim()
      return [item]
    })
    if (!incoming.length) {
      setMessage('A coluna selecionada não contém títulos.')
      return
    }
    if (append(incoming)) {
      if (csv.length - 1 > incoming.length) setMessage(number.format(incoming.length) + ' artigo(s) importado(s). Linhas sem título foram ignoradas.')
      setCsv(undefined)
    }
  }

  return <section aria-labelledby="tool-title" className="stack">
    <div className="section-head">
      <div><h2 id="tool-title">Triagem de artigos</h2><p>Classifique estudos e acompanhe as contagens da etapa de triagem para o PRISMA.</p></div>
      <button className="button" onClick={() => append(exampleArticles())}><FlaskConical /> Carregar exemplo</button>
    </div>
    <div className="metrics">
      {([['Identificados', items.length], ['Triados', items.length - counts.pending], ['Incluídos', counts.include],
        ['Excluídos', counts.exclude], ['Dúvidas', counts.maybe]] as const).map(([label, count]) =>
        <div className="metric" key={label}><span>{label}</span><strong className="mono">{number.format(count)}</strong></div>)}
    </div>
    {exclusions.size > 0 && <div className="panel compact"><h3>Exclusões por motivo</h3><ul className="cluster reason-counts">
      {[...exclusions].map(([reason, count]) => <li key={reason}>{reason} <strong className="mono">{number.format(count)}</strong></li>)}
    </ul></div>}
    <div className="panel stack compact">
      <div className="cluster screening-actions">
        <div className="cluster"><label className="button file-button"><FileUp /> Importar CSV<input type="file" accept=".csv,text/csv" onChange={event => {
          const file = event.target.files?.[0]
          if (file) void importFile(file, 'csv')
          event.target.value = ''
        }} /></label>
        <button className="button" aria-expanded={pasting} aria-controls="screening-paste" onClick={() => setPasting(!pasting)}><Plus /> Colar lista manual</button></div>
        <div className="cluster"><label className="button file-button"><FileUp /> Restaurar JSON<input type="file" accept=".json,application/json" onChange={event => {
          const file = event.target.files?.[0]
          if (file) void importFile(file, 'json')
          event.target.value = ''
        }} /></label>
        <button className="button" disabled={!items.length} onClick={() => download(exportCsv(items), 'priori-triagem.csv', 'text/csv;charset=utf-8')}><ArrowDownToLine /> Exportar CSV</button>
        <button className="button" disabled={!items.length} onClick={() => download(JSON.stringify({ version: 1, articles: items }, null, 2), 'priori-triagem-backup.json', 'application/json')}><ArrowDownToLine /> Backup JSON</button>
        <button className="button" disabled={!items.length} onClick={() => {
          if (window.confirm('Limpar todos os artigos e decisões de triagem deste navegador?')) save([], 'Triagem limpa.')
        }}><Trash2 /> Limpar dados</button></div>
      </div>
      {csv && <div className="stack">
        <h3>Mapear colunas do CSV</h3>
        <div className="field-grid">
          {columns.map(([key, label]) => <label key={key}>{label}{key === 'title' ? ' *' : ''}
            <select value={mapping[key]} onChange={event => setMapping({ ...mapping, [key]: Number(event.target.value) })}>
              <option value={-1}>{key === 'title' ? 'Selecione a coluna' : 'Ignorar coluna'}</option>
              {csv[0].map((header, i) => <option value={i} key={i}>{header.trim() || 'Coluna ' + (i + 1)}</option>)}
            </select>
          </label>)}
        </div>
        <div className="cluster"><button className="button primary" disabled={mapping.title < 0} onClick={importMapped}>Adicionar artigos</button><button className="button" onClick={() => setCsv(undefined)}>Cancelar</button></div>
      </div>}
      <div id="screening-paste" hidden={!pasting}><div className="stack paste">
        <label>Um título por linha<textarea value={draft} onChange={event => setDraft(event.target.value)} rows={4} /></label>
        <button className="button" disabled={!draft.trim()} onClick={() => {
          const titles = draft.split(/\r?\n|\r/).map(line => line.trim()).filter(Boolean)
          if (append(titles.map(article))) {
            setDraft('')
            setPasting(false)
          }
        }}>Adicionar lista</button>
      </div></div>
      <p className="status-text" role="status">{message}</p>
    </div>
    <div className="panel stack">
      <div className="field-grid">
        <label>Buscar artigos<input type="search" value={query} placeholder="Título, resumo, DOI..." onChange={event => setQuery(event.target.value)} /></label>
        <label>Filtrar por status<select value={filter} onChange={event => setFilter(event.target.value as typeof filter)}>
          {filters.map(value => <option key={value} value={value}>{value === 'all' ? 'Todos os status' : labels[value]}</option>)}
        </select></label>
      </div>
      {selected ? <article className="screen-record">
        <div className="record-nav">
          <span className="mono muted">{number.format(index + 1)} de {number.format(visible.length)}</span>
          <div className="cluster"><button className="icon-button" disabled={index === 0} onClick={() => move(-1)} aria-label="Artigo anterior"><ChevronLeft /></button>
          <button className="icon-button" disabled={index + 1 >= visible.length} onClick={() => move(1)} aria-label="Próximo artigo"><ChevronRight /></button></div>
        </div>
        <div className="cluster">
          <span className={'pill decision-' + selected.decision}>{labels[selected.decision]}</span>
          {selected.example && <span className="pill">Exemplo fictício</span>}
        </div>
        <h3>{selected.title}</h3>
        {[selected.author, selected.year, selected.doi].some(Boolean) && <p className="muted mono">{[selected.author, selected.year, selected.doi].filter(Boolean).join(' · ')}</p>}
        <p className="abstract">{selected.abstract || 'Sem resumo.'}</p>
        <div className="cluster">
          {([['include', 'Incluir'], ['exclude', 'Excluir'], ['maybe', 'Dúvida']] as const).map(([key, label]) =>
            <button className={'button decision-' + key} key={key} aria-pressed={selected.decision === key} onClick={() => choose(key)}>{label}</button>)}
          {selected.decision !== 'pending' && <button className="button" onClick={() => choose('pending')}>Voltar para pendente</button>}
        </div>
        {selected.decision === 'exclude' && <label>Motivo da exclusão
          <input list="exclusion-reasons" placeholder="Selecione ou digite um motivo" value={selected.reason}
            onChange={event => save(items.map(item => item.id === selected.id ? { ...item, reason: event.target.value } : item))} />
          <datalist id="exclusion-reasons">{reasons.map(reason => <option value={reason} key={reason} />)}</datalist>
        </label>}
        <p className="muted shortcut">Atalhos <kbd>I</kbd> incluir <kbd>E</kbd> excluir <kbd>D</kbd> dúvida <kbd>←</kbd> <kbd>→</kbd> navegar</p>
      </article> : <p className="empty">{items.length ? 'Nenhum artigo corresponde à busca e ao filtro.' : 'Importe um CSV, cole uma lista ou carregue o exemplo para iniciar.'}</p>}
    </div>
  </section>
}
