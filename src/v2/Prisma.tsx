import { useRef } from 'react'
import { snapshot, type Entry, type Fields } from '../lib/storage'
import { downloadBlob } from '../lib/browser'
import { eligible, verdict } from './Review'
import { Form, json, type Props } from './Desk'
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
  const otherEnabled = p.data.prismaOther === 'sim'
  const otherKeys = [
    'Sites',
    'Organizações',
    'Busca por citações',
    'Não recuperados',
    'Avaliados',
    'Excluídos',
  ]
  const other = otherKeys.map((n) =>
    p.data['prismaOther:' + n]?.trim()
      ? Number(p.data['prismaOther:' + n])
      : NaN,
  )
  const validCount = (n: number) =>
    Number.isSafeInteger(n) && n >= 0 ? n : '?'
  if (otherEnabled) {
    other.forEach((n, i) => {
      if (validCount(n) === '?')
        issues.push(
          'Outras fontes · ' +
            otherKeys[i] +
            ': informe um inteiro não negativo.',
        )
    })
    if (
      other.every((n) => validCount(n) !== '?') &&
      other[0] + other[1] + other[2] !== other[3] + other[4]
    )
      issues.push(
        'Outras fontes: identificados devem corresponder à soma de avaliados e não recuperados.',
      )
    if (other[5] > other[4])
      issues.push('Outras fontes: excluídos excedem os avaliados.')
  }
  const english = p.data.prismaLang === 'en'
  const labels = english
    ? [
        'Records identified',
        'Duplicates removed',
        'Records screened',
        'Records excluded',
        'Reports sought',
        'Reports not retrieved',
        'Reports assessed',
        'Reports excluded',
        'Included reports',
        'Included studies',
      ]
    : names
  const diagramLabels = names.map(
    (n, i) => p.data['Rótulo · ' + n]?.trim() || labels[i],
  )
  const title =
    p.data.prismaTitle?.trim() ||
    (english ? 'PRISMA 2020 · New review' : 'PRISMA 2020 · Revisão nova')
  const size = Math.max(680, Math.min(1100, Number(p.data.prismaWidth) || 720))
  const gap = Math.max(16, Math.min(64, Number(p.data.prismaGap) || 24))
  const width = size + (otherEnabled ? 292 : 0)
  const boxHeight = 49
  const box = (size - 80) / 2
  const origins = new Map<string, number>()
  for (const row of rows) {
    const origin = row.data.source || 'Origem não informada'
    origins.set(origin, (origins.get(origin) || 0) + 1)
  }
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
  const legend = [
    ...(manual
      ? (p.data.prismaManualReasons || '').split('\n').filter(Boolean)
      : [...reasons].map(([n, count]) => n + ' · ' + count)),
    ...(otherEnabled
      ? (p.data.prismaOtherReasons || '').split('\n').filter(Boolean)
      : []),
  ]
    .flatMap((line) => line.match(/.{1,85}(?:\s|$)|.{1,85}/g) || [])
    .slice(0, 24)
  const height =
    6 * (boxHeight + gap) + 55 + (legend.length ? 28 + legend.length * 20 : 0)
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
      <details className="panel">
        <summary>Aparência e fontes complementares</summary>
        <div className="field-grid">
          <label>
            Título do diagrama
            <input
              maxLength={90}
              value={p.data.prismaTitle || ''}
              onChange={(e) => patch({ prismaTitle: e.target.value })}
            />
          </label>
          <label>
            Idioma
            <select
              value={p.data.prismaLang || 'pt'}
              onChange={(e) => patch({ prismaLang: e.target.value })}
            >
              <option value="pt">Português</option>
              <option value="en">English</option>
            </select>
          </label>
          <label>
            Largura
            <input
              type="number"
              min={680}
              max={1100}
              value={p.data.prismaWidth || ''}
              placeholder="720"
              onChange={(e) => patch({ prismaWidth: e.target.value })}
            />
          </label>
          <label>
            Espaçamento vertical
            <input
              type="number"
              min={16}
              max={64}
              value={p.data.prismaGap || ''}
              placeholder="24"
              onChange={(e) => patch({ prismaGap: e.target.value })}
            />
          </label>
        </div>
        <details>
          <summary>Rótulos personalizados</summary>
          <Form
            names={names.map((n) => 'Rótulo · ' + n)}
            data={p.data}
            change={patch}
          />
        </details>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={otherEnabled}
            onChange={(e) =>
              patch({ prismaOther: e.target.checked ? 'sim' : '' })
            }
          />
          Exibir outras fontes documentadas manualmente
        </label>
        {otherEnabled && (
          <>
            <p className="note">
              Registre somente fontes complementares que ainda não constam da
              biblioteca. Esta coluna fica separada dos totais automáticos do
              projeto.
            </p>
            <div className="field-grid">
              {otherKeys.map((n) => (
                <label key={n}>
                  {n}
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={p.data['prismaOther:' + n] || ''}
                    onChange={(e) =>
                      patch({ ['prismaOther:' + n]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <label>
              Motivos de exclusão de outras fontes
              <textarea
                value={p.data.prismaOtherReasons || ''}
                onChange={(e) => patch({ prismaOtherReasons: e.target.value })}
              />
            </label>
          </>
        )}
        <button
          className="button"
          onClick={() => {
            if (
              confirm(
                'Restaurar título, rótulos e aparência padrão? As contagens serão mantidas.',
              )
            )
              patch({
                prismaTitle: '',
                prismaLang: '',
                prismaWidth: '',
                prismaGap: '',
                ...Object.fromEntries(names.map((n) => ['Rótulo · ' + n, ''])),
              })
          }}
        >
          Restaurar aparência
        </button>
      </details>
      <details>
        <summary>Registros identificados por origem</summary>
        {[...origins].map(([origin, n]) => (
          <p key={origin}>
            {origin} · {n}
          </p>
        ))}
      </details>
      {manual && (
        <label>
          Motivos informados manualmente
          <textarea
            value={p.data.prismaManualReasons || ''}
            onChange={(e) => patch({ prismaManualReasons: e.target.value })}
          />
        </label>
      )}
      <div
        className="overflow-region prisma-print"
        aria-label="Prévia para exportação"
      >
        <svg
          ref={ref}
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={title}
          width={width}
          height={height}
          style={{ minWidth: width }}
          fill="#18181B"
          fontFamily="Arial"
          fontSize="14"
        >
          <rect width={width} height={height} fill="white" />
          <text x="24" y="30" fontWeight="bold">
            {title.slice(0, 90)}
          </text>
          {[0, 2, 4, 6, 9, 8].map((n, i) => {
            const side = [1, 3, 5, 7][i]
            const y = 55 + i * (49 + gap)
            return (
              <g key={n} transform={'translate(24 ' + y + ')'}>
                <rect width={box} height="49" fill="#edf2f7" stroke="#1e3a5f" />
                <text x="10" y="30">
                  {diagramLabels[n].slice(0, 35)} · {validCount(values[n])}
                </text>
                {i < 5 && (
                  <path d={'M' + box / 2 + ' 49v' + gap} stroke="#18181B" />
                )}
                {side !== undefined && (
                  <>
                    <path d={'M' + box + ' 24h32'} stroke="#18181B" />
                    <rect
                      x={box + 32}
                      width={box}
                      height="49"
                      fill="white"
                      stroke="#1e3a5f"
                    />
                    <text x={box + 42} y="30">
                      {diagramLabels[side].slice(0, 34)} ·{' '}
                      {validCount(values[side])}
                    </text>
                  </>
                )}
              </g>
            )
          })}
          {otherEnabled && (
            <g transform={'translate(' + size + ' 55)'}>
              <rect width={268} height={210} fill="#edf2f7" stroke="#1e3a5f" />
              <text x="12" y="25">
                {english ? 'Other sources · manual' : 'Outras fontes · manual'}
              </text>
              {otherKeys.map((name, i) => (
                <text key={name} x="12" y={54 + i * 23}>
                  {english
                    ? [
                        'Websites',
                        'Organisations',
                        'Citation searching',
                        'Not retrieved',
                        'Assessed',
                        'Excluded',
                      ][i]
                    : name}{' '}
                  · {validCount(other[i])}
                </text>
              ))}
            </g>
          )}
          {legend.length > 0 && (
            <g transform={'translate(24 ' + (6 * (boxHeight + gap) + 48) + ')'}>
              <text fontWeight="bold">
                {english ? 'Reasons for exclusion' : 'Motivos de exclusão'}
              </text>
              {legend.map((line, i) => (
                <text key={i} y={22 + i * 20}>
                  {line}
                </text>
              ))}
            </g>
          )}
          <text x="24" y={height - 14} fontSize="11">
            Adaptado de Page et al., PRISMA 2020 · CC BY 4.0
          </text>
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
                origins: Object.fromEntries(origins),
                layout: {
                  title,
                  language: english ? 'en' : 'pt',
                  size,
                  gap,
                  labels: diagramLabels,
                },
                otherSources: otherEnabled
                  ? {
                      counts: Object.fromEntries(
                        otherKeys.map((n, i) => [n, other[i]]),
                      ),
                      reasons: p.data.prismaOtherReasons || '',
                    }
                  : null,
                manualReasons: manual
                  ? p.data.prismaManualReasons || ''
                  : undefined,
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
