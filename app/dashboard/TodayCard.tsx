'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'

export type Move = {
  id: string
  icon: string
  title: string
  sub?: string
  cta: string
  href?: string
  onClick?: () => void
  done?: boolean
  urgent?: boolean
}

const TD_CSS = `
  .td { margin-bottom:18px; padding:22px 22px 14px; border-color:rgba(123,140,255,0.3); }
  .td-bar { height:8px; border-radius:8px; background:rgba(255,255,255,0.06); overflow:hidden; margin:12px 0 8px; }
  .td-row { display:flex; align-items:center; gap:12px; padding:12px 6px; border-top:1px solid rgba(255,255,255,0.06); }
  .td-row:first-of-type { border-top:none; }
  .td-dot { width:26px; height:26px; border-radius:50%; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; }
  .td-cta { flex-shrink:0; padding:8px 14px !important; font-size:13px !important; }
  @media (max-width:560px) { .td { padding:18px 16px 10px; } .td-row { flex-wrap:wrap; } .td-cta { margin-left:38px; } }
`

function Cta({ m, children }: { m: Move; children: ReactNode }) {
  const cls = `db-btn ${m.urgent ? 'db-btn-primary' : 'db-btn-ghost'} td-cta`
  return m.href
    ? <Link href={m.href} className={cls}>{children}</Link>
    : <button type="button" className={cls} onClick={m.onClick}>{children}</button>
}

/** Top-of-dashboard daily plan: the few things worth doing today, ticked off from real activity. */
export default function TodayCard({ moves, streak, activeToday }: { moves: Move[]; streak: number; activeToday: boolean }) {
  const done = moves.filter(m => m.done).length
  const pct = moves.length ? Math.round((done / moves.length) * 100) : 0
  const allDone = moves.length > 0 && done === moves.length
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

  return (
    <div className="db-card td">
      <style>{TD_CSS}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div className="db-muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase' }}>Today · {today}</div>
          <div className="db-serif" style={{ fontSize: 26, marginTop: 4, lineHeight: 1.15 }}>
            {allDone ? 'All done for today' : 'Your moves for today'}
          </div>
        </div>
        <span className="db-tag" style={streak
          ? activeToday
            ? { background: 'rgba(34,197,94,0.14)', color: '#86efac', fontSize: 12, padding: '5px 11px' }
            : { background: 'rgba(251,191,36,0.14)', color: '#fcd34d', fontSize: 12, padding: '5px 11px' }
          : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)', fontSize: 12, padding: '5px 11px' }}>
          {streak ? `🔥 ${streak}-day streak${activeToday ? ' · safe' : ' · do one move to keep it'}` : '🔥 Start a streak today'}
        </span>
      </div>

      <div className="td-bar">
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 8, transition: 'width .8s ease',
          background: allDone ? 'linear-gradient(90deg,#22c55e,#4ade80)' : 'linear-gradient(90deg,#4F7CFF,#7B61FF)' }} />
      </div>
      <div className="db-muted" style={{ fontSize: 12.5, marginBottom: 6 }}>
        {allDone ? 'Everything ticked. Come back tomorrow for new moves.' : `${done} of ${moves.length} done`}
      </div>

      <div>
        {moves.map((m, i) => (
          <div key={m.id} className="td-row">
            <div className="td-dot" style={m.done
              ? { background: 'rgba(34,197,94,0.18)', color: '#4ade80', border: '1.5px solid rgba(34,197,94,0.5)' }
              : { background: 'rgba(255,255,255,0.03)', color: 'rgba(255,255,255,0.5)', border: '1.5px solid rgba(255,255,255,0.15)' }}>
              {m.done ? '✓' : i + 1}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: m.done ? 'rgba(255,255,255,0.45)' : 'white', textDecoration: m.done ? 'line-through' : 'none' }}>
                <span style={{ marginRight: 6 }}>{m.icon}</span>{m.title}
              </div>
              {m.sub && <div className="db-muted" style={{ fontSize: 12.5, marginTop: 2 }}>{m.sub}</div>}
            </div>
            {!m.done && <Cta m={m}>{m.cta}</Cta>}
          </div>
        ))}
      </div>
    </div>
  )
}
