'use client'

import { useState } from 'react'
import { avgScore, SCORE_KEYS, type Scores } from '@/lib/sessions-shared'

const SCORE_WORDS = ['', 'Needs work', 'Below par', 'Okay', 'Good', 'Excellent']
export const scoreColor = (n: number, light?: boolean) => light
  ? (n >= 4.5 ? '#0F7A55' : n >= 3.5 ? '#2B50E8' : n >= 2.5 ? '#B45309' : '#B42318')
  : (n >= 4.5 ? '#4ade80' : n >= 3.5 ? '#93BBFF' : n >= 2.5 ? '#fbbf24' : '#f87171')

/** Mentor: tap 1-5 per skill, then save. */
export function ScoreInput({ initial, busy, onSave }: { initial: Scores | null | undefined; busy: boolean; onSave: (s: Scores) => void }) {
  const [s, setS] = useState<Scores>(initial || {})
  const changed = JSON.stringify(s) !== JSON.stringify(initial || {})
  const filled = SCORE_KEYS.filter(k => s[k.id]).length
  return (
    <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
        Rate this session <span style={{ fontWeight: 500, color: 'rgba(255,255,255,0.45)' }}>(1 = needs work, 5 = excellent). The student sees these.</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {SCORE_KEYS.map(k => (
          <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ width: 120, fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>{k.label}</div>
            <div style={{ display: 'flex', gap: 5 }}>
              {[1, 2, 3, 4, 5].map(n => {
                const on = s[k.id] === n
                return (
                  <button key={n} type="button" title={SCORE_WORDS[n]} onClick={() => setS(p => ({ ...p, [k.id]: p[k.id] === n ? undefined : n }))}
                    style={{
                      width: 34, height: 34, borderRadius: 10, font: 'inherit', fontSize: 14, fontWeight: 800, cursor: 'pointer',
                      background: on ? scoreColor(n) : 'rgba(255,255,255,0.04)', color: on ? '#0B0B0F' : 'rgba(255,255,255,0.7)',
                      border: on ? 'none' : '1px solid rgba(255,255,255,0.1)',
                    }}>{n}</button>
                )
              })}
            </div>
            {s[k.id] ? <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>{SCORE_WORDS[s[k.id]!]}</span> : null}
          </div>
        ))}
      </div>
      <button className="ss-btn ss-btn-sm" style={{ marginTop: 12 }} disabled={busy || !changed || !filled} onClick={() => onSave(s)}>
        {initial && Object.keys(initial).length ? 'Update scores' : 'Save scores'}
      </button>
    </div>
  )
}

/** Compact read-only bars (student + admin views). */
export function ScoreBars({ scores, prev, light }: { scores: Scores; prev?: Scores | null; light?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {SCORE_KEYS.map(k => {
        const v = scores[k.id]
        if (!v) return null
        const d = prev?.[k.id] ? v - prev[k.id]! : 0
        return (
          <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 112, fontSize: 12.5, color: light ? '#57534B' : 'rgba(255,255,255,0.7)' }}>{k.label}</div>
            <div style={{ flex: 1, height: 8, borderRadius: 8, background: light ? '#F4EFE4' : 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
              <div style={{ width: `${v * 20}%`, height: '100%', borderRadius: 8, background: scoreColor(v, light), transition: 'width .8s ease' }} />
            </div>
            <div style={{ width: 46, textAlign: 'right', fontSize: 13, fontWeight: 800 }}>
              {v}/5{d !== 0 && <span style={{ fontSize: 11, marginLeft: 3, color: d > 0 ? (light ? '#0F7A55' : '#4ade80') : (light ? '#B42318' : '#f87171') }}>{d > 0 ? '▲' : '▼'}</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function AvgBadge({ scores }: { scores: Scores | null | undefined }) {
  const a = avgScore(scores)
  if (a === null) return null
  return (
    <span className="ss-pill" style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${scoreColor(a)}55`, color: scoreColor(a) }}>
      ★ {a.toFixed(1)}/5
    </span>
  )
}
