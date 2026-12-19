'use client'

import { useState } from 'react'
import { actionLines } from '@/lib/sessions-shared'

/** Mentor's action items as a checklist the student ticks off (saved via /api/sessions toggle_action). */
export default function ActionChecklist({ bookingId, text, done: initialDone, onChange, light = true }: {
  bookingId: string; text: string; done: string[] | null | undefined; onChange?: (done: string[]) => void; light?: boolean
}) {
  const [done, setDone] = useState<string[]>(initialDone || [])
  const [err, setErr] = useState('')
  const lines = actionLines(text)

  const toggle = async (item: string) => {
    const on = !done.includes(item)
    const prev = done
    setDone(on ? [...done, item] : done.filter(d => d !== item))
    setErr('')
    try {
      const r = await fetch('/api/sessions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_action', bookingId, item, done: on }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Could not save')
      setDone(j.actionDone)
      onChange?.(j.actionDone)
    } catch (e) {
      setDone(prev)
      setErr(e instanceof Error ? e.message : 'Could not save')
    }
  }

  const count = lines.filter(l => done.includes(l)).length
  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {lines.map(l => {
          const on = done.includes(l)
          return (
            <button key={l} type="button" onClick={() => toggle(l)} style={{
              display: 'flex', alignItems: 'flex-start', gap: 10, textAlign: 'left', width: '100%', padding: '9px 10px', borderRadius: 12,
              background: light ? (on ? '#DDF3E6' : '#FFFFFF') : on ? 'rgba(16,185,129,0.07)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${light ? (on ? '#9FD9BC' : '#E6E0D3') : on ? 'rgba(16,185,129,0.25)' : 'rgba(255,255,255,0.06)'}`,
              color: light ? '#121212' : 'white', font: 'inherit', cursor: 'pointer',
            }}>
              <span style={{
                width: 20, height: 20, borderRadius: 6, flexShrink: 0, marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 900, color: light ? '#FFFFFF' : '#04120c',
                background: on ? (light ? '#0F7A55' : '#10b981') : 'transparent', border: on ? 'none' : `2px solid ${light ? '#C9C1B1' : 'rgba(255,255,255,0.25)'}`,
              }}>{on ? '✓' : ''}</span>
              <span style={{ fontSize: 14, lineHeight: 1.55, color: light ? (on ? '#8A8478' : '#121212') : on ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.88)', textDecoration: on ? 'line-through' : 'none' }}>{l}</span>
            </button>
          )
        })}
      </div>
      <div style={{ fontSize: 12, marginTop: 8, color: err ? (light ? '#B42318' : '#fca5a5') : light ? '#57534B' : 'rgba(255,255,255,0.45)' }}>
        {err || (lines.length && count === lines.length ? '🎉 All done! Great work.' : `${count}/${lines.length} done · tap to tick off`)}
      </div>
    </div>
  )
}
