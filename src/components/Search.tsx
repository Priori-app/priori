import { useState } from 'react'
import { Clipboard, Download, ExternalLink, FlaskConical, Plus, Save, X } from 'lucide-react'
import { download, keys, writeLocal } from '../lib/browser'
import { databases, emptyTerm, makeDraft, modes, searchExample, searchString, type Block, type Draft } from '../lib/search'
import { useAccessControl } from './AuthGate'
import { ToolHelp } from './ToolHelp'

export function Search({ draft, onChange, unsaved, onSave }: {
  draft: Draft
  onChange: (next: Draft) => void
  unsaved: boolean
  onSave: () => void
}) {
  const { canUse, requireAccess } = useAccessControl()
  const [feedback, setFeedback] = useState('')
  const query = searchString(draft)
  const pubmed = searchString({ ...draft, database: 'PubMed' })

  function update(next: Draft) {
    if (!requireAccess()) return
    onChange(next)
    setFeedback('')
  }

  function changeBlock(index: number, next: Block) {
    update({ ...draft, blocks: draft.blocks.map((block, i) => i === index ? next : block) })
  }

  async function copy() {
    if (!requireAccess()) return
    try {
      await navigator.clipboard.writeText(query)
      setFeedback('String copiada.')
    } catch {
      setFeedback('Não foi possível copiar. Selecione a string ou exporte o arquivo TXT.')
    }
  }

  const example = <button className="button" onClick={() => update(searchExample(draft.database))}><FlaskConical /> Carregar exemplo</button>
  return <section aria-labelledby="tool-title">
    <div className="section-head">
      <div><h2 id="tool-title">Construtor de busca</h2><p>Organize os conceitos da pergunta e gere uma string por base de dados.</p></div>
      {query && example}
    </div>
    <div className="search-layout">
      <div className="panel stack">
        <div className="field-grid">
          <label>Estrutura da pergunta<select value={draft.mode} onChange={event => {
            const next = makeDraft(event.target.value as Draft['mode'], draft.database)
            update({ ...next, blocks: next.blocks.map<Block>((block, i) => ({ ...block, included: draft.blocks[i]?.included, terms: draft.blocks[i]?.terms ?? block.terms }))
              .concat(next.mode === 'Livre' ? draft.blocks.slice(next.blocks.length) : []) })
          }}>{modes.map(mode => <option key={mode} value={mode}>{mode === 'Livre' ? 'Blocos livres' : mode}</option>)}</select></label>
          <label>Base de dados<select value={draft.database} onChange={event => update({ ...draft, database: event.target.value as Draft['database'] })}>
            {databases.map(database => <option key={database}>{database}</option>)}
          </select></label>
        </div>
        {draft.blocks.map((block, i) => <fieldset className="concept" key={i}>
          <legend>{draft.mode === 'Livre' ? 'Bloco ' + (i + 1) : block.label}</legend>
          <label className="checkbox concept-toggle">
            <input type="checkbox" checked={block.included !== false} onChange={event =>
              changeBlock(i, { ...block, included: event.target.checked ? undefined : false })} />
            Incluir {block.label || 'bloco'} na busca
          </label>
          {draft.mode === 'Livre' && <div className="cluster">
            <input aria-label={'Nome do bloco ' + (i + 1)} value={block.label} readOnly={!canUse}
              onChange={event => changeBlock(i, { ...block, label: event.target.value })} />
            <button className="icon-button" aria-label={'Remover bloco ' + (i + 1)} onClick={() =>
              update({ ...draft, blocks: draft.blocks.filter((_, index) => index !== i) })}><X /></button>
          </div>}
          {[false, true].map(descriptor => {
            const group = block.terms.map((term, t) => ({ term, t })).filter(({ term }) => term.descriptor === descriptor)
            const label = descriptor ? 'Descritores controlados' : 'Sinônimos (texto livre)'
            return <div className="terms-group" key={label}>
              <h4>{label}</h4>
              {group.map(({ term, t }, ordinal) => <div className="term" key={t}>
                <input aria-label={block.label + ' · ' + (descriptor ? 'descritor ' : 'sinônimo ') + (ordinal + 1)}
                  placeholder={descriptor ? 'Digite o descritor oficial' : 'Digite um termo'} value={term.text} readOnly={!canUse}
                  onChange={event => changeBlock(i, { ...block, terms: block.terms.map((item, j) => j === t ? { ...item, text: event.target.value } : item) })} />
                <button className="icon-button" aria-label={'Remover ' + (descriptor ? 'descritor ' : 'sinônimo ') + (ordinal + 1) + ' de ' + block.label}
                  onClick={() => changeBlock(i, { ...block, terms: block.terms.filter((_, j) => j !== t) })}><X /></button>
              </div>)}
              <button className="button small" onClick={() =>
                changeBlock(i, { ...block, terms: [...block.terms, { ...emptyTerm(), descriptor }] })}><Plus /> {descriptor ? 'Descritor' : 'Sinônimo'}</button>
            </div>
          })}
        </fieldset>)}
        {draft.mode === 'Livre' && <button className="button" onClick={() => update({ ...draft, blocks: [...draft.blocks, { label: 'Conceito ' + (draft.blocks.length + 1), terms: [emptyTerm()] }] })}><Plus /> Adicionar bloco</button>}
      </div>
      <aside className="panel stack search-preview">
        <div><div className="preview-heading"><h3>Prévia da string</h3>{unsaved && <span className="pill">Rascunho não salvo</span>}</div>
          <p className="muted">{draft.database} · OR dentro do bloco, AND entre blocos</p></div>
        {query ? <pre className="query" aria-label="String de busca">{query}</pre> :
          <div className="empty stack"><p>Preencha um bloco incluído para gerar a string.</p>{example}</div>}
        <div className="cluster">
          <button className="button primary" disabled={!query} onClick={() => void copy()}><Clipboard /> Copiar string</button>
          <button className="button" disabled={!query} onClick={() => {
            if (requireAccess()) download(query, 'priori-busca.txt', 'text/plain;charset=utf-8')
          }}><Download /> Exportar .txt</button>
          <button className="button" onClick={() => {
            if (!requireAccess()) return
            const saved = writeLocal(keys.search, draft)
            setFeedback(saved ? 'Rascunho salvo neste navegador.' : 'O navegador não permitiu salvar o rascunho.')
            if (saved) onSave()
          }}><Save /> Salvar rascunho</button>
          {canUse && pubmed ? <a className="button" data-requires-access href={'https://pubmed.ncbi.nlm.nih.gov/?term=' + encodeURIComponent(pubmed)}
            target="_blank" rel="noopener noreferrer" onClick={event => { if (!requireAccess()) event.preventDefault() }}>
            <ExternalLink /> Testar no PubMed
          </a> : <button className="button" disabled={!pubmed} onClick={requireAccess}><ExternalLink /> Testar no PubMed</button>}
        </div>
        <p role="status" className="status-text">{feedback}</p>
        <div className="help-group">
          <ToolHelp label="MeSH">Vocabulário controlado usado para indexar artigos no MEDLINE e pesquisar no PubMed.</ToolHelp>
          <ToolHelp label="DeCS">Descritores em Ciências da Saúde, usados pela BVS e pela LILACS em vários idiomas.</ToolHelp>
          <ToolHelp label="Emtree">Vocabulário controlado do Embase. Um descritor expandido inclui termos mais específicos.</ToolHelp>
          <ToolHelp label="Operadores booleanos">OR recupera registros que contenham qualquer sinônimo do bloco. AND exige pelo menos um termo de cada bloco incluído.</ToolHelp>
        </div>
        <p className="note">Confira os descritores nas bases oficiais e teste a estratégia antes de usá-la.</p>
      </aside>
    </div>
  </section>
}
