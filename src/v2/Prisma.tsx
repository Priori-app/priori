import {
  models,
  isOther,
  sourceKind,
  readCount,
  showCount,
  sumCounts,
  reviewTotals,
  removalRows,
  includedUnion,
  titlePending,
  reasonsFromText,
  layoutPoints,
  otherKinds,
  otherManual,
  type Model,
} from './prismaModel'
import { PrismaDiagram, wrap, type Box } from './PrismaDiagram'
import { useRef } from 'react'
import { snapshot, type Entry } from '../lib/storage'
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
  const { rows, error, loaded } = useRows(p)
  const ref = useRef<SVGSVGElement>(null)
  const dual = p.data.dual === 'sim'
  const manual = p.data.manual === 'sim'
  const english = p.data.prismaLang === 'en'
  const model = (
    Object.hasOwn(models, p.data.prismaModel)
      ? p.data.prismaModel
      : p.data.prismaOther === 'sim'
        ? 'new-other'
        : 'new'
  ) as Model
  const otherEnabled = model.endsWith('-other')
  const updated = model.startsWith('updated')
  const modelKey = 'prisma-layout:' + model
  const primary = rows.filter((r) => !isOther(r))
  const external = rows.filter(isOther)
  const removed = removalRows(primary)
  const automatic = counts(removed.kept, dual)
  automatic[0] = primary.length
  const values = manual
    ? names.map((n) => readCount(p.data[n]))
    : automatic.map((n) => (loaded ? n : null))
  const autoCounts = automatic.map((n) => (loaded ? n : null))
  const prevAutomation = manual
    ? readCount(p.data.prismaRemovalAutomation) || 0
    : removed.automated
  const prevOther = manual
    ? readCount(p.data.prismaRemovalOther) || 0
    : removed.other
  const primaryReasons = new Map<string, number>()
  for (const row of removed.kept) {
    if (
      row.data.duplicate ||
      row.data.recovery !== 'Recuperado' ||
      !['Incluir', 'Encaminhar dúvida'].includes(
        verdict(row.data, 'titulo', dual),
      ) ||
      verdict(row.data, 'texto', dual) !== 'Excluir'
    )
      continue
    const actor = dual
      ? row.data.textoconsenso
        ? 'consenso'
        : 'A'
      : 'individual'
    const reason = row.data['texto' + actor + 'why'] || ''
    primaryReasons.set(reason, (primaryReasons.get(reason) || 0) + 1)
  }
  const manualReasons = reasonsFromText(p.data.prismaManualReasons || '')
  const supplementalReasons = reasonsFromText(p.data.prismaOtherReasons || '')
  const sourceMode = external.length ? 'automatic' : 'manual'
  const otherKeys = [
    'Sites',
    'Organizações',
    'Busca por citações',
    'Outras',
    'Não recuperados',
    'Avaliados',
    'Excluídos',
    'Incluídos',
    'Estudos',
  ]
  const otherRemoved = removalRows(external)
  const otherAuto = counts(otherRemoved.kept, dual)
  const manualOther = otherManual(p.data)
  const other =
    sourceMode === 'automatic'
      ? [
          ...otherKinds.map(
            (kind) => external.filter((r) => sourceKind(r) === kind).length,
          ),
          otherAuto[5],
          otherAuto[6],
          otherAuto[7],
          otherAuto[8],
          otherAuto[9],
        ]
      : manualOther
  const primaryAudit = values.map((n) => (n === null ? NaN : n))
  primaryAudit[0] -= prevAutomation + prevOther
  const issues = loaded ? audit(primaryAudit) : []
  if (loaded) {
    const pending = titlePending(removed.kept, dual)
    if (pending)
      issues.push(
        pending +
          ' registros de bases ou registros de estudos aguardam decisão final de título.',
      )
    if (automatic[5])
      issues.push(
        automatic[5] + ' relatórios da biblioteca não foram recuperados.',
      )
    if (!otherEnabled && external.length)
      issues.push(
        'Há registros classificados como outras fontes. Selecione um modelo que os inclua.',
      )
    if (manual) {
      names.forEach((name, i) => {
        if (values[i] !== null && values[i] !== autoCounts[i])
          issues.push(
            name +
              ': manual ' +
              values[i] +
              ' · biblioteca ' +
              autoCounts[i] +
              '.',
          )
      })
      for (const key of ['prismaRemovalAutomation', 'prismaRemovalOther'])
        if (p.data[key]?.trim() && readCount(p.data[key]) === null)
          issues.push(
            'Informe inteiros não negativos nas remoções anteriores à triagem.',
          )
      if (
        (readCount(p.data.prismaRemovalAutomation) || 0) > 0 &&
        !p.data.prismaAutomationNote?.trim()
      )
        issues.push(
          'Documente a ferramenta, a execução e o critério da remoção por automação.',
        )
      if (
        manualReasons.missing.length ||
        (values[7] !== null &&
          sumCounts(...manualReasons.entries.map(([, n]) => n)) !== values[7])
      )
        issues.push(
          'Os motivos manuais, sem repetições, devem somar os relatórios excluídos após leitura.',
        )
    } else if (primaryReasons.has(''))
      issues.push('Há exclusões após leitura sem motivo registrado.')
    if (
      rows.some(
        (r) =>
          r.data.preScreenRemoval &&
          (!r.data.preScreenReason?.trim() ||
            r.data.duplicate ||
            verdict(r.data, 'titulo', dual)),
      )
    )
      issues.push(
        'Confira registros com remoção anterior à triagem e classificação ausente ou sobreposta. Duplicatas têm prioridade e são contadas uma vez.',
      )
    const repeated = removed.kept.filter((r) => !r.data.duplicate)
    if (new Set(repeated.map((r) => r.report)).size !== repeated.length)
      issues.push(
        'Há registros ativos com o mesmo identificador de relatório. Confira se alguma exclusão foi contabilizada mais de uma vez.',
      )
  }

  if (otherEnabled && loaded) {
    const identified = sumCounts(...other.slice(0, 4))
    if (other.some((n) => n === null))
      issues.push('Ainda há valores ausentes em outras fontes.')
    if (sourceMode === 'automatic') {
      if (manualOther.some((n) => n !== null))
        issues.push(
          'Os valores manuais de outras fontes estão preservados e foram substituídos no cálculo pelos registros importados.',
        )
      if (titlePending(otherRemoved.kept, dual) || otherAuto[3])
        issues.push(
          'Outras fontes têm decisões de título pendentes ou exclusões de título. Confira a passagem para recuperação.',
        )
    } else if (
      supplementalReasons.missing.length ||
      (other[6] !== null &&
        sumCounts(...supplementalReasons.entries.map(([, n]) => n)) !==
          other[6])
    )
      issues.push(
        'Confira os motivos de exclusão informados para outras fontes.',
      )
    const sought = sourceMode === 'automatic' ? otherAuto[4] : identified
    if (sought !== null && sumCounts(other[4], other[5]) !== sought)
      issues.push(
        'Outras fontes: relatórios procurados devem corresponder à soma de avaliados e não recuperados.',
      )
    if (other[5] !== null && sumCounts(other[6], other[7]) !== other[5])
      issues.push(
        'Outras fontes: avaliados devem corresponder à soma de excluídos e incluídos.',
      )
    if (other[8] !== null && other[7] !== null && other[8] > other[7])
      issues.push(
        'Outras fontes: estudos incluídos excedem relatórios incluídos.',
      )
    if (
      sourceMode === 'manual' &&
      identified !== null &&
      identified > 0 &&
      !p.data.prismaDisjoint?.trim()
    )
      issues.push(
        'Documente como as outras fontes foram conferidas contra os registros importados.',
      )
  }
  const overlapStudies = readCount(p.data.prismaOtherOverlapStudies),
    overlapReports = readCount(p.data.prismaOtherOverlapReports)
  const union = includedUnion([...removed.kept, ...otherRemoved.kept], dual)
  const separateVerified =
    Boolean(p.data.prismaDisjoint?.trim()) ||
    sumCounts(...other.slice(0, 4)) === 0
  const combine = (
    main: number | null,
    supplement: number | null,
    overlap: number | null,
  ) =>
    !otherEnabled
      ? main
      : sourceMode === 'manual' && !separateVerified
        ? null
        : reviewTotals(main, supplement, overlap)
  const recentStudies =
    !manual && otherEnabled && sourceMode === 'automatic' && loaded
      ? union.studies
      : combine(values[9], other[8], overlapStudies)
  const recentReports =
    !manual && otherEnabled && sourceMode === 'automatic' && loaded
      ? union.reports
      : combine(values[8], other[7], overlapReports)
  const previousStudies = readCount(p.data.prismaPreviousStudies),
    previousReports = readCount(p.data.prismaPreviousReports)
  const totalStudies = updated
    ? reviewTotals(
        previousStudies,
        recentStudies,
        readCount(p.data.prismaOverlapStudies),
      )
    : recentStudies
  const totalReports = updated
    ? reviewTotals(
        previousReports,
        recentReports,
        readCount(p.data.prismaOverlapReports),
      )
    : recentReports
  if (
    otherEnabled &&
    loaded &&
    (recentStudies === null || recentReports === null)
  )
    issues.push(
      'Informe a sobreposição entre as fontes quando os totais não puderem ser reconciliados automaticamente.',
    )
  if (updated && (totalStudies === null || totalReports === null))
    issues.push(
      'A revisão atualizada precisa dos totais anteriores e da sobreposição conferida para calcular o total combinado.',
    )
  if (
    (previousStudies ?? 0) > (previousReports ?? Infinity) ||
    (totalStudies ?? 0) > (totalReports ?? Infinity) ||
    (recentStudies ?? 0) > (recentReports ?? Infinity)
  )
    issues.push('Estudos incluídos não podem exceder seus relatórios.')
  const l = (pt: string, en: string) => (english ? en : pt)
  const diagramLabels = names.map(
    (n, i) =>
      p.data['Rótulo · ' + n]?.trim() ||
      (english
        ? [
            'Records identified',
            'Duplicates removed',
            'Records screened',
            'Records excluded',
            'Reports sought for retrieval',
            'Reports not retrieved',
            'Reports assessed for eligibility',
            'Reports excluded',
            'Included reports',
            'Included studies',
          ][i]
        : n),
  )
  const title =
    p.data.prismaTitle?.trim() ||
    'PRISMA 2020 · ' + models[model][english ? 1 : 0]
  const width = Math.min(
    480,
    Math.max(300, ((Number(p.data.prismaWidth) || 720) - 80) / 2),
  )
  const spacing = Math.min(64, Math.max(16, Number(p.data.prismaGap) || 24))
  const nodes: Box[] = []
  const edges: [string, string][] = []
  const col = (i: number) => 24 + i * (width + 48)
  const row = (i: number) => 94 + i * (120 + spacing)
  const add = (
    id: string,
    c: number,
    r: number,
    lines: string[],
    tone?: Box['tone'],
  ) =>
    nodes.push({
      id,
      x: col(c),
      y: row(r),
      lines: lines.flatMap((line) => wrap(line, Math.floor((width - 24) / 8))),
      tone,
    })
  const formatted = (label: string, n: number | null) =>
    label + ' · ' + showCount(n)
  const dataBox = (id: string, col: number, row: number, index: number) =>
    add(id, col, row, [formatted(diagramLabels[index], values[index])])
  const nDatabases = primary.filter((r) => sourceKind(r) === 'databases').length
  const nRegisters = primary.length - nDatabases
  add(
    'identified',
    0,
    0,
    [
      formatted(diagramLabels[0], values[0]),
      formatted(
        l('Bases bibliográficas', 'Databases'),
        manual
          ? readCount(p.data.prismaDatabaseCount)
          : loaded
            ? nDatabases
            : null,
      ),
      formatted(
        l('Registros', 'Registers'),
        manual
          ? readCount(p.data.prismaRegisterCount)
          : loaded
            ? nRegisters
            : null,
      ),
    ],
    'primary',
  )
  if (
    manual &&
    values[0] !== null &&
    sumCounts(
      readCount(p.data.prismaDatabaseCount),
      readCount(p.data.prismaRegisterCount),
    ) !== values[0]
  )
    issues.push(
      'Confira a distribuição da identificação manual entre bases e registros.',
    )
  add('removed', 1, 0, [
    formatted(diagramLabels[1], values[1]),
    formatted(
      l('Inelegíveis por automação', 'Ineligible by automation'),
      prevAutomation,
    ),
    formatted(
      l('Removidos por outros motivos', 'Removed for other reasons'),
      prevOther,
    ),
  ])
  dataBox('screened', 0, 1, 2)
  dataBox('excluded', 1, 1, 3)
  dataBox('sought', 0, 2, 4)
  dataBox('not-retrieved', 1, 2, 5)
  dataBox('assessed', 0, 3, 6)
  dataBox('excluded-full', 1, 3, 7)
  edges.push(
    ['identified', 'removed'],
    ['identified', 'screened'],
    ['screened', 'excluded'],
    ['screened', 'sought'],
    ['sought', 'not-retrieved'],
    ['sought', 'assessed'],
    ['assessed', 'excluded-full'],
    ['assessed', 'newly-included'],
  )
  add(
    'newly-included',
    0,
    5,
    [
      formatted(
        l('Novos estudos incluídos', 'New studies included'),
        recentStudies,
      ),
      formatted(
        l('Novos relatórios incluídos', 'New reports included'),
        recentReports,
      ),
    ],
    'primary',
  )
  if (otherEnabled) {
    add(
      'other-identified',
      2,
      0,
      [
        l(
          'Identificação por outros métodos',
          'Identification via other methods',
        ),
        ...other
          .slice(0, 4)
          .map((n, i) =>
            formatted(
              english
                ? [
                    'Websites',
                    'Organisations',
                    'Citation searching',
                    'Other sources',
                  ][i]
                : otherKeys[i],
              n,
            ),
          ),
      ],
      'primary',
    )
    const sought =
      sourceMode === 'automatic'
        ? otherAuto[4]
        : sumCounts(...other.slice(0, 4))
    add('other-sought', 2, 2, [
      formatted(l('Relatórios procurados', 'Reports sought'), sought),
      formatted(l('Não recuperados', 'Reports not retrieved'), other[4]),
    ])
    add('other-assessed', 2, 3, [
      formatted(l('Relatórios avaliados', 'Reports assessed'), other[5]),
      formatted(l('Relatórios excluídos', 'Reports excluded'), other[6]),
    ])
    edges.push(
      ['other-identified', 'other-sought'],
      ['other-sought', 'other-assessed'],
      ['other-assessed', 'newly-included'],
    )
  }
  if (updated) {
    add('previous', 0, 4, [
      formatted(
        l('Estudos incluídos anteriormente', 'Studies in previous review'),
        previousStudies,
      ),
      formatted(
        l('Relatórios anteriores', 'Reports in previous review'),
        previousReports,
      ),
    ])
    add(
      'combined',
      1,
      5,
      [
        formatted(
          l('Total de estudos incluídos', 'Total studies included'),
          totalStudies,
        ),
        formatted(
          l('Total de relatórios incluídos', 'Total reports included'),
          totalReports,
        ),
      ],
      'primary',
    )
    edges.push(['previous', 'combined'], ['newly-included', 'combined'])
  }
  const reasons = manual ? manualReasons.entries : [...primaryReasons]
  const autoOtherReasons = new Map<string, number>()
  if (otherEnabled && sourceMode === 'automatic') {
    for (const record of otherRemoved.kept.filter(
      (r) =>
        !r.data.duplicate &&
        r.data.recovery === 'Recuperado' &&
        ['Incluir', 'Encaminhar dúvida'].includes(
          verdict(r.data, 'titulo', dual),
        ) &&
        verdict(r.data, 'texto', dual) === 'Excluir',
    )) {
      const actor = dual
        ? record.data.textoconsenso
          ? 'consenso'
          : 'A'
        : 'individual'
      const reason = record.data['texto' + actor + 'why'] || ''
      autoOtherReasons.set(reason, (autoOtherReasons.get(reason) || 0) + 1)
    }
    if (autoOtherReasons.has(''))
      issues.push('Há exclusões de outras fontes sem motivo registrado.')
  }
  const otherReasons = otherEnabled
    ? sourceMode === 'automatic'
      ? [...autoOtherReasons]
      : supplementalReasons.entries
    : []
  const legend = [
    ...reasons.map(
      ([label, n]) =>
        l('Bases e registros', 'Databases and registers') +
        ' · ' +
        formatted(label || l('Motivo ausente', 'Missing reason'), n),
    ),
    ...otherReasons.map(
      ([label, n]) =>
        l('Outras fontes', 'Other sources') +
        ' · ' +
        formatted(label || l('Motivo ausente', 'Missing reason'), n),
    ),
  ].flatMap((line) => wrap(line, 83))
  const origins = new Map<string, number>()
  for (const r of rows) {
    const origin =
      sourceKind(r) + ' · ' + (r.data.source || 'Origem não informada')
    origins.set(origin, (origins.get(origin) || 0) + 1)
  }
  const field = (label: string, key: string) => (
    <label key={key}>
      {label}
      <input
        type="number"
        min="0"
        step="1"
        value={p.data[key] || ''}
        onChange={(e) => patch({ [key]: e.target.value })}
      />
    </label>
  )
  function exportJson() {
    json(
      {
        model,
        manual,
        values,
        automatic: autoCounts,
        issues,
        names,
        sources: Object.fromEntries(origins),
        removals: {
          duplicates: values[1],
          automation: prevAutomation,
          other: prevOther,
          note: manual ? p.data.prismaAutomationNote || '' : undefined,
        },
        other: otherEnabled
          ? {
              mode: sourceMode,
              counts: other,
              disjointEvidence: p.data.prismaDisjoint || '',
            }
          : null,
        reasons,
        otherReasons,
        previous: updated
          ? { studies: previousStudies, reports: previousReports }
          : null,
        recent: { studies: recentStudies, reports: recentReports },
        total: { studies: totalStudies, reports: totalReports },
        layout: {
          positions: layoutPoints(p.data[modelKey]),
          nodes,
          edges,
          title,
          language: english ? 'en' : 'pt',
        },
      },
      'prisma',
    )
  }
  return (
    <>
      <label>
        Modelo PRISMA 2020
        <select
          value={model}
          onChange={(e) => patch({ prismaModel: e.target.value })}
        >
          {Object.entries(models).map(([id, [pt]]) => (
            <option key={id} value={id}>
              {pt}
            </option>
          ))}
        </select>
      </label>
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
          ? 'Bases e registros: preenchimento manual. Os registros originais permanecem na biblioteca.'
          : 'Bases e registros: contagens da biblioteca e da seleção do projeto.'}{' '}
        {error}
      </p>
      {manual && (
        <details className="panel" open>
          <summary>Contagens de bases e registros</summary>
          <button
            className="button"
            disabled={!loaded}
            onClick={() => {
              if (
                !confirm(
                  'Guardar a versão manual e copiar as contagens atuais?',
                )
              )
                return
              const source = {
                ...Object.fromEntries(
                  names.map((key, i) => [key, String(automatic[i])]),
                ),
                prismaRemovalAutomation: String(removed.automated),
                prismaRemovalOther: String(removed.other),
                prismaDatabaseCount: String(nDatabases),
                prismaRegisterCount: String(nRegisters),
                prismaManualReasons: [...primaryReasons]
                  .filter(([reason]) => reason)
                  .map(([reason, n]) => reason + ' | ' + n)
                  .join('\n'),
              }
              void save({
                ...snapshot(
                  p,
                  'PRISMA',
                  Object.fromEntries(
                    Object.keys(source).map((key) => [key, p.data[key] || '']),
                  ),
                ),
                data: { ...p.data, ...source },
              })
            }}
          >
            Puxar números do projeto
          </button>
          <div className="field-grid">
            {names.map((n) => field(n, n))}
            {field('Identificados em bases', 'prismaDatabaseCount')}
            {field('Identificados em registros', 'prismaRegisterCount')}
            {field('Inelegíveis por automação', 'prismaRemovalAutomation')}
            {field('Removidos por outros motivos', 'prismaRemovalOther')}
          </div>
          <label>
            Registro da remoção por automação
            <textarea
              value={p.data.prismaAutomationNote || ''}
              onChange={(e) => patch({ prismaAutomationNote: e.target.value })}
            />
          </label>
          <label>
            Motivos de exclusão (motivo | quantidade por linha)
            <textarea
              value={p.data.prismaManualReasons || ''}
              onChange={(e) => patch({ prismaManualReasons: e.target.value })}
            />
          </label>
        </details>
      )}
      {otherEnabled && (
        <details className="panel">
          <summary>Outras fontes e reconciliação</summary>
          <p>
            {sourceMode === 'automatic'
              ? 'Fonte: registros importados e classificados na biblioteca. Os valores manuais ficam preservados.'
              : 'Fonte: valores manuais externos, conferidos contra a biblioteca.'}
          </p>
          {sourceMode === 'manual' && (
            <>
              <div className="field-grid">
                {otherKeys.map((n) =>
                  field('Outras fontes · ' + n, 'prismaOther:' + n),
                )}
              </div>
              <label>
                Conferência de duplicação com a biblioteca
                <textarea
                  value={p.data.prismaDisjoint || ''}
                  onChange={(e) => patch({ prismaDisjoint: e.target.value })}
                />
              </label>
              <label>
                Motivos de outras fontes (motivo | quantidade)
                <textarea
                  value={p.data.prismaOtherReasons || ''}
                  onChange={(e) =>
                    patch({ prismaOtherReasons: e.target.value })
                  }
                />
              </label>
            </>
          )}
          {(manual || sourceMode === 'manual') && (
            <div className="field-grid">
              {field(
                'Estudos compartilhados entre canais',
                'prismaOtherOverlapStudies',
              )}
              {field(
                'Relatórios compartilhados entre canais',
                'prismaOtherOverlapReports',
              )}
            </div>
          )}
        </details>
      )}
      {updated && (
        <details className="panel" open>
          <summary>Revisão anterior e sobreposição</summary>
          <div className="field-grid">
            {field('Estudos incluídos anteriormente', 'prismaPreviousStudies')}
            {field('Relatórios anteriores', 'prismaPreviousReports')}
            {field(
              'Estudos presentes nas duas seleções',
              'prismaOverlapStudies',
            )}
            {field(
              'Relatórios presentes nas duas seleções',
              'prismaOverlapReports',
            )}
          </div>
        </details>
      )}
      <details className="panel">
        <summary>Identificação por origem</summary>
        {[...origins].map(([origin, n]) => (
          <p key={origin}>
            {origin} · {n}
          </p>
        ))}
      </details>
      <details className="panel">
        <summary>Idioma e aparência</summary>
        <div className="field-grid">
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
            Título
            <input
              maxLength={100}
              value={p.data.prismaTitle || ''}
              onChange={(e) => patch({ prismaTitle: e.target.value })}
            />
          </label>
          {field('Largura da figura base', 'prismaWidth')}
          {field('Espaçamento vertical', 'prismaGap')}
        </div>
        <details>
          <summary>Rótulos personalizados</summary>
          <div className="field-grid">
            {names.map((n) => (
              <label key={n}>
                {n}
                <input
                  maxLength={110}
                  value={p.data['Rótulo · ' + n] || ''}
                  onChange={(e) => patch({ ['Rótulo · ' + n]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </details>
      </details>
      {issues.length > 0 && (
        <section className="note" aria-label="Auditoria do fluxograma">
          <strong>Confira a consistência antes de exportar</strong>
          <ul>
            {issues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </section>
      )}
      <PrismaDiagram
        key={model}
        svgRef={ref}
        nodes={nodes}
        edges={edges}
        width={width}
        title={title}
        legend={legend}
        raw={p.data[modelKey]}
        change={(value) => patch({ [modelKey]: value })}
      />
      <div className="cluster">
        {['SVG', 'PNG'].map((f) => (
          <button
            className="button"
            key={f}
            onClick={() => figure(ref.current, f.toLowerCase())}
          >
            {f}
          </button>
        ))}
        <button className="button" onClick={() => print()}>
          Imprimir PDF
        </button>
        <button className="button" onClick={exportJson}>
          JSON
        </button>
        <button
          className="button"
          onClick={() =>
            json({ bases: reasons, other: otherReasons }, 'motivos-prisma')
          }
        >
          Motivos de exclusão JSON
        </button>
      </div>
      <p className="muted">
        Adaptado de Page et al., PRISMA 2020, CC BY 4.0.{' '}
        <a href="https://www.prisma-statement.org/prisma-2020-flow-diagram">
          Modelos oficiais
        </a>
      </p>
    </>
  )
}
