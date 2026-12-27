'use client'

import { useState } from 'react'
import { BOOKABLE_TYPES, istDate, istToIso, type Mentor } from '@/lib/sessions-shared'
import type { Post } from './StudentsTab'

/** Record a 1:1 that happened outside the booking page. `mentors` is only passed for founders. */
export default function LogSession({ student, mentors, mentorId, post, busy, onClose, onDone }: {
  student: { email: string; name: string }; mentors: Mentor[] | null; mentorId: string | null
  post: Post; busy: boolean; onClose: () => void; onDone: () => void
}) {
  const [f, setF] = useState({ type: 'resume', mentorId: mentorId || '', date: istDate(), time: '', company: '', role: '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(p => ({ ...p, [k]: e.target.value }))
  const mock = f.type === 'mock'
  const ready = f.date && f.time && (!mentors || f.mentorId) && (!mock || f.company.trim())

  const save = async () => {
    const { date, time, ...rest } = f
    if (await post('/api/mentor/log', { ...rest, email: student.email, startsAt: istToIso(date, time) })) onDone()
  }

  return (
    <div className="ss-modal-bg" onClick={() => !busy && onClose()}>
      <div className="ss-card ss-glow ss-modal" role="dialog" aria-modal="true" aria-label={`Log a 1:1 with ${student.name}`} onClick={e => e.stopPropagation()}>
        <div style={{ fontFamily: 'var(--display)', fontWeight: 800, letterSpacing: '-0.03em', fontSize: 22, marginBottom: 6 }}>Log a 1:1 with {student.name}</div>
        <p className="ss-muted" style={{ fontSize: 13.5, lineHeight: 1.6, margin: '0 0 16px' }}>For a call that already happened but wasn&apos;t booked here. It counts towards their progress. No email is sent.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
          <label className="ss-label" style={{ gridColumn: '1 / -1', margin: 0 }}>Session
            <select className="ss-input" value={f.type} onChange={set('type')}>
              {BOOKABLE_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          {mentors && (
            <label className="ss-label" style={{ gridColumn: '1 / -1', margin: 0 }}>Who took it
              <select className="ss-input" value={f.mentorId} onChange={set('mentorId')}>
                <option value="">Pick a mentor</option>
                {mentors.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </label>
          )}
          <label className="ss-label" style={{ margin: 0 }}>Date<input type="date" className="ss-input" max={istDate()} value={f.date} onChange={set('date')} /></label>
          <label className="ss-label" style={{ margin: 0 }}>Start time (IST)<input type="time" className="ss-input" value={f.time} onChange={set('time')} /></label>
          {mock && <label className="ss-label" style={{ margin: 0 }}>Company<input className="ss-input" value={f.company} onChange={set('company')} /></label>}
          {mock && <label className="ss-label" style={{ margin: 0 }}>Role (optional)<input className="ss-input" value={f.role} onChange={set('role')} /></label>}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <button className="ss-btn" style={{ flex: 1 }} disabled={busy || !ready} onClick={save}>{busy ? 'Saving…' : 'Log session'}</button>
          <button className="ss-btn ss-btn-ghost" disabled={busy} onClick={onClose}>Back</button>
        </div>
      </div>
    </div>
  )
}
