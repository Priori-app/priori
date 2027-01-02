import type { Entry, Fields } from '../lib/storage'
import { eligible, verdict } from './Review'

export const models = {
  new: [
    'Revisão nova · Bases e registros',
    'New review · Databases and registers',
  ],
  'new-other': [
    'Revisão nova · Com outras fontes',
    'New review · With other sources',
  ],
  updated: [
    'Revisão atualizada · Bases e registros',
    'Updated review · Databases and registers',
  ],
  'updated-other': [
    'Revisão atualizada · Com outras fontes',
    'Updated review · With other sources',
  ],
} as const
export type Model = keyof typeof models
export const sourceKinds = {
  databases: 'Base bibliográfica',
  registers: 'Registro de estudos',
  websites: 'Website',
  organisations: 'Organização',
  citations: 'Busca por referências',
  other: 'Outra fonte',
} as const
export const otherKinds = [
  'websites',
  'organisations',
  'citations',
  'other',
] as const
export const sourceKind = (r: Entry) =>
  Object.hasOwn(sourceKinds, r.data.sourceKind)
    ? r.data.sourceKind
    : 'databases'
export const isOther = (r: Entry) =>
  otherKinds.some((kind) => kind === sourceKind(r))
export const readCount = (s?: string): number | null => {
  if (!s?.trim()) return null
  const value = Number(s)
  return Number.isSafeInteger(value) && value >= 0 ? value : null
}
export const showCount = (v: number | null | undefined) =>
  v != null && Number.isSafeInteger(v) && v >= 0 ? String(v) : '?'

export function sumCounts(...counts: (number | null)[]) {
  if (counts.some((n) => n === null)) return null
  const sum = counts.reduce<number>((total, n) => total + (n ?? 0), 0)
  return Number.isSafeInteger(sum) ? sum : null
}
export function reviewTotals(
  previous: number | null,
  recent: number | null,
  overlap: number | null,
) {
  if (previous === 0 || recent === 0) return sumCounts(previous, recent)
  if (
    previous === null ||
    recent === null ||
    overlap === null ||
    overlap > Math.min(previous, recent)
  )
    return null
  return sumCounts(previous - overlap, recent)
}

export function removalRows(rows: Entry[]) {
  const automated = rows.filter(
    (r) =>
      !r.data.duplicate &&
      r.data.preScreenRemoval === 'automation' &&
      r.data.preScreenReason?.trim(),
  )
  const other = rows.filter(
    (r) =>
      !r.data.duplicate &&
      r.data.preScreenRemoval === 'other' &&
      r.data.preScreenReason?.trim(),
  )
  const removed = new Set([...automated, ...other].map((r) => r.id))
  return {
    automated: automated.length,
    other: other.length,
    kept: rows.filter((r) => !removed.has(r.id)),
    removed,
  }
}

export function includedUnion(rows: Entry[], dual: boolean) {
  const included = rows.filter((r) => eligible(r, dual))
  return {
    studies: new Set(included.map((r) => r.study)).size,
    reports: new Set(included.map((r) => r.report)).size,
  }
}

export function titlePending(rows: Entry[], dual: boolean) {
  return rows.filter(
    (r) =>
      !r.data.duplicate &&
      !['Incluir', 'Excluir', 'Encaminhar dúvida'].includes(
        verdict(r.data, 'titulo', dual),
      ),
  ).length
}

export function reasonsFromText(text: string) {
  const reasons = new Map<string, number>()
  const missing: string[] = []
  for (const line of text.split('\n').filter((line) => line.trim())) {
    const separator = line.lastIndexOf('|')
    const label = line.slice(0, separator).trim(),
      count = readCount(line.slice(separator + 1))
    if (separator < 1 || !label || count === null || reasons.has(label)) {
      missing.push(line)
      continue
    }
    reasons.set(label, count)
  }
  return { entries: [...reasons], missing }
}
export type Point = { x: number; y: number }
export function layoutPoints(raw: string | undefined): Record<string, Point> {
  try {
    const input: unknown = JSON.parse(raw || '{}')
    if (!input || typeof input !== 'object' || Array.isArray(input)) return {}
    return Object.fromEntries(
      Object.entries(input).filter(
        ([id, p]) =>
          /^[a-z0-9-]+$/.test(id) &&
          p &&
          Number.isFinite(p.x) &&
          Number.isFinite(p.y) &&
          Math.abs(p.x) <= 5000 &&
          Math.abs(p.y) <= 5000,
      ),
    )
  } catch {
    return {}
  }
}
export function otherManual(data: Fields) {
  return [
    'Sites',
    'Organizações',
    'Busca por citações',
    'Outras',
    'Não recuperados',
    'Avaliados',
    'Excluídos',
    'Incluídos',
    'Estudos',
  ].map((key) => readCount(data['prismaOther:' + key]))
}
