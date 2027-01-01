import { useEffect, useState } from 'react'
import { type Entry, type Fields, snapshot } from '../lib/storage'
import { reasons } from '../lib/screening'
import { json, type Props } from './Desk'
import { useRows } from './Library'
export function verdict(data: Fields, stage: string, dual: boolean) {
  if (!dual) return data[stage + 'individual'] || ''
  const a = data[stage + 'A'],
    b = data[stage + 'B']
  if (!a || !b) return ''
  if (
    a === b &&
    (a !== 'Excluir' || data[stage + 'Awhy'] === data[stage + 'Bwhy'])
  )
    return a
  return data[stage + 'consenso'] || 'Conflito'
}
export function preScreenRemoved(r: Entry) {
  return (
    (r.data.preScreenRemoval === 'automation' ||
      r.data.preScreenRemoval === 'other') &&
    !!r.data.preScreenReason?.trim()
  )
}
export function eligible(r: Entry, dual: boolean) {
  return (
    !r.data.duplicate &&
    !preScreenRemoved(r) &&
    ['Incluir', 'Encaminhar dúvida'].includes(
      verdict(r.data, 'titulo', dual),
    ) &&
    r.data.recovery === 'Recuperado' &&
    verdict(r.data, 'texto', dual) === 'Incluir'
  )
}
export function Review({
  p,
  patch,
  save,
  initialStage = 'titulo',
  conflictsOnly = false,
}: Props & { initialStage?: string; conflictsOnly?: boolean }) {
  const { rows, error } = useRows(p)
  const [stage, setStage] = useState(initialStage)
  const [who, setWho] = useState(conflictsOnly ? 'consenso' : 'A')
  const [index, setIndex] = useState(0)
  const [conflicts, setConflicts] = useState(conflictsOnly)
  const [reason, setReason] = useState('')
  const [auto, setAuto] = useState(false)
  const dual = p.data.dual === 'sim'
  const criteria = p.history.filter((v) => v.section === 'Protocolo').at(-1)
  const available = rows.filter(
    (r) =>
      !r.data.duplicate &&
      !preScreenRemoved(r) &&
      (stage === 'titulo' ||
        ['Incluir', 'Encaminhar dúvida'].includes(
          verdict(r.data, 'titulo', dual),
        )),
  )
  const queue = available.filter(
    (r) => !conflicts || verdict(r.data, stage, dual) === 'Conflito',
  )
  const current = Math.min(index, Math.max(0, queue.length - 1))
  const item = queue[current]
  const actor = dual ? who : 'individual'
  const key = stage + actor
  const final = item && verdict(item.data, stage, dual)
  const log = p.history.filter((v) => v.section === 'Triagem')
  const undone = new Set(log.map((v) => v.data.undo))
  const undo = log
    .filter(
      (v) =>
        v.data.actor === actor &&
        v.data.stage === stage &&
        !v.data.undo &&
        !undone.has(v.id),
    )
    .at(-1)
  const ready =
    item && (stage === 'titulo' || item.data.recovery === 'Recuperado')
  function change(r: Entry, decision: string, why: string, restore = '') {
    if (
      !restore &&
      (!ready ||
        (actor === 'consenso' && final !== 'Conflito') ||
        (decision === 'Excluir' && stage === 'texto' && !why))
    )
      return
    const data = {
      ...r.data,
      [key]: decision,
      [key + 'why']: why,
      [key + 'version']: criteria?.id ?? 'rascunho',
    }
    if (actor !== 'consenso') data[stage + 'consenso'] = ''
    void save(
      snapshot(p, 'Triagem', {
        actor,
        stage,
        row: r.id,
        decision,
        why,
        version: criteria?.id ?? 'rascunho',
        before: r.data[key] || '',
        priorReason: r.data[key + 'why'] || '',
        undo: restore,
      }),
      [{ ...r, data }],
    )
    setReason('')
    if (auto && !restore && !conflicts)
      setIndex(Math.min(current + 1, queue.length - 1))
  }
  function revert() {
    if (!undo) return
    const r = available.find((r) => r.id === undo.data.row)
    if (r) change(r, undo.data.before, undo.data.priorReason, undo.id)
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (
        !item ||
        e.defaultPrevented ||
        e.repeat ||
        e.altKey ||
        e.shiftKey ||
        document.querySelector('dialog[open]') ||
        (e.target as HTMLElement)?.closest(
          'input,textarea,select,[contenteditable]',
        )
      )
        return
      const k = e.key.toLowerCase()
      if (k === 'z') {
        e.preventDefault()
        revert()
        return
      }
      if (e.ctrlKey || e.metaKey) return
      const decision = ({ i: 'Incluir', e: 'Excluir', d: 'Dúvida' } as Fields)[
        k
      ]
      if (decision) change(item, decision, reason)
      if (k === 'arrowright') setIndex(Math.min(current + 1, queue.length - 1))
      if (k === 'arrowleft') setIndex(Math.max(0, current - 1))
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  const evaluated = available.filter((r) => r.data[key]).length
  return (
    <>
      <div className="panel">
        <strong>Elegibilidade · {criteria?.date || 'rascunho'}</strong>
        <p>
          {(criteria?.data ?? p.data)[
            'Elegibilidade · critérios de inclusão e exclusão'
          ] || 'Defina critérios no protocolo.'}
        </p>
      </div>
      <div className="cluster">
        <label>
          Etapa
          <select
            value={stage}
            onChange={(e) => {
              setStage(e.target.value)
              setIndex(0)
              setReason('')
            }}
          >
            <option value="titulo">Título e resumo</option>
            <option value="texto">Texto completo</option>
          </select>
        </label>
        <label>
          Revisão
          <select
            value={dual ? 'dupla' : 'individual'}
            onChange={(e) =>
              patch({ dual: e.target.value === 'dupla' ? 'sim' : 'não' })
            }
          >
            <option value="individual">Individual</option>
            <option value="dupla">Dois revisores locais</option>
          </select>
        </label>
        {dual && (
          <label>
            Revisor
            <select
              value={who}
              onChange={(e) => {
                setWho(e.target.value)
                setReason('')
              }}
            >
              <option>A</option>
              <option>B</option>
              <option>consenso</option>
            </select>
          </label>
        )}
        {dual && (
          <label className="checkbox">
            <input
              type="checkbox"
              checked={conflicts}
              onChange={(e) => {
                setConflicts(e.target.checked)
                setIndex(0)
              }}
            />
            Somente conflitos
          </label>
        )}
      </div>
      {dual && (
        <p className="note">
          As escolhas ficam ocultas na interface até ambos decidirem. O
          dispositivo compartilhado e os backups não garantem sigilo.
        </p>
      )}
      <p>
        {error} Avaliados por {actor}: {evaluated} / {available.length} ·
        Decisão final:{' '}
        {
          available.filter((r) =>
            ['Incluir', 'Excluir'].includes(verdict(r.data, stage, dual)),
          ).length
        }
      </p>
      <progress max={available.length || 1} value={evaluated} />
      <div className="cluster">
        <button className="button" disabled={!undo} onClick={revert}>
          Desfazer
        </button>
        <button
          className="button"
          onClick={() =>
            json(
              dual ? log.filter((v) => v.data.actor === actor) : log,
              'decisoes',
            )
          }
        >
          Exportar log de decisões
        </button>
      </div>
      {item ? (
        <div className="panel stack">
          <div className="cluster">
            <button
              className="button"
              disabled={!current}
              onClick={() => {
                setReason('')
                setIndex(current - 1)
              }}
            >
              Anterior
            </button>
            Artigo {current + 1} de {queue.length}
            <button
              className="button"
              disabled={current + 1 >= queue.length}
              onClick={() => {
                setReason('')
                setIndex(current + 1)
              }}
            >
              Próximo
            </button>
          </div>
          <h3>{item.title}</h3>
          <p className="muted">
            {[
              item.data.author,
              item.data.year,
              item.data.journal,
              item.data.doi && `DOI ${item.data.doi}`,
              item.data.pmid && `PMID ${item.data.pmid}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <p>{item.data.abstract}</p>
          <p>
            Minha decisão: {item.data[key] || 'Pendente'} · Resultado:{' '}
            {final || 'Aguardando'} · Critérios usados:{' '}
            {item.data[key + 'version'] || '—'}
          </p>
          {dual && final && (
            <p>
              A: {item.data[stage + 'A']} · B: {item.data[stage + 'B']}
            </p>
          )}
          {stage === 'texto' && (
            <label>
              Recuperação
              <select
                value={item.data.recovery || ''}
                onChange={(e) =>
                  save({ ...p }, [
                    {
                      ...item,
                      data: { ...item.data, recovery: e.target.value },
                    },
                  ])
                }
              >
                <option value="">Pendente</option>
                <option>Buscado</option>
                <option>Não recuperado</option>
                <option>Recuperado</option>
              </select>
            </label>
          )}
          {ready && (
            <>
              <label>
                Motivo primário da exclusão
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                >
                  <option value="">Selecione antes de excluir</option>
                  {reasons.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <div className="cluster">
                {[
                  'Incluir',
                  'Excluir',
                  'Dúvida',
                  ...(stage === 'titulo' ? ['Encaminhar dúvida'] : []),
                  '',
                ].map((d) => (
                  <button
                    className="button"
                    key={d}
                    disabled={
                      (d === 'Excluir' && stage === 'texto' && !reason) ||
                      (actor === 'consenso' && final !== 'Conflito')
                    }
                    onClick={() =>
                      change(item, d, d === 'Excluir' ? reason : '')
                    }
                  >
                    {d || 'Desmarcar'}
                  </button>
                ))}
              </div>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={auto}
                  onChange={(e) => setAuto(e.target.checked)}
                />
                Avançar automaticamente
              </label>
            </>
          )}
        </div>
      ) : (
        <p>
          Nenhum registro nesta fila. Confira a biblioteca e a etapa anterior.
        </p>
      )}
    </>
  )
}
