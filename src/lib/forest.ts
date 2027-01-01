import type { Model } from './stats'

export type Measure = 'OR' | 'RR' | 'HR' | 'DM'
export const measures: Measure[] = ['OR', 'RR', 'HR', 'DM']
export const maxStudies = 100
export const studyFields = [
  'name', 'value', 'lower', 'upper', 'eventsA', 'totalA', 'eventsB', 'totalB',
] as const
export type StudyField = typeof studyFields[number]
export type Study = Record<StudyField, string>
export type ForestDraft = {
  mode: 'generic' | 'dichotomous'
  measure: Measure
  model: Model
  title: string
  subtitle: string
  left: string
  right: string
  darkExport: boolean
  example: boolean
  rows: Study[]
}

export function blankStudy(): Study {
  return { name: '', value: '', lower: '', upper: '', eventsA: '', totalA: '', eventsB: '', totalB: '' }
}

export function makeForest(): ForestDraft {
  return {
    mode: 'generic', measure: 'RR', model: 'random', title: 'Forest plot', subtitle: '',
    left: 'Favorece Intervenção', right: 'Favorece Controle', darkExport: false, example: false,
    rows: [blankStudy()],
  }
}

export function readForest(source: unknown): ForestDraft | null {
  if (!source || typeof source !== 'object') return null
  const draft = source as ForestDraft
  if (['generic', 'dichotomous'].includes(draft.mode) && measures.includes(draft.measure)
    && (draft.mode === 'generic' || ['OR', 'RR'].includes(draft.measure))
    && ['fixed', 'random'].includes(draft.model)
    && [draft.title, draft.subtitle, draft.left, draft.right].every(value => typeof value === 'string')
    && typeof draft.example === 'boolean' && typeof draft.darkExport === 'boolean'
    && Array.isArray(draft.rows) && draft.rows.length <= maxStudies
    && draft.rows.every(row => row && studyFields.every(field => typeof row[field] === 'string'))) return draft
  return null
}

export function forestExample(): ForestDraft {
  return {
    ...makeForest(), mode: 'dichotomous', title: 'Hospitalização por insuficiência cardíaca',
    subtitle: 'Inibidores de SGLT2 em diabetes tipo 2 · Exemplo fictício', example: true,
    rows: [
      { name: 'Estudo Alfa, 2020', eventsA: '18', totalA: '450', eventsB: '28', totalB: '452' },
      { name: 'Estudo Beta, 2021', eventsA: '29', totalA: '620', eventsB: '41', totalB: '618' },
      { name: 'Estudo Gama, 2023', eventsA: '8', totalA: '250', eventsB: '16', totalB: '251' },
      { name: 'Estudo Delta, 2024', eventsA: '22', totalA: '340', eventsB: '25', totalB: '338' },
    ].map(row => ({ ...blankStudy(), ...row })),
  }
}
