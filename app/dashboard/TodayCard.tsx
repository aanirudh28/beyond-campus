'use client'

import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'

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
  .td { position:relative; overflow:hidden; padding:24px 24px 12px; height:100%; display:flex; flex-direction:column;
    border:1.5px solid var(--ink); box-shadow:6px 6px 0 var(--ink); }
  .td.all { background:var(--green-soft); border-color:var(--green); box-shadow:6px 6px 0 var(--green); }
  .td-bar { height:10px; border-radius:10px; background:var(--tint); overflow:hidden; margin:14px 0 6px; }
  .td-bar > span { display:block; height:100%; border-radius:10px; transition:width .9s cubic-bezier(.2,.7,.2,1); }
  .td-row { display:flex; align-items:center; gap:12px; padding:12px 0; border-top:1px dashed var(--line); }
  .td-row:first-child { border-top:none; }
  .td-dot { width:30px; height:30px; border-radius:50%; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:800; }
  .td-cta { flex-shrink:0; padding:8px 15px !important; font-size:13.5px !important; }
  .td-confetti { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
  .td-confetti i { position:absolute; top:-12px; width:8px; height:14px; border-radius:2px; opacity:0; animation:td-fall 1.8s ease-in forwards; }
  @keyframes td-fall { 0% { opacity:1; transform:translateY(0) rotate(0deg); } 100% { opacity:0; transform:translateY(420px) rotate(540deg); } }
  @media (max-width:560px) { .td { padding:18px 16px 8px; box-shadow:4px 4px 0 var(--ink); } .td-row { flex-wrap:wrap; } .td-cta { margin-left:42px; } }
  @media (prefers-reduced-motion: reduce) { .td-confetti { display:none; } }
`
const CONFETTI = ['#2B50E8', '#0F7A55', '#FFB38A', '#BFD0FF', '#121212', '#C9BDFF']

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

  // celebrate once per day, the first time everything is ticked
  const [party, setParty] = useState(false)
  useEffect(() => {
    if (!allDone) return
    const key = `bc_today_party_${new Date().toISOString().slice(0, 10)}`
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1') } catch {}
    const show = setTimeout(() => setParty(true), 0)
    const hide = setTimeout(() => setParty(false), 2600)
    return () => { clearTimeout(show); clearTimeout(hide) }
  }, [allDone])

  return (
    <div className={`db-card td${allDone ? ' all' : ''}`}>
      <style>{TD_CSS}</style>
      {party && (
        <div className="td-confetti" aria-hidden>
          {Array.from({ length: 36 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${(i % 9) * 0.07}s` }} />
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div className="db-k">Today · {today}</div>
          <div className="db-serif" style={{ fontSize: 'clamp(26px, 3vw, 34px)', marginTop: 6, lineHeight: 1 }}>
            {allDone ? <>All done. <span className="bc-mark">See you tomorrow.</span></> : <>Your <span className="bc-mark">moves</span> today</>}
          </div>
        </div>
        <span className={`db-tag ${streak ? (activeToday ? 'db-tag-green' : 'db-tag-amber') : 'db-tag-grey'}`} style={{ fontSize: 12.5, padding: '6px 12px' }}>
          {streak ? `🔥 ${streak}-day streak${activeToday ? ' · safe' : ' · keep it alive'}` : '🔥 Start a streak today'}
        </span>
      </div>

      <div className="td-bar"><span style={{ width: `${pct}%`, background: allDone ? 'var(--green)' : 'var(--brand)' }} /></div>
      <div className="db-muted" style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>
        {allDone ? `${done} of ${done} done. That's how offers happen.` : `${done} of ${moves.length} done`}
      </div>

      <div style={{ flex: 1 }}>
        {moves.map((m, i) => (
          <div key={m.id} className="td-row">
            <div className={`td-dot${m.done ? ' db-pop' : ''}`} style={m.done
              ? { background: 'var(--green)', color: '#fff' }
              : { background: '#fff', color: 'var(--ink)', border: '1.5px solid var(--ink)' }}>
              {m.done ? '✓' : i + 1}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15.5, fontWeight: 700, color: m.done ? 'var(--ink2)' : 'var(--ink)', textDecoration: m.done ? 'line-through' : 'none' }}>
                <span style={{ marginRight: 6 }}>{m.icon}</span>{m.title}
              </div>
              {m.sub && <div className="db-muted" style={{ fontSize: 13.5, marginTop: 2 }}>{m.sub}</div>}
            </div>
            {!m.done && <Cta m={m}>{m.cta}</Cta>}
          </div>
        ))}
      </div>
    </div>
  )
}
