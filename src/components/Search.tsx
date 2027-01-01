import { useState } from 'react'
import { Clipboard, Download, FlaskConical, Plus, Save, X } from 'lucide-react'
import { download, keys, writeLocal } from '../lib/browser'
import { databases, emptyTerm, makeDraft, modes, searchExample, searchString, type Block, type Draft } from '../lib/search'

const fields = {
  PubMed: ['Título/resumo', 'MeSH'],
  Scopus: ['Título/resumo/PC', 'Título/resumo/PC'],
  Embase: ['Título/resumo/PC', 'Emtree expandido'],
  'BVS/LILACS': ['Palavras do texto', 'DeCS/MeSH'],
}

export function Search({ draft, onChange, unsaved, onSave }: {
  draft: Draft
  onChange: (next: Draft) => void
  unsaved: boolean
  onSave: () => void
}) {
  const [feedback, setFeedback] = useState('')
  const query = searchString(draft)

  function update(next: Draft) {
    onChange(next)
    setFeedback('')
  }

  function changeBlock(index: number, next: Block) {
    update({ ...draft, blocks: draft.blocks.map((block, i) => i === index ? next : block) })
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(query)
      setFeedback('String copiada.')
    } catch {
      setFeedback('Não foi possível copiar. Selecione a string ou exporte o arquivo TXT.')
    }
  }

  return <section aria-labelledby="tool-title">
    <div className="section-head">
      <div><h2 id="tool-title">Construtor de busca</h2><p>Organize os conceitos da pergunta e gere uma string por base de dados.</p></div>
      <button className="button" onClick={() => update(searchExample(draft.database))}><FlaskConical /> Carregar exemplo</button>
    </div>
    <div className="search-layout">
      <div className="panel stack">
        <div className="field-grid">
          <label>Estrutura da pergunta<select value={draft.mode} onChange={event => {
            const next = makeDraft(event.target.value as Draft['mode'], draft.database)
            update({ ...next, blocks: next.blocks.map((block, i) => ({ ...block, terms: draft.blocks[i]?.terms ?? block.terms }))
              .concat(next.mode === 'Livre' ? draft.blocks.slice(next.blocks.length) : []) })
          }}>{modes.map(mode => <option key={mode} value={mode}>{mode === 'Livre' ? 'Blocos livres' : mode}</option>)}</select></label>
          <label>Base de dados<select value={draft.database} onChange={event => update({ ...draft, database: event.target.value as Draft['database'] })}>
            {databases.map(database => <option key={database}>{database}</option>)}
          </select></label>
        </div>
        {draft.blocks.map((block, i) => <fieldset className="concept" key={i}>
          <legend>{draft.mode === 'Livre' ? 'Bloco ' + (i + 1) : block.label}</legend>
          {draft.mode === 'Livre' && <div className="cluster">
            <input aria-label={'Nome do bloco ' + (i + 1)} value={block.label} onChange={event => changeBlock(i, { ...block, label: event.target.value })} />
            <button className="icon-button" aria-label={'Remover bloco ' + (i + 1)} onClick={() => update({ ...draft, blocks: draft.blocks.filter((_, index) => index !== i) })}><X /></button>
          </div>}
          {block.terms.map((term, t) => <div className="term" key={t}>
            <input aria-label={block.label + ' · termo ' + (t + 1)} placeholder={t ? 'Outro sinônimo' : 'Digite um termo'} value={term.text}
              onChange={event => changeBlock(i, { ...block, terms: block.terms.map((item, j) => j === t ? { ...item, text: event.target.value } : item) })} />
            {draft.database !== 'Scopus' && <select aria-label={block.label + ' · campo ' + (t + 1)} value={term.descriptor ? 'descriptor' : 'text'}
              onChange={event => changeBlock(i, { ...block, terms: block.terms.map((item, j) => j === t ? { ...item, descriptor: event.target.value === 'descriptor' } : item) })}>
              <option value="text">{fields[draft.database][0]}</option><option value="descriptor">{fields[draft.database][1]}</option>
            </select>}
            <button className="icon-button" aria-label={'Remover termo ' + (t + 1) + ' de ' + block.label} onClick={() => changeBlock(i, { ...block, terms: block.terms.filter((_, j) => j !== t) })}><X /></button>
          </div>)}
          <button className="button small" onClick={() => changeBlock(i, { ...block, terms: [...block.terms, emptyTerm()] })}><Plus /> Sinônimo</button>
        </fieldset>)}
        {draft.mode === 'Livre' && <button className="button" onClick={() => update({ ...draft, blocks: [...draft.blocks, { label: 'Conceito ' + (draft.blocks.length + 1), terms: [emptyTerm()] }] })}><Plus /> Adicionar bloco</button>}
      </div>
      <aside className="panel stack search-preview">
        <div><div className="preview-heading"><h3>Prévia da string</h3>{unsaved && <span className="pill">Rascunho não salvo</span>}</div><p className="muted">{draft.database} · OR dentro do bloco, AND entre blocos</p></div>
        <pre className="query" aria-label="String de busca">{query || 'A string aparecerá aqui conforme você adicionar termos.'}</pre>
        <div className="cluster">
          <button className="button primary" disabled={!query} onClick={() => void copy()}><Clipboard /> Copiar string</button>
          <button className="button" disabled={!query} onClick={() => download(query, 'priori-busca.txt', 'text/plain;charset=utf-8')}><Download /> Exportar .txt</button>
          <button className="button" onClick={() => {
            const saved = writeLocal(keys.search, draft)
            setFeedback(saved ? 'Rascunho salvo neste navegador.' : 'O navegador não permitiu salvar o rascunho.')
            if (saved) onSave()
          }}><Save /> Salvar rascunho</button>
        </div>
        <p role="status" className="status-text">{feedback}</p>
        <p className="note">A sintaxe é um ponto de partida. Confira os descritores <a href="https://www.ncbi.nlm.nih.gov/mesh/" target="_blank" rel="noreferrer">MeSH</a>, <a href="https://www.embase.com/" target="_blank" rel="noreferrer">Emtree</a> e <a href="https://decs.bvsalud.org/" target="_blank" rel="noreferrer">DeCS</a> nas bases oficiais e teste a estratégia antes de usá-la.</p>
      </aside>
    </div>
  </section>
}
