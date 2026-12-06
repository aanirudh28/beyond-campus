'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ENROLL_FORM_URL } from '@/lib/enroll'
import {
  fmtTime, fmtWhen, istDate, fmtDateLabel, sessionEnded, MENTEE_CANCEL_CUTOFF_HOURS,
  type Booking, type Slot,
} from '@/lib/sessions-shared'
import { SESSIONS_CSS, Avatar, StatusPill, Toast, Empty } from '@/app/components/sessions/ui'

type MentorLite = { id: string; name: string; title: string | null; photo_url: string | null }
type MyBooking = Booking & { mentor: (Omit<MentorLite, 'id'> & { meet_link: string | null }) | null }
type Data =
  | { member: false; email: string }
  | { member: true; email: string; mentors: MentorLite[]; slots: Slot[]; bookings: MyBooking[] }

export default function SessionsPage() {
  const [data, setData] = useState<Data | null>(null)
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState<string>('all')
  const [picked, setPicked] = useState<Slot | null>(null)
  const [topic, setTopic] = useState('')
  const [resume, setResume] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null)

  const flash = (msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind })
    setTimeout(() => setToast(null), 4000)
  }

  const load = useCallback(async () => {
    const res = await fetch('/api/sessions', { cache: 'no-store' })
    if (res.status === 401) { window.location.href = '/login?next=/sessions'; return }
    if (!res.ok) { setLoadError('Could not load sessions. Please refresh.'); return }
    setData(await res.json())
  }, [])

  useEffect(() => { load() }, [load])

  const post = async (payload: Record<string, unknown>) => {
    setBusy(true)
    try {
      const res = await fetch('/api/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) { flash(json.error || 'Something went wrong.', 'err'); return false }
      return true
    } finally {
      setBusy(false)
      load()
    }
  }

  const member = data?.member ? data : null
  const mentorById = useMemo(() => new Map((member?.mentors || []).map(m => [m.id, m])), [member])
  const upcoming = member?.bookings.find(b => b.status === 'booked' && !sessionEnded(b)) || null
  const past = (member?.bookings || []).filter(b => b !== upcoming && b.status !== 'cancelled')

  const days = useMemo(() => {
    const slots = (member?.slots || []).filter(s => filter === 'all' || s.mentor_id === filter)
    const map = new Map<string, Slot[]>()
    for (const s of slots) {
      const d = istDate(s.starts_at)
      map.set(d, [...(map.get(d) || []), s])
    }
    return [...map.entries()]
  }, [member, filter])

  const book = async () => {
    if (!picked) return
    if (topic.trim().length < 5) { flash('Tell your mentor what you want help with.', 'err'); return }
    const ok = await post({ action: 'book', slotId: picked.id, topic, resumeLink: resume })
    if (ok) {
      setPicked(null); setTopic(''); setResume('')
      flash('Booked! Check your email for the details.')
    }
  }

  const cancel = async (b: MyBooking) => {
    if (!confirm('Cancel this session? The slot will open up for others.')) return
    if (await post({ action: 'cancel', bookingId: b.id })) flash('Session cancelled.')
  }

  return (
    <main className="ss-page">
      <style>{SESSIONS_CSS}</style>
      <div className="ss-wrap">
        <div className="ss-top">
          <Link href="/" className="ss-back">← Beyond Campus</Link>
          <Link href="/dashboard" className="ss-back" style={{ color: 'rgba(255,255,255,0.5)' }}>Dashboard</Link>
        </div>

        <div className="ss-eyebrow">1:1 sessions</div>
        <h1 className="ss-h1">Book time with <em>your mentor</em></h1>
        <p className="ss-sub">
          Pick any open slot below. You can hold one upcoming session at a time. Once it&apos;s done, book your next one.
        </p>

        {loadError && <Empty>{loadError}</Empty>}
        {!data && !loadError && <div className="ss-muted" style={{ fontSize: 14 }}>Loading slots…</div>}

        {data && !data.member && (
          <div className="ss-card ss-glow" style={{ maxWidth: 560 }}>
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>This space is for cohort members</div>
            <p className="ss-muted" style={{ fontSize: 14, lineHeight: 1.7, margin: '0 0 18px' }}>
              You&apos;re signed in as <b style={{ color: 'white' }}>{data.email}</b>, which isn&apos;t on a cohort list.
              If you&apos;ve enrolled, message us on WhatsApp with this email and we&apos;ll add you.
              Signed up with a different email? Log out and use that one.
            </p>
            <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="ss-btn">Join a cohort →</a>
          </div>
        )}

        {member && (
          <>
            {upcoming && (
              <section style={{ marginBottom: 36 }}>
                <h2 className="ss-h2">Your next session</h2>
                <div className="ss-card ss-glow" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Avatar name={upcoming.mentor?.name || 'Mentor'} photo={upcoming.mentor?.photo_url} size={58} />
                  <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: 22 }}>{upcoming.mentor?.name}</div>
                    <div style={{ fontSize: 14, color: '#B9C8FF', fontWeight: 600, marginTop: 3 }}>
                      {upcoming.mentor_slots && `${fmtWhen(upcoming.mentor_slots.starts_at)} IST · ${upcoming.mentor_slots.duration_min} min`}
                    </div>
                    <div className="ss-muted" style={{ fontSize: 13, marginTop: 6, lineHeight: 1.6 }}>Topic: {upcoming.topic}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {upcoming.mentor?.meet_link
                      ? <a href={upcoming.mentor.meet_link} target="_blank" rel="noopener noreferrer" className="ss-btn">Join call →</a>
                      : <span className="ss-muted" style={{ fontSize: 13 }}>Join link will be shared by your mentor</span>}
                    {upcoming.mentor_slots && (new Date(upcoming.mentor_slots.starts_at).getTime() - Date.now()) / 3_600_000 >= MENTEE_CANCEL_CUTOFF_HOURS
                      ? <button className="ss-btn ss-btn-ghost" disabled={busy} onClick={() => cancel(upcoming)}>Cancel</button>
                      : <span className="ss-muted" style={{ fontSize: 12, alignSelf: 'center' }}>Too late to cancel online</span>}
                  </div>
                </div>
              </section>
            )}

            <section style={{ marginBottom: 40 }}>
              <h2 className="ss-h2">Open slots</h2>
              {member.mentors.length > 1 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
                  <button className={`ss-chip${filter === 'all' ? ' on' : ''}`} onClick={() => setFilter('all')}>All mentors</button>
                  {member.mentors.map(m => (
                    <button key={m.id} className={`ss-chip${filter === m.id ? ' on' : ''}`} onClick={() => setFilter(m.id)} style={{ paddingLeft: 6 }}>
                      <Avatar name={m.name} photo={m.photo_url} size={24} /> {m.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              )}

              {upcoming && (
                <div className="ss-muted" style={{ fontSize: 13, marginBottom: 14 }}>
                  You can book your next slot after your upcoming session.
                </div>
              )}

              {days.length === 0 ? (
                <Empty>No open slots right now. Mentors add new ones every week. Keep an eye on the WhatsApp group.</Empty>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                  {days.map(([date, slots]) => (
                    <div key={date}>
                      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: 'rgba(255,255,255,0.85)' }}>
                        {date === istDate() ? 'Today' : fmtDateLabel(date)}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
                        {slots.map(s => {
                          const m = mentorById.get(s.mentor_id)
                          return (
                            <button key={s.id} disabled={!!upcoming || busy} onClick={() => setPicked(s)}
                              className="ss-card" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12, cursor: upcoming ? 'not-allowed' : 'pointer', opacity: upcoming ? 0.5 : 1, textAlign: 'left', font: 'inherit', color: 'white' }}>
                              <Avatar name={m?.name || '?'} photo={m?.photo_url} size={38} />
                              <span style={{ minWidth: 0 }}>
                                <span style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>{fmtTime(s.starts_at)}</span>
                                <span className="ss-muted" style={{ display: 'block', fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {m?.name.split(' ')[0]} · {s.duration_min} min
                                </span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {past.length > 0 && (
              <section>
                <h2 className="ss-h2">Past sessions & action items</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {past.map(b => (
                    <div key={b.id} className="ss-card">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <Avatar name={b.mentor?.name || 'Mentor'} photo={b.mentor?.photo_url} size={36} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 14.5 }}>{b.mentor?.name}</div>
                          <div className="ss-muted" style={{ fontSize: 12.5 }}>{b.mentor_slots && fmtWhen(b.mentor_slots.starts_at)} · {b.topic}</div>
                        </div>
                        <StatusPill status={b.status === 'booked' ? 'completed' : b.status} />
                      </div>
                      {b.action_items ? (
                        <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 14, background: 'linear-gradient(135deg, rgba(79,124,255,0.10), rgba(123,97,255,0.06))', border: '1px solid rgba(123,140,255,0.2)' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#A5B8FF', marginBottom: 6 }}>Your action items</div>
                          <div style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.7, color: 'rgba(255,255,255,0.85)' }}>{b.action_items}</div>
                        </div>
                      ) : b.status !== 'no_show' && (
                        <div className="ss-muted" style={{ fontSize: 12.5, marginTop: 10 }}>Your mentor will add action items here after the call.</div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {picked && (
        <div className="ss-modal-bg" onClick={() => !busy && setPicked(null)}>
          <div className="ss-card ss-glow ss-modal" onClick={e => e.stopPropagation()}>
            {(() => {
              const m = mentorById.get(picked.mentor_id)
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                  <Avatar name={m?.name || '?'} photo={m?.photo_url} size={52} />
                  <div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: 21 }}>{m?.name}</div>
                    <div style={{ fontSize: 13.5, color: '#B9C8FF', fontWeight: 600 }}>{fmtWhen(picked.starts_at)} IST · {picked.duration_min} min</div>
                  </div>
                </div>
              )
            })()}
            <label className="ss-label" htmlFor="topic">What do you want help with? *</label>
            <textarea id="topic" className="ss-input" rows={4} value={topic} onChange={e => setTopic(e.target.value)}
              placeholder="e.g. I've sent 60 cold emails to consulting firms with 2 replies. I want to fix my outreach and resume positioning." style={{ resize: 'vertical', marginBottom: 14 }} />
            <label className="ss-label" htmlFor="resume">Resume link <span className="ss-muted">(Google Drive, optional)</span></label>
            <input id="resume" className="ss-input" value={resume} onChange={e => setResume(e.target.value)} placeholder="https://drive.google.com/…" style={{ marginBottom: 20 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="ss-btn" style={{ flex: 1 }} disabled={busy} onClick={book}>{busy ? 'Booking…' : 'Confirm booking'}</button>
              <button className="ss-btn ss-btn-ghost" disabled={busy} onClick={() => setPicked(null)}>Back</button>
            </div>
            <p className="ss-muted" style={{ fontSize: 12, margin: '14px 0 0', lineHeight: 1.6 }}>
              You can cancel up to {MENTEE_CANCEL_CUTOFF_HOURS} hours before. The join link comes by email and shows on this page.
            </p>
          </div>
        </div>
      )}

      {toast && <Toast msg={toast.msg} kind={toast.kind} />}
    </main>
  )
}
