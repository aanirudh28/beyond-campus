'use client'

import { useState } from 'react'
import { addDays, istDate, mondayOf } from '@/lib/sessions-shared'

export type DayActivity = { apps: number; apti: number; oneOnOnes: number }
const WEEKS = 16

export const score = (d?: DayActivity) => (d ? d.apps + Math.ceil(d.apti / 10) + d.oneOnOnes * 2 : 0)

/** Streak = consecutive active days ending today (or yesterday, if today isn't done yet). */
export function streaks(activity: Map<string, DayActivity>) {
  const today = istDate()
  let day = score(activity.get(today)) ? today : addDays(today, -1)
  let current = 0
  while (score(activity.get(day))) { current++; day = addDays(day, -1) }
  let best = 0, run = 0
  for (let i = WEEKS * 7; i >= 0; i--) {
    if (score(activity.get(addDays(today, -i)))) { run++; best = Math.max(best, run) } else run = 0
  }
  return { current, best: Math.max(best, current), activeToday: !!score(activity.get(today)) }
}

function cellColor(s: number) {
  if (!s) return 'rgba(255,255,255,0.05)'
  if (s <= 1) return 'rgba(79,124,255,0.35)'
  if (s <= 3) return 'rgba(99,112,255,0.6)'
  if (s <= 6) return 'rgba(123,97,255,0.85)'
  return '#A78BFA'
}

export default function Momentum({ activity, weekApplied, goal, onGoal }: {
  activity: Map<string, DayActivity>; weekApplied: number; goal: number; onGoal: (n: number) => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(goal)
  const [saving, setSaving] = useState(false)

  const { current, best, activeToday } = streaks(activity)
  const today = istDate()
  const start = addDays(mondayOf(today), -7 * (WEEKS - 1))
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)))
  const pct = Math.min(100, Math.round((weekApplied / Math.max(1, goal)) * 100))
  const daysLeft = 7 - ((new Date(`${today}T12:00:00+05:30`).getUTCDay() + 6) % 7) - 1
  const activeDays = [...activity.entries()].filter(([d, a]) => d >= start && score(a) > 0).length

  const save = async () => {
    const n = Math.max(1, Math.min(100, Math.round(draft) || 1))
    setSaving(true)
    await onGoal(n)
    setSaving(false)
    setEditing(false)
  }

  return (
    <div className="mo-grid">
      <style>{MO_CSS}</style>

      {/* Weekly goal */}
      <div className="db-card">
        <div className="mo-k">This week&apos;s goal</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
          <span style={{ fontSize: 40, fontWeight: 800, lineHeight: 1, color: pct >= 100 ? '#4ade80' : 'white' }}>{weekApplied}</span>
          <span className="db-muted" style={{ fontSize: 16, fontWeight: 600 }}>/ {goal} applications</span>
        </div>
        <div style={{ height: 10, borderRadius: 10, background: 'rgba(255,255,255,0.06)', overflow: 'hidden', margin: '14px 0 10px' }}>
          <div style={{ width: `${pct}%`, height: '100%', borderRadius: 10, transition: 'width .8s ease',
            background: pct >= 100 ? 'linear-gradient(90deg,#22c55e,#4ade80)' : 'linear-gradient(90deg,#4F7CFF,#7B61FF)' }} />
        </div>
        <div style={{ fontSize: 13, color: pct >= 100 ? '#86efac' : 'rgba(255,255,255,0.55)' }}>
          {pct >= 100 ? '🎉 Goal hit! Anything more is a bonus.'
            : `${goal - weekApplied} to go${daysLeft > 0 ? ` · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : ' · last day!'}`}
        </div>
        {editing ? (
          <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
            <input type="number" min={1} max={100} value={draft} onChange={e => setDraft(Number(e.target.value))} className="mo-input" aria-label="Weekly application goal" />
            <button className="db-btn db-btn-primary" style={{ padding: '7px 14px', fontSize: 13 }} onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            <button className="db-btn" style={{ padding: '7px 10px', fontSize: 13, background: 'none', color: 'rgba(255,255,255,0.5)' }} onClick={() => setEditing(false)}>Cancel</button>
          </div>
        ) : (
          <button onClick={() => { setDraft(goal); setEditing(true) }} style={{ font: 'inherit', background: 'none', border: 'none', color: '#93BBFF', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', padding: '10px 0 0' }}>
            ✏️ Change my weekly goal
          </button>
        )}
      </div>

      {/* Streak + heatmap */}
      <div className="db-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div>
            <div className="mo-k">Daily streak</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
              <span style={{ fontSize: 40, fontWeight: 800, lineHeight: 1, color: current ? '#fbbf24' : 'rgba(255,255,255,0.4)' }}>{current ? '🔥' : ''}{current}</span>
              <span className="db-muted" style={{ fontSize: 16, fontWeight: 600 }}>day{current === 1 ? '' : 's'}</span>
            </div>
            <div style={{ fontSize: 13, marginTop: 8, color: activeToday ? '#86efac' : 'rgba(255,255,255,0.55)' }}>
              {activeToday ? '✓ Done for today. See you tomorrow!'
                : current ? 'Apply, update the tracker or practise aptitude today to keep it going.'
                  : 'Start today: apply to one job or do the daily aptitude set.'}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="mo-k">Best</div>
            <div style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>{best} days</div>
            <div className="db-muted" style={{ fontSize: 12 }}>{activeDays} active days · {WEEKS} wks</div>
          </div>
        </div>

        <div className="mo-heat" role="img" aria-label={`Activity over the last ${WEEKS} weeks`}>
          <div className="mo-days">{['M', '', 'W', '', 'F', '', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
          {weeks.map(w => (
            <div key={w[0]} className="mo-col">
              {w.map(day => {
                const a = activity.get(day)
                const future = day > today
                const parts = a ? [a.apps && `${a.apps} tracker update${a.apps === 1 ? '' : 's'}`, a.apti && `${a.apti} aptitude questions`, a.oneOnOnes && '1:1 session'].filter(Boolean) : []
                return (
                  <span key={day} className="mo-cell" title={`${new Date(`${day}T12:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${parts.join(', ') || 'no activity'}`}
                    style={{ background: future ? 'transparent' : cellColor(score(a)), outline: day === today ? '1.5px solid rgba(255,255,255,0.6)' : 'none' }} />
                )
              })}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'flex-end', marginTop: 8, fontSize: 11 }} className="db-muted">
          Less {[0, 1, 3, 6, 9].map(s => <span key={s} className="mo-cell" style={{ background: cellColor(s), display: 'inline-block' }} />)} More
        </div>
      </div>
    </div>
  )
}

const MO_CSS = `
  .mo-grid { display:grid; grid-template-columns:1fr; gap:12px; margin-bottom:14px; align-items:start; }
  @media (min-width: 820px) { .mo-grid { grid-template-columns:minmax(0,1fr) minmax(0,1.5fr); } }
  .mo-k { font-size:11px; font-weight:700; letter-spacing:1.2px; text-transform:uppercase; color:rgba(255,255,255,0.45); }
  .mo-input { width:80px; padding:8px 10px; border-radius:10px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.15); color:white; font-size:16px; font-weight:700; outline:none; }
  .mo-heat { display:flex; gap:4px; margin-top:18px; }
  .mo-days { display:flex; flex-direction:column; gap:4px; font-size:9.5px; color:rgba(255,255,255,0.35); margin-right:2px; }
  .mo-days span { height:var(--cell); line-height:var(--cell); }
  .mo-col { display:flex; flex-direction:column; gap:4px; flex:0 1 var(--cell); min-width:0; }
  .mo-heat { --cell:18px; overflow:hidden; }
  .mo-cell { height:var(--cell, 12px); width:100%; min-width:0; border-radius:4px; }
  .db-muted .mo-cell { width:11px; height:11px; min-width:0; }
  @media (max-width:560px) { .mo-heat { --cell:14px; gap:3px; } .mo-col, .mo-days { gap:3px; } }
`
