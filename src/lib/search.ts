export type Mode = 'PICO' | 'PECO' | 'Livre'
export type Database = 'PubMed' | 'Scopus' | 'Embase' | 'BVS/LILACS'
type Term = { text: string; descriptor: boolean }
export type Block = { label: string; terms: Term[]; included?: boolean }
export type Draft = { mode: Mode; database: Database; blocks: Block[] }
export const databases: Database[] = ['PubMed', 'Scopus', 'Embase', 'BVS/LILACS']
export const modes: Mode[] = ['PICO', 'PECO', 'Livre']
export const emptyTerm = (): Term => ({ text: '', descriptor: false })

export function makeDraft(mode: Mode, database: Database = 'PubMed'): Draft {
  const labels = mode === 'Livre' ? ['Conceito 1', 'Conceito 2']
    : ['População', mode === 'PICO' ? 'Intervenção' : 'Exposição', 'Comparação', 'Desfecho']
  return { mode, database, blocks: labels.map(label => ({ label, terms: [emptyTerm()] })) }
}

export function readDraft(value: unknown): Draft | null {
  if (!value || typeof value !== 'object') return null
  const draft = value as Draft
  if (!modes.includes(draft.mode) || !databases.includes(draft.database) || !Array.isArray(draft.blocks)
    || !draft.blocks.every(block => block && typeof block.label === 'string' && Array.isArray(block.terms)
      && (block.included === undefined || typeof block.included === 'boolean')
      && block.terms.every(term => term && typeof term.text === 'string' && typeof term.descriptor === 'boolean'))) return null
  return draft
}

export function searchString(draft: Draft): string {
  return draft.blocks.filter(block => block.included !== false).map(block => {
    const terms = block.terms.flatMap(term => {
      const clean = term.text.replace(/["'‘’“”]/g, ' ').replace(/\s+/g, ' ').trim()
      if (!clean) return []
      const phrase = '"' + clean + '"'
      switch (draft.database) {
        case 'PubMed': return [phrase + (term.descriptor ? '[Mesh]' : '[Title/Abstract]')]
        case 'Scopus': return ['TITLE-ABS-KEY(' + phrase + ')']
        case 'Embase': return ["'" + clean + "'" + (term.descriptor ? '/exp' : ':ti,ab,kw')]
        case 'BVS/LILACS': return [(term.descriptor ? 'mh:' : 'tw:') + phrase]
      }
    })
    const unique = [...new Set(terms)]
    return unique.length ? '(' + unique.join(' OR ') + ')' : ''
  }).filter(Boolean).join(' AND ')
}

export function searchExample(database: Database): Draft {
  const sample = makeDraft('PICO', database)
  const concepts = [
    [{ text: 'Diabetes Mellitus, Type 2', descriptor: true }, { text: 'type 2 diabetes', descriptor: false }],
    [{ text: 'SGLT2 inhibitors', descriptor: false }, { text: 'empagliflozin', descriptor: false }],
    [{ text: 'placebo', descriptor: false }],
    [{ text: 'heart failure hospitalization', descriptor: false }, { text: 'cardiovascular mortality', descriptor: false }],
  ]
  return { ...sample, blocks: sample.blocks.map((block, i) => ({ ...block, terms: concepts[i] })) }
}
