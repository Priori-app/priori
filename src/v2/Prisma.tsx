import { useRef } from 'react'
import { snapshot, type Entry, type Fields } from '../lib/storage'
import { downloadBlob } from '../lib/browser'
import { eligible, verdict } from './Review'
import { json, type Props } from './Desk'
import { useRows } from './Library'
const names = [
  'Identificados',
  'Duplicatas',
  'Triados',
  'Excluídos por título',
  'Encaminhados',
  'Não recuperados',
  'Avaliados',
  'Excluídos após leitura',
  'Relatórios incluídos',
  'Estudos incluídos',
]
export function counts(rows: Entry[], dual: boolean) {
  const active = rows.filter((r) => !r.data.duplicate)
  const excluded = active.filter(
    (r) => verdict(r.data, 'titulo', dual) === 'Excluir',
  )
  const sought = active.filter((r) =>
    ['Incluir', 'Encaminhar dúvida'].includes(verdict(r.data, 'titulo', dual)),
  )
  const included = active.filter((r) => eligible(r, dual))
  const evaluated = sought.filter(
    (r) =>
      r.data.recovery === 'Recuperado' &&
      ['Incluir', 'Excluir'].includes(verdict(r.data, 'texto', dual)),
  )
  return [
    rows.length,
    rows.length - active.length,
    excluded.length + sought.length,
    excluded.length,
    sought.length,
    sought.filter((r) => r.data.recovery === 'Não recuperado').length,
    evaluated.length,
    evaluated.length - included.length,
    new Set(included.map((r) => r.report)).size,
    new Set(included.map((r) => r.study)).size,
  ]
}
export function audit(values: number[]) {
  if (
    values.length !== 10 ||
    values.some((n) => !Number.isSafeInteger(n) || n < 0)
  )
    return ['Preencha os dez campos com inteiros não negativos.']
  const extra =
    values[9] > values[8]
      ? ['Estudos incluídos excedem os relatórios. Confira vínculos.']
      : []
  return extra.concat(
    [
      [0, 1, 2],
      [2, 3, 4],
      [4, 5, 6],
      [6, 7, 8],
    ].flatMap(([a, b, c]) => {
      const delta = values[a] - values[b] - values[c]
      return delta
        ? [
            names[a] +
              ' − ' +
              names[b] +
              ' − ' +
              names[c] +
              ' = ' +
              delta +
              '. Verifique pendências e origens.',
          ]
        : []
    }),
  )
}
export async function figure(svg: SVGSVGElement | null, format: string) {
  if (!svg) return
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
    type: 'image/svg+xml',
  })
  if (format === 'svg') return downloadBlob(blob, 'figura.svg')
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth * 2
    canvas.height = image.naturalHeight * 2
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((b) => {
      if (b) downloadBlob(b, 'figura.png')
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function Prisma({ p, save, patch }: Props) {
  const { rows, error } = useRows(p)
  const ref = useRef<SVGSVGElement>(null)
  const manual = p.data.manual === 'sim'
  const calculated = counts(rows, p.data.dual === 'sim')
  const values = manual
    ? names.map((k) => (p.data[k]?.trim() ? Number(p.data[k]) : NaN))
    : calculated
  const issues = audit(values)
  const reasons = new Map<string, number>()
  const dual = p.data.dual === 'sim'
  for (const r of rows) {
    if (
      r.data.duplicate ||
      r.data.recovery !== 'Recuperado' ||
      !['Incluir', 'Encaminhar dúvida'].includes(
        verdict(r.data, 'titulo', dual),
      ) ||
      verdict(r.data, 'texto', dual) !== 'Excluir'
    )
      continue
    const key = dual
      ? r.data.textoconsenso
        ? 'textoconsensowhy'
        : 'textoAwhy'
      : 'textoindividualwhy'
    const why = r.data[key] || 'Pendente'
    reasons.set(why, (reasons.get(why) || 0) + 1)
  }
  return (
    <>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={manual}
          onChange={(e) => patch({ manual: e.target.checked ? 'sim' : '' })}
        />
        Edição manual
      </label>
      <p className="note">
        {manual
          ? 'Ajustes manuais separados da triagem.'
          : 'Origem: registros importados e decisões do projeto. Confira os totais das buscas e fontes externas.'}{' '}
        {error}
      </p>
      {manual && (
        <>
          <button
            className="button"
            onClick={() => {
              if (!confirm('Guardar versão anterior e substituir contagens?'))
                return
              const prior: Fields = Object.fromEntries(
                names.map((k) => [k, p.data[k] || '']),
              )
              void save({
                ...snapshot(p, 'PRISMA', prior),
                data: {
                  ...p.data,
                  ...Object.fromEntries(
                    names.map((k, i) => [k, String(calculated[i])]),
                  ),
                },
              })
            }}
          >
            Puxar números do projeto
          </button>
          <div className="field-grid">
            {names.map((k) => (
              <label key={k}>
                {k}
                <input
                  type="number"
                  min="0"
                  value={p.data[k] || ''}
                  onChange={(e) => patch({ [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </>
      )}
      {!manual &&
        [...reasons].map(([reason, n]) => (
          <p key={reason}>
            {reason} · {n}
          </p>
        ))}
      {issues.map((issue) => (
        <p className="note" key={issue}>
          {issue}
        </p>
      ))}
      <div className="overflow-region">
        <svg
          ref={ref}
          xmlns="http://www.w3.org/2000/svg"
          width="680"
          height="510"
          style={{ minWidth: 680 }}
          fill="#18181B"
          fontFamily="Arial"
          fontSize="15"
        >
          <rect width="680" height="510" fill="white" />
          <text x="30" y="32">
            PRISMA 2020 · Revisão nova · Bases e registros · Rascunho
          </text>
          {[0, 2, 4, 6, 8, 9].map((n, i) => (
            <g key={n} transform={'translate(30 ' + (55 + i * 73) + ')'}>
              <rect width="280" height="46" fill="#edf2f7" stroke="#1e3a5f" />
              <text x="12" y="28">
                {names[n]} · {Number.isFinite(values[n]) ? values[n] : '?'}
              </text>
              {i < 5 && <path d="M140 46v27" stroke="#18181B" />}
              {i < 4 && (
                <>
                  <path d="M280 23h48" stroke="#18181B" />
                  <rect
                    x="328"
                    width="290"
                    height="46"
                    fill="white"
                    stroke="#1e3a5f"
                  />
                  <text x="340" y="28">
                    {names[n + 1]} ·{' '}
                    {Number.isFinite(values[n + 1]) ? values[n + 1] : '?'}
                  </text>
                </>
              )}
            </g>
          ))}
        </svg>
      </div>
      <div className="cluster">
        {['svg', 'png'].map((f) => (
          <button
            className="button"
            key={f}
            onClick={() => figure(ref.current, f)}
          >
            {f.toUpperCase()}
          </button>
        ))}
        <button
          className="button"
          onClick={() =>
            json(
              {
                manual,
                values,
                issues,
                names,
                reasons: manual ? {} : Object.fromEntries(reasons),
              },
              'prisma',
            )
          }
        >
          JSON
        </button>
        <button className="button" onClick={() => print()}>
          Imprimir PDF
        </button>
      </div>
      <p className="muted">
        Adaptação de Page et al., PRISMA 2020, CC BY 4.0.{' '}
        <a href="https://www.prisma-statement.org/prisma-2020-flow-diagram">
          Modelos oficiais
        </a>
      </p>
    </>
  )
}
