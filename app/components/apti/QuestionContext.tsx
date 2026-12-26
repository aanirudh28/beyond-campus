// The passage or chart a question refers to, shown above the question on every
// surface (practice, mocks, diagnostic, review, public pages, admin).
// Every value is printed on the chart: these are exam figures, so students must
// be able to read exact numbers without hovering, on a phone.

import { figureToText, type Figure } from '@/lib/apti-figure'

// Fixed order, checked for colour-blind separation on a white background.
const SERIES = ['#2B50E8', '#D97706', '#6A4BE0', '#0F9D6B', '#C2362B']
const INK = '#121212'
const MUTED = '#57534B'
const HAIR = '#E6E0D3'
const fmt = (n: number) => n.toLocaleString('en-IN')

const panel: React.CSSProperties = {
  background: '#FFFFFF', border: `1px solid ${HAIR}`, borderRadius: 16,
  padding: '16px 16px 14px', marginBottom: 18, whiteSpace: 'normal', color: INK,
}

function Legend({ names }: { names: string[] }) {
  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 8 }}>
      {names.map((n, i) => (
        <span key={n} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: MUTED }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: SERIES[i] }} />{n}
        </span>
      ))}
    </div>
  )
}

function TableFigure({ f }: { f: Extract<Figure, { kind: 'table' }> }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
        <thead>
          <tr>
            {f.columns.map((c, i) => (
              <th key={c} scope="col" style={{
                textAlign: i === 0 ? 'left' : 'right', padding: '8px 8px', fontWeight: 600, fontSize: 13,
                color: MUTED, borderBottom: `1px solid ${HAIR}`,
              }}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {f.rows.map((r) => (
            <tr key={String(r[0])}>
              {r.map((cell, i) => (
                <td key={i} style={{
                  textAlign: i === 0 ? 'left' : 'right', padding: '9px 8px', borderBottom: `1px solid ${HAIR}`,
                  fontWeight: i === 0 ? 600 : 400,
                }}>{typeof cell === 'number' ? fmt(cell) : cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const W = 340, H = 200, TOP = 22, BASE = 172

function XYFigure({ f }: { f: Extract<Figure, { kind: 'bar' | 'line' }> }) {
  const max = Math.max(...f.series.flatMap((s) => s.values))
  const from = f.axisFrom ?? 0
  const y = (v: number) => BASE - ((v - from) / (max - from)) * (BASE - TOP)
  const band = W / f.labels.length
  const cx = (i: number) => band * (i + 0.5)
  const n = f.series.length
  const barW = Math.min(24, (band - 10) / n - 2)
  return (
    <>
      {n > 1 && <Legend names={f.series.map((s) => s.name)} />}
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={figureToText(f)}
        style={{ width: '100%', maxWidth: 520, display: 'block', margin: '0 auto', fontFamily: 'inherit' }}>
        <line x1={0} x2={W} y1={BASE} y2={BASE} stroke={HAIR} strokeWidth={1} />
        {f.labels.map((l, i) => (
          <text key={l} x={cx(i)} y={BASE + 17} textAnchor="middle" fontSize={11.5} fill={MUTED}>{l}</text>
        ))}
        {f.kind === 'bar' && f.series.map((s, si) => s.values.map((v, i) => {
          const x = cx(i) - (n * (barW + 2) - 2) / 2 + si * (barW + 2)
          const h = BASE - y(v), r = Math.min(4, h)
          return (
            <g key={`${si}-${i}`}>
              <path fill={SERIES[si]} d={`M${x} ${BASE}V${y(v) + r}q0 ${-r} ${r} ${-r}h${barW - 2 * r}q${r} 0 ${r} ${r}V${BASE}Z`} />
              <text x={x + barW / 2} y={y(v) - 5} textAnchor="middle" fontSize={11} fontWeight={600} fill={INK}>{fmt(v)}</text>
            </g>
          )
        }))}
        {f.kind === 'line' && f.series.map((s, si) => (
          <polyline key={s.name} fill="none" stroke={SERIES[si]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
            points={s.values.map((v, i) => `${cx(i)},${y(v)}`).join(' ')} />
        ))}
        {f.kind === 'line' && f.series.map((s, si) => s.values.map((v, i) => {
          // the lowest of several lines carries its labels underneath, so labels never collide
          const below = n > 1 && f.series.every((o, oi) => oi === si || o.values[i] > v)
          return (
            <g key={`${si}-${i}`}>
              <circle cx={cx(i)} cy={y(v)} r={4.5} fill={SERIES[si]} stroke="#FFFFFF" strokeWidth={2} />
              <text x={cx(i)} y={below ? y(v) + 17 : y(v) - 9} textAnchor="middle" fontSize={11} fontWeight={600} fill={INK}>{fmt(v)}</text>
            </g>
          )
        }))}
      </svg>
    </>
  )
}

function PieFigure({ f }: { f: Extract<Figure, { kind: 'pie' }> }) {
  const total = f.slices.reduce((a, s) => a + s.value, 0)
  const at = (frac: number) => {
    const a = frac * 2 * Math.PI - Math.PI / 2
    return `${(80 + 76 * Math.cos(a)).toFixed(2)} ${(80 + 76 * Math.sin(a)).toFixed(2)}`
  }
  const starts = f.slices.map((_, i) => f.slices.slice(0, i).reduce((a, s) => a + s.value, 0) / total)
  return (
    <div style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
      <svg viewBox="0 0 160 160" role="img" aria-label={figureToText(f)} style={{ width: 160, flex: 'none' }}>
        {f.slices.map((s, i) => (
          <path key={s.label} fill={SERIES[i]} stroke="#FFFFFF" strokeWidth={2} strokeLinejoin="round"
            d={`M80 80L${at(starts[i])}A76 76 0 ${s.value / total > 0.5 ? 1 : 0} 1 ${at(starts[i] + s.value / total)}Z`} />
        ))}
      </svg>
      <div style={{ display: 'grid', gap: 8, minWidth: 150 }}>
        {f.slices.map((s, i) => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <span style={{ width: 11, height: 11, borderRadius: 3, background: SERIES[i], flex: 'none' }} />
            <span style={{ flex: 1, color: MUTED }}>{s.label}</span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(s.value)}{f.unit === '%' ? '%' : ''}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function QuestionContext({ passage, figure }: { passage?: string | null; figure?: Figure | null }) {
  if (!passage && !figure) return null
  return (
    <>
      {passage && (
        <div style={{ ...panel, fontSize: 15.5, lineHeight: 1.7, fontWeight: 400, whiteSpace: 'pre-wrap' }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: MUTED, marginBottom: 6 }}>Read this first</div>
          {passage}
        </div>
      )}
      {figure && (
        <figure style={{ ...panel, margin: '0 0 18px' }}>
          <figcaption style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.45, marginBottom: 10 }}>
            {figure.title}
            {figure.kind !== 'table' && <span style={{ fontWeight: 400, color: MUTED }}> ({figure.unit === '%' ? '% share' : figure.unit})</span>}
          </figcaption>
          {figure.kind === 'table' ? <TableFigure f={figure} />
            : figure.kind === 'pie' ? <PieFigure f={figure} />
              : <XYFigure f={figure} />}
          {figure.note && <p style={{ fontSize: 13, color: MUTED, margin: '10px 0 0', lineHeight: 1.5 }}>{figure.note}</p>}
        </figure>
      )}
    </>
  )
}
