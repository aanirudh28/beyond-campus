'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  addDays, fmtDateLabel, fmtTime, fmtWhen, istDate, mondayOf, sessionEnded, SESSIONS_URL,
  SESSION_TYPES, doneTypes, typeInfo,
  type Booking, type Mentor, type Slot,
} from '@/lib/sessions-shared'
import { SESSIONS_CSS, Avatar, StatusPill, Toast, Empty, TypeTag } from '@/app/components/sessions/ui'

type PortalData = { isAdmin: boolean; mentor: Mentor | null; week: string; slots: Slot[]; bookings: Booking[] }
type Flash = (msg: string, kind?: 'ok' | 'err') => void
type Post = (url: string, payload: Record<string, unknown>) => Promise<Record<string, unknown> | null>

export default function MentorPortal() {
  const [data, setData] = useState<PortalData | null>(null)
  const [denied, setDenied] = useState<string | null>(null)
  const [tab, setTab] = useState<'week' | 'bookings' | 'team' | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null)

  const flash: Flash = (msg, kind = 'ok') => {
    setToast({ msg, kind })
    setTimeout(() => setToast(null), 4000)
  }

  const load = useCallback(async (week?: string) => {
    const res = await fetch(`/api/mentor${week ? `?week=${week}` : ''}`, { cache: 'no-store' })
    if (res.status === 401) { window.location.href = '/login?next=/mentor'; return }
    const json = await res.json().catch(() => ({}))
    if (res.status === 403) { setDenied(json.email || ''); return }
    if (!res.ok) { flash('Could not load. Please refresh.', 'err'); return }
    setData(json)
    setTab(t => t ?? (json.mentor ? 'week' : 'team'))
  }, [])

  useEffect(() => { load() }, [load])

  const post: Post = async (url, payload) => {
    setBusy(true)
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) { flash(json.error || 'Something went wrong.', 'err'); return null }
      return json
    } finally {
      setBusy(false)
    }
  }

  const pendingNotes = (data?.bookings || []).filter(b => b.status === 'booked' && sessionEnded(b)).length

  return (
    <main className="ss-page">
      <style>{SESSIONS_CSS}</style>
      <div className="ss-wrap">
        <div className="ss-top">
          <Link href="/" className="ss-back">← Beyond Campus</Link>
          {data?.mentor && <span className="ss-muted" style={{ fontSize: 13 }}>Signed in as {data.mentor.name}</span>}
        </div>

        <div className="ss-eyebrow">Mentor portal</div>
        <h1 className="ss-h1">Your <em>1:1 sessions</em></h1>
        <p className="ss-sub">Publish the times you&apos;re free this week. Cohort members book them, and you both get an email with the details.</p>

        {denied !== null && (
          <div className="ss-card ss-glow" style={{ maxWidth: 560 }}>
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>You&apos;re not set up as a mentor yet</div>
            <p className="ss-muted" style={{ fontSize: 14, lineHeight: 1.7, margin: 0 }}>
              You&apos;re signed in as <b style={{ color: 'white' }}>{denied}</b>. Ask Anirudh or Sanya to add this email as a mentor, then refresh this page.
            </p>
          </div>
        )}

        {data && tab && (
          <>
            <div className="ss-tabs">
              {data.mentor && <button className={`ss-tab${tab === 'week' ? ' on' : ''}`} onClick={() => setTab('week')}>My week</button>}
              {data.mentor && (
                <button className={`ss-tab${tab === 'bookings' ? ' on' : ''}`} onClick={() => setTab('bookings')}>
                  Bookings{pendingNotes > 0 && <span className="ss-pill" style={{ marginLeft: 7, background: '#7B61FF', color: 'white' }}>{pendingNotes}</span>}
                </button>
              )}
              {data.isAdmin && <button className={`ss-tab${tab === 'team' ? ' on' : ''}`} onClick={() => setTab('team')}>Team</button>}
            </div>

            {tab === 'week' && data.mentor && <WeekTab data={data} mentor={data.mentor} load={load} post={post} busy={busy} flash={flash} />}
            {tab === 'bookings' && data.mentor && <BookingsTab data={data} load={load} post={post} busy={busy} flash={flash} />}
            {tab === 'team' && data.isAdmin && <TeamTab post={post} busy={busy} flash={flash} onMentorsChanged={() => load(data.week)} />}
          </>
        )}
      </div>
      {toast && <Toast msg={toast.msg} kind={toast.kind} />}
    </main>
  )
}

/* ─────────────────────────── My week ─────────────────────────── */

function WeekTab({ data, mentor, load, post, busy, flash }: {
  data: PortalData; mentor: Mentor; load: (w?: string) => Promise<void>; post: Post; busy: boolean; flash: Flash
}) {
  const week = data.week
  const today = istDate()
  const dates = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const [pickedDays, setPickedDays] = useState<string[]>([])
  const [times, setTimes] = useState<string[]>([])
  const [timeInput, setTimeInput] = useState('19:00')
  const [meet, setMeet] = useState(mentor.meet_link || '')

  const bookingBySlot = useMemo(() => {
    const map = new Map<string, Booking>()
    for (const b of data.bookings) if (b.status !== 'cancelled') map.set(b.slot_id, b)
    return map
  }, [data.bookings])

  const go = (w: string) => { setPickedDays([]); load(w) }
  const toggleDay = (d: string) => setPickedDays(p => p.includes(d) ? p.filter(x => x !== d) : [...p, d])
  const addTime = () => { if (timeInput && !times.includes(timeInput)) setTimes(t => [...t, timeInput].sort()) }

  const add = async () => {
    const allTimes = times.length ? times : timeInput ? [timeInput] : []
    if (!pickedDays.length || !allTimes.length) { flash('Pick at least one day and a time.', 'err'); return }
    const res = await post('/api/mentor', { action: 'add_slots', dates: pickedDays, times: allTimes })
    if (res) {
      const skipped = Number(res.skipped) || 0
      flash(`Added ${res.added} slot${res.added === 1 ? '' : 's'}${skipped ? ` (${skipped} skipped: in the past or overlapping another slot)` : ''}.`)
      setPickedDays([]); setTimes([])
      load(week)
    }
  }

  const copyLast = async () => {
    const res = await post('/api/mentor', { action: 'copy_week', week })
    if (res) { flash(res.added ? `Copied ${res.added} slot${res.added === 1 ? '' : 's'} from last week.` : 'Nothing new to copy from last week.'); load(week) }
  }

  const remove = async (s: Slot) => {
    if (await post('/api/mentor', { action: 'remove_slot', slotId: s.id })) { flash('Slot removed.'); load(week) }
  }

  const saveMeet = async () => {
    if (await post('/api/mentor', { action: 'update_profile', meetLink: meet })) { flash('Meeting link saved.'); load(week) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ss-card" style={!mentor.meet_link ? { borderColor: 'rgba(245,158,11,0.45)' } : undefined}>
        <label className="ss-label" htmlFor="meet">Your meeting link {!mentor.meet_link && <span style={{ color: '#fcd34d' }}>· add this so mentees can join</span>}</label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input id="meet" className="ss-input" style={{ flex: '1 1 260px' }} value={meet} onChange={e => setMeet(e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" />
          <button className="ss-btn ss-btn-ghost" disabled={busy || meet === (mentor.meet_link || '')} onClick={saveMeet}>Save</button>
        </div>
      </div>

      <div className="ss-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => go(addDays(week, -7))} aria-label="Previous week">←</button>
            <div style={{ fontWeight: 700, fontSize: 15, minWidth: 150, textAlign: 'center' }}>{fmtDateLabel(week)} – {fmtDateLabel(addDays(week, 6))}</div>
            <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => go(addDays(week, 7))} aria-label="Next week">→</button>
            {week !== mondayOf(today) && <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => go(mondayOf(today))}>This week</button>}
          </div>
          <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={copyLast}>⧉ Copy last week&apos;s slots</button>
        </div>

        <div className="ss-label">1. Pick days</div>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 16 }}>
          {dates.map(d => (
            <button key={d} className={`ss-chip${pickedDays.includes(d) ? ' on' : ''}`} disabled={d < today} onClick={() => toggleDay(d)}>{fmtDateLabel(d)}</button>
          ))}
        </div>

        <div className="ss-label">2. Add start times (IST)</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
          <input type="time" className="ss-input" style={{ width: 130, colorScheme: 'dark' }} value={timeInput} onChange={e => setTimeInput(e.target.value)} step={900} />
          <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={addTime}>+ Add time</button>
          {times.map(t => (
            <button key={t} className="ss-chip on" onClick={() => setTimes(ts => ts.filter(x => x !== t))} title="Remove">
              {fmtTime(`2026-01-01T${t}:00+05:30`)} ✕
            </button>
          ))}
        </div>

        <div className="ss-muted" style={{ fontSize: 12.5, marginBottom: 16, lineHeight: 1.6 }}>
          Every slot is 30 minutes. Keep start times at least 30 min apart (e.g. 7:00, 7:30, 8:00). Overlapping times are skipped.
        </div>

        <button className="ss-btn" disabled={busy || !pickedDays.length} onClick={add}>
          Add {pickedDays.length ? pickedDays.length * Math.max(times.length, 1) : ''} slot{pickedDays.length * Math.max(times.length, 1) === 1 ? '' : 's'}
        </button>
      </div>

      <div className="ss-grid-days">
        {dates.map(d => {
          const daySlots = data.slots.filter(s => istDate(s.starts_at) === d)
          return (
            <div key={d} className="ss-card" style={{ padding: 14, opacity: d < today ? 0.5 : 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, color: d === today ? '#93BBFF' : 'rgba(255,255,255,0.8)' }}>{d === today ? 'Today' : fmtDateLabel(d)}</div>
              {daySlots.length === 0 && <div className="ss-muted" style={{ fontSize: 12 }}>No slots</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {daySlots.map(s => {
                  const b = bookingBySlot.get(s.id)
                  return (
                    <div key={s.id} style={{ padding: '8px 10px', borderRadius: 11, background: s.status === 'booked' ? 'rgba(79,124,255,0.14)' : 'rgba(255,255,255,0.04)', border: `1px solid ${s.status === 'booked' ? 'rgba(123,140,255,0.4)' : 'rgba(255,255,255,0.07)'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>{fmtTime(s.starts_at)}</span>
                        {s.status === 'open' && new Date(s.starts_at).getTime() > Date.now()
                          ? <button onClick={() => remove(s)} disabled={busy} title="Remove slot" style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontSize: 13, padding: 0 }}>✕</button>
                          : <StatusPill status={b?.status || s.status} />}
                      </div>
                      {b && <div className="ss-muted" style={{ fontSize: 11.5, marginTop: 2 }}>{typeInfo(b.session_type).icon} {b.mentee_name || b.mentee_email}</div>}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─────────────────────────── Bookings ─────────────────────────── */

function BookingsTab({ data, load, post, busy, flash }: {
  data: PortalData; load: (w?: string) => Promise<void>; post: Post; busy: boolean; flash: Flash
}) {
  const [notes, setNotes] = useState<Record<string, string>>({})
  const start = (b: Booking) => (b.mentor_slots ? new Date(b.mentor_slots.starts_at).getTime() : 0)
  const upcoming = data.bookings.filter(b => b.status === 'booked' && !sessionEnded(b)).sort((a, b) => start(a) - start(b))
  const past = data.bookings.filter(b => b.status !== 'cancelled' && !(b.status === 'booked' && !sessionEnded(b))).sort((a, b) => start(b) - start(a))

  const refresh = () => load(data.week)

  const cancel = async (b: Booking) => {
    if (!confirm(`Cancel ${b.mentee_name || b.mentee_email}'s session? They'll get an email asking them to rebook.`)) return
    if (await post('/api/mentor', { action: 'cancel_booking', bookingId: b.id })) { flash('Session cancelled and mentee notified.'); refresh() }
  }

  const save = async (b: Booking, extra: Record<string, unknown>, msg: string) => {
    if (await post('/api/mentor', { action: 'update_booking', bookingId: b.id, ...extra })) { flash(msg); refresh() }
  }

  const menteeHead = (b: Booking) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <Avatar name={b.mentee_name || b.mentee_email} size={38} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{b.mentee_name || b.mentee_email}</div>
        <div className="ss-muted" style={{ fontSize: 12.5 }}>{b.mentor_slots && fmtWhen(b.mentor_slots.starts_at)} · {b.mentee_email}</div>
      </div>
      <TypeTag type={b.session_type} />
      <StatusPill status={b.status === 'booked' && sessionEnded(b) ? 'pending' : b.status} />
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
      <section>
        <h2 className="ss-h2">Upcoming</h2>
        {upcoming.length === 0 ? <Empty>No upcoming bookings yet.</Empty> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {upcoming.map(b => (
              <div key={b.id} className="ss-card ss-glow">
                {menteeHead(b)}
                <InterviewBox b={b} />
                {b.topic && <div style={{ marginTop: 14, fontSize: 14, lineHeight: 1.7, color: 'rgba(255,255,255,0.82)', whiteSpace: 'pre-wrap' }}>{b.topic}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                  {b.resume_link && <a href={b.resume_link} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Open resume ↗</a>}
                  {b.interviewer_linkedin && <a href={b.interviewer_linkedin} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Interviewer&apos;s LinkedIn ↗</a>}
                  {b.jd_link && <a href={b.jd_link} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Job description ↗</a>}
                  <button className="ss-btn ss-btn-danger ss-btn-sm" disabled={busy} onClick={() => cancel(b)}>Cancel session</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="ss-h2">Past sessions · add action items</h2>
        {past.length === 0 ? <Empty>Finished sessions show up here so you can leave next steps for your mentee.</Empty> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {past.map(b => {
              const value = notes[b.id] ?? b.action_items ?? ''
              return (
                <div key={b.id} className="ss-card" style={b.status === 'booked' ? { borderColor: 'rgba(123,97,255,0.5)' } : undefined}>
                  {menteeHead(b)}
                  {(b.company || b.topic) && (
                    <div className="ss-muted" style={{ fontSize: 13, marginTop: 10, lineHeight: 1.6 }}>
                      {b.company && `${b.role} @ ${b.company}`}{b.company && b.topic ? ' · ' : ''}{b.topic}
                    </div>
                  )}
                  {b.status !== 'no_show' && (
                    <>
                      <label className="ss-label" style={{ marginTop: 14 }}>Action items for {b.mentee_name?.split(' ')[0] || 'your mentee'}</label>
                      <textarea className="ss-input" rows={3} value={value} onChange={e => setNotes(n => ({ ...n, [b.id]: e.target.value }))}
                        placeholder={'1. Rewrite the resume summary for consulting\n2. Send 20 cold emails to boutique firms\n3. Book next session after 2 weeks'} style={{ resize: 'vertical' }} />
                    </>
                  )}
                  <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                    {b.status !== 'no_show' && (
                      <button className="ss-btn ss-btn-sm" disabled={busy || !value.trim() || value === (b.action_items || '')}
                        onClick={() => save(b, { actionItems: value, notify: true }, 'Saved and emailed to your mentee.')}>
                        Save & email mentee
                      </button>
                    )}
                    {b.status === 'booked' && (
                      <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => save(b, { status: 'no_show' }, 'Marked as no-show.')}>Didn&apos;t show up</button>
                    )}
                    {b.status === 'no_show' && (
                      <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => save(b, { status: 'completed' }, 'Marked as done.')}>Actually, they attended</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function InterviewBox({ b }: { b: Booking }) {
  if (b.session_type !== 'mock' || !b.company) return null
  return (
    <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 14, background: 'rgba(79,124,255,0.07)', border: '1px solid rgba(123,140,255,0.25)' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#A5B8FF', marginBottom: 4 }}>Real interview</div>
      <div style={{ fontSize: 15, fontWeight: 700 }}>{b.role} @ {b.company}</div>
    </div>
  )
}

/* ─────────────────────────── Team (founders) ─────────────────────────── */

type Member = { email: string; name: string | null; cohort: string | null; created_at: string }
type TeamBooking = Pick<Booking, 'id' | 'mentor_id' | 'mentee_email' | 'mentee_name' | 'session_type' | 'company' | 'role' | 'interviewer_linkedin' | 'jd_link' | 'status' | 'created_at' | 'mentor_slots'>
type TeamData = { mentors: Mentor[]; members: Member[]; openSlots: Slot[]; bookings: TeamBooking[]; loadedAt: number }
const EMPTY_FORM = { id: '', name: '', email: '', title: '', photoUrl: '', meetLink: '' }

function TeamTab({ post, busy, flash, onMentorsChanged }: { post: Post; busy: boolean; flash: Flash; onMentorsChanged: () => void }) {
  const [team, setTeam] = useState<TeamData | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [bulk, setBulk] = useState('')
  const [cohort, setCohort] = useState('')
  const [search, setSearch] = useState('')

  const [reloadKey, setReloadKey] = useState(0)
  const load = () => setReloadKey(k => k + 1)
  useEffect(() => {
    let alive = true
    fetch('/api/mentor/team', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(json => { if (alive && json) setTeam({ ...json, loadedAt: Date.now() }) })
    return () => { alive = false }
  }, [reloadKey])

  const whatsapp = useMemo(() => {
    if (!team) return ''
    const weekEnd = team.loadedAt + 7 * 86_400_000
    const lines: string[] = ['Hi everyone 👋', '', '1:1 mentor slots for this week are live:']
    for (const m of team.mentors.filter(x => x.active)) {
      const slots = team.openSlots.filter(s => s.mentor_id === m.id && new Date(s.starts_at).getTime() < weekEnd)
      if (!slots.length) continue
      lines.push('', `*${m.name}*${m.title ? ` (${m.title})` : ''}`)
      for (const s of slots) lines.push(`• ${fmtWhen(s.starts_at)}`)
    }
    if (lines.length === 3) return ''
    lines.push('', `Book here 👉 ${SESSIONS_URL}`, 'Log in with the email you enrolled with. One upcoming session at a time, and please cancel 12h+ before if you can’t make it.')
    return lines.join('\n')
  }, [team])

  const copyWhatsapp = async () => {
    try { await navigator.clipboard.writeText(whatsapp); flash('Copied! Paste it in the WhatsApp group.') } catch { flash('Copy failed. Select the text and copy it manually.', 'err') }
  }

  const saveMentor = async () => {
    if (await post('/api/mentor/team', { action: 'save_mentor', ...form, id: form.id || undefined })) {
      flash(form.id ? 'Mentor updated.' : `${form.name} added. Ask them to log in at beyond-campus.in/mentor with ${form.email}.`)
      setForm(EMPTY_FORM); load(); onMentorsChanged()
    }
  }

  const toggleMentor = async (m: Mentor) => {
    if (m.active && !confirm(`Remove ${m.name} as a mentor? Their open slots will be hidden. You can re-activate them anytime.`)) return
    if (await post('/api/mentor/team', { action: 'set_mentor_active', id: m.id, active: !m.active })) { load(); onMentorsChanged() }
  }

  const addMembers = async () => {
    const res = await post('/api/mentor/team', { action: 'add_members', text: bulk, cohort })
    if (res) { flash(`Added ${res.added} member${res.added === 1 ? '' : 's'}.`); setBulk(''); load() }
  }

  const removeMember = async (email: string) => {
    if (!confirm(`Remove ${email} from cohort members? They won't be able to book new sessions.`)) return
    if (await post('/api/mentor/team', { action: 'remove_member', email })) load()
  }

  if (!team) return <div className="ss-muted" style={{ fontSize: 14 }}>Loading team…</div>

  const mentorName = new Map(team.mentors.map(m => [m.id, m.name]))
  const interviews = team.bookings.filter(b => b.session_type === 'mock' && b.company && b.status !== 'no_show')
  const progressOf = (email: string) => doneTypes(team.bookings.filter(b => b.mentee_email === email)).size
  const downloadCsv = () => {
    const q = (v: string | null | undefined) => `"${(v || '').replace(/"/g, '""')}"`
    const lines = [['Mentee', 'Email', 'Company', 'Role', 'Interviewer LinkedIn', 'JD', 'Mock date', 'Mentor'].join(',')]
    for (const b of interviews) {
      lines.push([b.mentee_name, b.mentee_email, b.company, b.role, b.interviewer_linkedin, b.jd_link,
        b.mentor_slots ? istDate(b.mentor_slots.starts_at) : '', mentorName.get(b.mentor_id)].map(q).join(','))
    }
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url; a.download = `interview-calls-${istDate()}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const shownMembers = team.members.filter(m => !search || `${m.email} ${m.name || ''} ${m.cohort || ''}`.toLowerCase().includes(search.toLowerCase()))
  const field = (key: keyof typeof EMPTY_FORM, label: string, placeholder: string) => (
    <div>
      <label className="ss-label">{label}</label>
      <input className="ss-input" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder={placeholder} />
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
      <section>
        <h2 className="ss-h2">WhatsApp announcement</h2>
        <div className="ss-card ss-glow">
          {whatsapp ? (
            <>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13.5, lineHeight: 1.65, color: 'rgba(255,255,255,0.85)', margin: '0 0 14px', maxHeight: 280, overflowY: 'auto' }}>{whatsapp}</pre>
              <button className="ss-btn" onClick={copyWhatsapp}>Copy WhatsApp message</button>
            </>
          ) : <div className="ss-muted" style={{ fontSize: 14 }}>No open slots in the next 7 days yet. Once mentors add slots, the message builds itself here.</div>}
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
          <h2 className="ss-h2" style={{ margin: 0 }}>Interview calls ({interviews.length})</h2>
          {interviews.length > 0 && <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={downloadCsv}>Download CSV</button>}
        </div>
        {interviews.length === 0 ? (
          <Empty>Every time a mentee books a mock interview, the company and role they got a call from land here automatically.</Empty>
        ) : (
          <div className="ss-card" style={{ padding: 6, maxHeight: 420, overflowY: 'auto' }}>
            {interviews.map(b => (
              <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px', borderBottom: '1px solid rgba(255,255,255,0.05)', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{b.company} <span className="ss-muted" style={{ fontWeight: 500 }}>· {b.role}</span></div>
                  <div className="ss-muted" style={{ fontSize: 12 }}>
                    {b.mentee_name || b.mentee_email}{b.mentor_slots ? ` · mock on ${fmtWhen(b.mentor_slots.starts_at)}` : ''} · with {mentorName.get(b.mentor_id)?.split(' ')[0] || '—'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 12.5 }}>
                  {b.interviewer_linkedin && <a href={b.interviewer_linkedin} target="_blank" rel="noopener noreferrer" style={{ color: '#93BBFF' }}>Interviewer</a>}
                  {b.jd_link && <a href={b.jd_link} target="_blank" rel="noopener noreferrer" style={{ color: '#93BBFF' }}>JD</a>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="ss-h2">Mentors ({team.mentors.filter(m => m.active).length} active)</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
          {team.mentors.map(m => (
            <div key={m.id} className="ss-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', opacity: m.active ? 1 : 0.5 }}>
              <Avatar name={m.name} photo={m.photo_url} size={42} />
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{m.name} {!m.active && <span className="ss-muted" style={{ fontSize: 12 }}>(removed)</span>}</div>
                <div className="ss-muted" style={{ fontSize: 12.5 }}>{m.email}{m.title ? ` · ${m.title}` : ''}</div>
                {!m.meet_link && m.active && <div style={{ fontSize: 12, color: '#fcd34d', marginTop: 2 }}>No meeting link yet</div>}
              </div>
              <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => setForm({ id: m.id, name: m.name, email: m.email, title: m.title || '', photoUrl: m.photo_url || '', meetLink: m.meet_link || '' })}>Edit</button>
              <button className={`ss-btn ss-btn-sm ${m.active ? 'ss-btn-danger' : 'ss-btn-ghost'}`} disabled={busy} onClick={() => toggleMentor(m)}>{m.active ? 'Remove' : 'Re-activate'}</button>
            </div>
          ))}
          {team.mentors.length === 0 && <Empty>No mentors yet. Add yourself first so you can publish slots.</Empty>}
        </div>

        <div className="ss-card">
          <div style={{ fontWeight: 700, marginBottom: 14 }}>{form.id ? `Edit ${form.name}` : 'Add a mentor'}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 14 }}>
            {field('name', 'Name *', 'Aditya')}
            {field('email', 'Login email *', 'aditya@gmail.com')}
            {field('title', 'Title', 'BCG PPO · IIM Ahmedabad')}
            {field('meetLink', 'Meeting link', 'https://meet.google.com/…')}
            {field('photoUrl', 'Photo URL', '/mentors/aditya.webp')}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="ss-btn" disabled={busy || !form.name || !form.email} onClick={saveMentor}>{form.id ? 'Save changes' : 'Add mentor'}</button>
            {form.id && <button className="ss-btn ss-btn-ghost" onClick={() => setForm(EMPTY_FORM)}>Cancel</button>}
          </div>
          <p className="ss-muted" style={{ fontSize: 12, margin: '12px 0 0', lineHeight: 1.6 }}>
            Site photos you can reuse: /founders/anirudh.png, /founders/sanya.png, /mentors/aditya.webp, /results/aman.webp, /mentors/reesa.webp, /mentors/suhani.webp
          </p>
        </div>
      </section>

      <section>
        <h2 className="ss-h2">Cohort members ({team.members.length})</h2>
        <div className="ss-card" style={{ marginBottom: 14 }}>
          <label className="ss-label">Paste emails, one per line. Add a name after a comma if you like.</label>
          <textarea className="ss-input" rows={4} value={bulk} onChange={e => setBulk(e.target.value)} placeholder={'riya@gmail.com, Riya Sharma\nkaran.m@gmail.com'} style={{ resize: 'vertical', marginBottom: 12 }} />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input className="ss-input" style={{ flex: '1 1 200px' }} value={cohort} onChange={e => setCohort(e.target.value)} placeholder="Cohort label, e.g. Cohort 3" />
            <button className="ss-btn" disabled={busy || !bulk.trim()} onClick={addMembers}>Add members</button>
          </div>
        </div>
        {team.members.length > 0 && (
          <>
            <input className="ss-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search members…" style={{ marginBottom: 10 }} />
            <div className="ss-card" style={{ padding: 6, maxHeight: 420, overflowY: 'auto' }}>
              {shownMembers.map(m => (
                <div key={m.email} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name || m.email}</div>
                    <div className="ss-muted" style={{ fontSize: 12 }}>{m.name ? m.email : ''}{m.cohort ? `${m.name ? ' · ' : ''}${m.cohort}` : ''}</div>
                  </div>
                  <span title="Curriculum 1:1s completed" style={{ fontSize: 12, fontWeight: 700, color: progressOf(m.email) ? '#6ee7b7' : 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap' }}>
                    {progressOf(m.email)}/{SESSION_TYPES.length} 1:1s
                  </span>
                  <button onClick={() => removeMember(m.email)} disabled={busy} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontSize: 13 }}>Remove</button>
                </div>
              ))}
              {shownMembers.length === 0 && <div className="ss-muted" style={{ padding: 12, fontSize: 13 }}>No matches.</div>}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
