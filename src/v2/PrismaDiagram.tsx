import { useState, type RefObject, type PointerEvent } from 'react'
import { layoutPoints, type Point } from './prismaModel'

export type Box = Point & {
  id: string
  lines: string[]
  tone?: 'title' | 'primary'
}
type Edge = [string, string]
type Props = {
  svgRef: RefObject<SVGSVGElement | null>
  nodes: Box[]
  edges: Edge[]
  width: number
  title: string
  legend: string[]
  raw?: string
  change: (value: string) => void
}

const lineHeight = 19
export function wrap(text: string, max: number) {
  const lines: string[] = []
  let remainder = text.trim()
  while (remainder.length > max) {
    const space = remainder.lastIndexOf(' ', max)
    const cut = space > 0 ? space : max
    lines.push(remainder.slice(0, cut))
    remainder = remainder.slice(cut).trimStart()
  }
  if (remainder) lines.push(remainder)
  return lines
}

function sizeOf(box: Box) {
  return Math.max(57, box.lines.length * lineHeight + 24)
}
export function connector(from: Box, to: Box, width: number) {
  const a = { x: from.x + width / 2, y: from.y + sizeOf(from) / 2 }
  const b = { x: to.x + width / 2, y: to.y + sizeOf(to) / 2 }
  const dx = b.x - a.x,
    dy = b.y - a.y
  if (!dx && !dy) return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
  const t1 =
    1 / Math.max(Math.abs(dx) / (width / 2), Math.abs(dy) / (sizeOf(from) / 2))
  const t2 =
    1 / Math.max(Math.abs(dx) / (width / 2), Math.abs(dy) / (sizeOf(to) / 2))
  return {
    x1: a.x + dx * t1,
    y1: a.y + dy * t1,
    x2: b.x - dx * t2,
    y2: b.y - dy * t2,
  }
}

export function PrismaDiagram({
  svgRef,
  nodes,
  edges,
  width,
  title,
  legend,
  raw,
  change,
}: Props) {
  const positions = layoutPoints(raw)
  const [selected, setSelected] = useState('')
  const [zoom, setZoom] = useState(100)
  const [drag, setDrag] = useState<{
    id: string
    pointer: number
    origin: Point
    start: Point
    point: Point
  } | null>(null)
  const storageNodes = nodes.map((n) => ({ ...n, ...positions[n.id] }))
  const shown = storageNodes.map((n) => ({
    ...n,
    ...(drag?.id === n.id ? drag.point : {}),
  }))
  const byId = new Map(shown.map((n) => [n.id, n]))
  const active = byId.get(selected)
  const left = Math.min(0, ...storageNodes.map((n) => n.x - 24))
  const top = Math.min(0, ...storageNodes.map((n) => n.y - 76))
  const right = Math.max(720, ...storageNodes.map((n) => n.x + width + 24))
  const lower = Math.max(160, ...storageNodes.map((n) => n.y + sizeOf(n) + 30))
  const titleLines = wrap(title, Math.floor((right - left - 60) / 11))
  const fullHeight = lower - top + legend.length * lineHeight + 45
  function point(event: PointerEvent<SVGElement>) {
    const transform = svgRef.current?.getScreenCTM()?.inverse()
    return transform
      ? new DOMPoint(event.clientX, event.clientY).matrixTransform(transform)
      : null
  }
  function place(id: string, value: Point) {
    const clean = (value: number) =>
      Math.round(Math.min(5000, Math.max(-5000, value)))
    change(
      JSON.stringify({
        ...positions,
        [id]: { x: clean(value.x), y: clean(value.y) },
      }),
    )
  }
  return (
    <>
      <fieldset className="panel stack">
        <legend>Layout visual</legend>
        <div className="field-grid">
          <label>
            Caixa do fluxograma
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">Selecione uma caixa</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.lines[0]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Zoom da prévia
            <select
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            >
              {![50, 75, 100, 125, 150].includes(zoom) && (
                <option value={zoom}>Ajustado · {Math.round(zoom)}%</option>
              )}
              {[50, 75, 100, 125, 150].map((v) => (
                <option key={v} value={v}>
                  {v}%
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="cluster">
          {(
            [
              ['Esquerda', -16, 0],
              ['Direita', 16, 0],
              ['Acima', 0, -16],
              ['Abaixo', 0, 16],
            ] as const
          ).map(([label, dx, dy]) => (
            <button
              key={label}
              className="button"
              disabled={!active}
              onClick={() => {
                if (active)
                  place(active.id, { x: active.x + dx, y: active.y + dy })
              }}
            >
              {label}
            </button>
          ))}
          <button
            className="button"
            onClick={() => {
              const space =
                svgRef.current?.parentElement?.clientWidth ?? right - left
              setZoom((space / (right - left)) * 100)
            }}
          >
            Ajustar à área
          </button>
          <button
            className="button"
            onClick={() => {
              setDrag(null)
              change('')
              setZoom(100)
            }}
          >
            Restaurar layout
          </button>
        </div>
        <p className="muted">
          Arraste na prévia ou selecione uma caixa e use os botões de direção. O
          layout é salvo neste modelo do projeto.
        </p>
      </fieldset>
      <div
        className="overflow-region prisma-print"
        aria-label="Prévia para exportação"
      >
        <div
          className="diagram-preview"
          style={{ width: ((right - left) * zoom) / 100 }}
        >
          <svg
            ref={svgRef}
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label={title}
            width={right - left}
            height={fullHeight}
            viewBox={[left, top, right - left, fullHeight].join(' ')}
            fill="#18181B"
            fontFamily="Arial, sans-serif"
            fontSize="14"
          >
            <defs>
              <marker
                id="prisma-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0 0L8 4L0 8Z" fill="#52525B" />
              </marker>
            </defs>
            <rect
              x={left}
              y={top}
              width={right - left}
              height={fullHeight}
              fill="white"
            />
            {titleLines.map((line, i) => (
              <text
                key={i}
                x={left + 24}
                y={top + 30 + i * 22}
                fontWeight="bold"
                fontSize="17"
              >
                {line}
              </text>
            ))}
            {edges.map(([from, to]) => {
              const a = byId.get(from),
                b = byId.get(to)
              return a && b ? (
                <line
                  key={from + ':' + to}
                  {...connector(a, b, width)}
                  stroke="#52525B"
                  markerEnd="url(#prisma-arrow)"
                />
              ) : null
            })}
            {shown.map((n) => (
              <g
                key={n.id}
                transform={'translate(' + n.x + ' ' + n.y + ')'}
                data-box={n.id}
                className="prisma-box"
                onPointerDown={(e) => {
                  if (e.button !== 0) return
                  const start = point(e)
                  if (start) {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    setSelected(n.id)
                    setDrag({
                      id: n.id,
                      pointer: e.pointerId,
                      origin: n,
                      start,
                      point: n,
                    })
                  }
                }}
                onPointerMove={(e) => {
                  const value = point(e)
                  if (!value) return
                  setDrag((current) =>
                    current?.pointer === e.pointerId
                      ? {
                          ...current,
                          point: {
                            x: current.origin.x + value.x - current.start.x,
                            y: current.origin.y + value.y - current.start.y,
                          },
                        }
                      : current,
                  )
                }}
                onPointerCancel={() => setDrag(null)}
                onPointerUp={(e) => {
                  if (drag?.id === n.id && drag.pointer === e.pointerId) {
                    place(n.id, drag.point)
                    setDrag(null)
                  }
                }}
              >
                <rect
                  width={width}
                  height={sizeOf(n)}
                  fill={n.tone ? '#edf2f7' : '#fff'}
                  stroke="#1e3a5f"
                  strokeWidth="1"
                />
                {n.lines.map((line, i) => (
                  <text key={i} x="12" y={24 + i * lineHeight}>
                    {line}
                  </text>
                ))}
              </g>
            ))}
            {legend.map((line, i) => (
              <text key={i} x={left + 24} y={lower + i * lineHeight}>
                {line}
              </text>
            ))}
            <text x={left + 24} y={top + fullHeight - 15} fontSize="11">
              PRISMA 2020 · Page et al. · CC BY 4.0 ·
              https://www.prisma-statement.org/prisma-2020-flow-diagram
            </text>
          </svg>
        </div>
      </div>
    </>
  )
}
