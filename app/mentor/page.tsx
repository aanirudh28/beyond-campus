'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  actionProgress, addDays, fmtDateLabel, fmtWhen, istDate, istToIso, isScoredType, hasBookingNotice, sessionEnded, BOOKING_NOTICE_HOURS, SESSIONS_URL, SLOT_MINUTES,
  type Booking, type Mentor, type Slot, type UrgentRequest,
} from '@/lib/sessions-shared'
import { SESSIONS_CSS, Avatar, StatusPill, Toast, Empty, TypeTag } from '@/app/components/sessions/ui'
import { ScoreInput } from '@/app/components/sessions/Scores'
import StudentsTab, { type TeamData, type Post, type Flash } from './StudentsTab'
import WeekTab from './WeekTab'
import RecordingsAdmin from './RecordingsAdmin'
import StudentPanel, { type OpenStudent, type StudentRef } from './StudentPanel'

type PortalData = { isAdmin: boolean; mentor: Mentor | null; week: string; slots: Slot[]; bookings: Booking[]; urgent?: UrgentRequest[] }

export default function MentorPortal() {
  const [data, setData] = useState<PortalData | null>(null)
  const [denied, setDenied] = useState<string | null>(null)
  const [tab, setTab] = useState<'week' | 'bookings' | 'students' | 'team' | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null)

  const [viewing, setViewing] = useState<{ student: StudentRef; list: StudentRef[] } | null>(null)
  const openStudent: OpenStudent = (student, list = []) => setViewing({ student, list })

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
    setTab(t => t ?? (json.mentor ? (json.urgent?.length ? 'bookings' : 'week') : 'students'))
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
          <Link href="/" className="ss-logo"><span className="ss-logo-mark">B</span>Beyond Campus</Link>
          {data?.mentor && <span className="ss-muted" style={{ fontSize: 13 }}>Signed in as {data.mentor.name}</span>}
        </div>

        <div className="ss-eyebrow">Mentor portal</div>
        <h1 className="ss-h1">Your <em>1:1 sessions</em></h1>
        <p className="ss-sub">Publish the times you&apos;re free this week. Cohort members book them, and you both get an email with the details.</p>

        {denied !== null && (
          <div className="ss-card ss-glow" style={{ maxWidth: 560 }}>
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>You&apos;re not set up as a mentor yet</div>
            <p className="ss-muted" style={{ fontSize: 14, lineHeight: 1.7, margin: 0 }}>
              You&apos;re signed in as <b style={{ color: '#121212' }}>{denied}</b>. Ask Anirudh or Sanya to add this email as a mentor, then refresh this page.
            </p>
          </div>
        )}

        {data && tab && (
          <>
            <div className="ss-tabs">
              {data.mentor && <button className={`ss-tab${tab === 'week' ? ' on' : ''}`} onClick={() => setTab('week')}>My week</button>}
              {data.mentor && (
                <button className={`ss-tab${tab === 'bookings' ? ' on' : ''}`} onClick={() => setTab('bookings')}>
                  Bookings{pendingNotes > 0 && <span className="ss-pill" style={{ marginLeft: 7, background: '#2B50E8', color: '#FFFFFF' }}>{pendingNotes}</span>}
                  {(data.urgent?.length || 0) > 0 && <span className="ss-pill" style={{ marginLeft: 7, background: '#B42318', color: '#FFFFFF' }}>⚡ {data.urgent!.length}</span>}
                </button>
              )}
              {(data.isAdmin || data.mentor) && <button className={`ss-tab${tab === 'students' ? ' on' : ''}`} onClick={() => setTab('students')}>{data.isAdmin ? 'Students' : 'My students'}</button>}
              {data.isAdmin && <button className={`ss-tab${tab === 'team' ? ' on' : ''}`} onClick={() => setTab('team')}>Team</button>}
            </div>

            {tab === 'week' && data.mentor && <WeekTab data={data} mentor={data.mentor} load={load} post={post} busy={busy} flash={flash} />}
            {tab === 'bookings' && data.mentor && <BookingsTab data={data} load={load} post={post} busy={busy} flash={flash} openStudent={openStudent} />}
            {tab === 'students' && (data.isAdmin || data.mentor) && <StudentsTab post={post} busy={busy} flash={flash} openStudent={openStudent} />}
            {tab === 'team' && data.isAdmin && <TeamTab post={post} busy={busy} flash={flash} onMentorsChanged={() => load(data.week)} />}
          </>
        )}
      </div>
      {viewing && <StudentPanel student={viewing.student} list={viewing.list} onOpen={openStudent} onClose={() => setViewing(null)} />}
      {toast && <Toast msg={toast.msg} kind={toast.kind} />}
    </main>
  )
}

/* ─────────────────────────── Bookings ─────────────────────────── */

function BookingsTab({ data, load, post, busy, flash, openStudent }: {
  data: PortalData; load: (w?: string) => Promise<void>; post: Post; busy: boolean; flash: Flash; openStudent: OpenStudent
}) {
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [offer, setOffer] = useState<OfferTarget | null>(null)
  const urgent = data.urgent || []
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

  const resolve = async (u: UrgentRequest) => {
    if (!confirm(`Mark ${u.name || u.email}'s request as handled? Do this if you sorted it out on WhatsApp.`)) return
    if (await post('/api/mentor', { action: 'resolve_urgent', urgentId: u.id })) { flash('Marked as handled.'); refresh() }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
      {offer && <OfferTimes target={offer} post={post} busy={busy} onClose={() => setOffer(null)}
        onDone={msg => { setOffer(null); flash(msg); refresh() }} />}

      {urgent.length > 0 && (
        <section>
          <h2 className="ss-h2">⚡ Urgent interview requests</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {urgent.map(u => {
              const who = u.name || u.email
              const when = [u.interview_date ? fmtDateLabel(u.interview_date) : null, u.interview_time].filter(Boolean).join(' · ')
              return (
                <div key={u.id} className="ss-card" style={{ borderColor: '#F5B4A8', background: '#FFF7F5' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <Avatar name={who} size={38} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{who}</div>
                      <div className="ss-muted" style={{ fontSize: 12.5 }}>{u.email} · asked {fmtWhen(u.created_at)}</div>
                    </div>
                    <span className="ss-pill" style={{ background: '#B42318', color: '#FFFFFF' }}>Interview {when || 'soon'}</span>
                  </div>
                  <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 14, background: '#FFFFFF', border: '1px solid #F1D5CF' }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{u.role} @ {u.company}</div>
                    <div className="ss-muted" style={{ fontSize: 13, marginTop: 4 }}>
                      Interviewer: <b style={{ color: '#121212' }}>{u.interviewer_name || '—'}</b> · Recruiter: <b style={{ color: '#121212' }}>{u.recruiter_name || '—'}</b>
                    </div>
                    {u.notes && <div style={{ fontSize: 14, lineHeight: 1.6, marginTop: 8, whiteSpace: 'pre-wrap' }}>{u.notes}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                    <button className="ss-btn ss-btn-sm" disabled={busy} onClick={() => setOffer({ kind: 'urgent', email: u.email, name: who, urgentId: u.id, hint: u.interview_date })}>
                      Open times for {who.split(' ')[0]}
                    </button>
                    <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => openStudent({ email: u.email, name: who })}>CV & notes</button>
                    {u.interviewer_linkedin && <a href={u.interviewer_linkedin} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Interviewer&apos;s LinkedIn ↗</a>}
                    {u.jd_link && <a href={u.jd_link} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Job description ↗</a>}
                    <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => resolve(u)}>Mark handled</button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="ss-h2">Upcoming</h2>
        {upcoming.length === 0 ? <Empty>No upcoming bookings yet.</Empty> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {upcoming.map(b => (
              <div key={b.id} className="ss-card ss-glow">
                {menteeHead(b)}
                <InterviewBox b={b} />
                {b.topic && <div style={{ marginTop: 14, fontSize: 14, lineHeight: 1.7, color: '#121212', whiteSpace: 'pre-wrap' }}>{b.topic}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                  <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => openStudent({ email: b.mentee_email, name: b.mentee_name || b.mentee_email })}>CV & notes</button>
                  {b.interviewer_linkedin && <a href={b.interviewer_linkedin} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Interviewer&apos;s LinkedIn ↗</a>}
                  {b.jd_link && <a href={b.jd_link} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Job description ↗</a>}
                  <button className="ss-btn ss-btn-sm" disabled={busy} onClick={() => setOffer({ kind: 'reschedule', email: b.mentee_email, name: b.mentee_name || b.mentee_email, bookingId: b.id, oldStartsAt: b.mentor_slots?.starts_at })}>Reschedule</button>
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
                <div key={b.id} className="ss-card" style={b.status === 'booked' ? { borderColor: '#2B50E8' } : undefined}>
                  {menteeHead(b)}
                  {(b.company || b.topic) && (
                    <div className="ss-muted" style={{ fontSize: 13, marginTop: 10, lineHeight: 1.6 }}>
                      {b.company && `${b.role ? `${b.role} @ ` : ''}${b.company}`}{b.company && b.topic ? ' · ' : ''}{b.topic}
                    </div>
                  )}
                  {b.status !== 'no_show' && (
                    <>
                      <label className="ss-label" style={{ marginTop: 14 }}>Action items for {b.mentee_name?.split(' ')[0] || 'your mentee'}</label>
                      <textarea className="ss-input" rows={3} value={value} onChange={e => setNotes(n => ({ ...n, [b.id]: e.target.value }))}
                        placeholder={'1. Rewrite the resume summary for consulting\n2. Send 20 cold emails to boutique firms\n3. Book next session after 2 weeks'} style={{ resize: 'vertical' }} />
                    </>
                  )}
                  {b.status !== 'no_show' && isScoredType(b.session_type) && (
                    <ScoreInput key={JSON.stringify(b.scores || {})} initial={b.scores} busy={busy}
                      onSave={scores => save(b, { scores }, 'Scores saved. Your student can see them now.')} />
                  )}
                  <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                    {b.status !== 'no_show' && (
                      <button className="ss-btn ss-btn-sm" disabled={busy || !value.trim() || value === (b.action_items || '')}
                        onClick={() => save(b, { actionItems: value, notify: true }, 'Saved and emailed to your mentee.')}>
                        Save & email mentee
                      </button>
                    )}
                    <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => openStudent({ email: b.mentee_email, name: b.mentee_name || b.mentee_email })}>CV & notes</button>
                    {b.action_items && (() => {
                      const p = actionProgress(b)
                      return p.total > 0 && (
                        <span className="ss-pill" style={p.done === p.total
                          ? { background: '#DDF3E6', color: '#0F7A55', border: '1px solid #9FD9BC', alignSelf: 'center' }
                          : { background: '#FFFFFF', color: '#57534B', border: '1px solid #E6E0D3', alignSelf: 'center' }}>
                          {p.done === p.total ? '✓ ' : ''}Student ticked {p.done}/{p.total}
                        </span>
                      )
                    })()}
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

/* ─────────── Open times for one student (reschedule / urgent) ─────────── */

type OfferTarget =
  | { kind: 'reschedule'; email: string; name: string; bookingId: string; oldStartsAt?: string }
  | { kind: 'urgent'; email: string; name: string; urgentId: string; hint?: string | null }

const TIME_OPTIONS = (() => {
  const out: string[] = []
  for (let m = 7 * 60; m < 24 * 60; m += SLOT_MINUTES) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
  return out
})()
const timeLabel = (hm: string) => {
  const [h, m] = hm.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

function OfferTimes({ target, post, busy, onClose, onDone }: {
  target: OfferTarget; post: Post; busy: boolean; onClose: () => void; onDone: (msg: string) => void
}) {
  const first = target.name.split(/[ @]/)[0]
  const today = istDate()
  const [rows, setRows] = useState<{ date: string; time: string }[]>([{ date: addDays(today, 1), time: '19:00' }])
  const [note, setNote] = useState('')
  const [useTimes, setUseTimes] = useState(true)

  const setRow = (i: number, k: 'date' | 'time', v: string) => setRows(r => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const times = useTimes ? rows.filter(r => r.date && r.time).map(r => istToIso(r.date, r.time)) : []
  // past dates can't be picked (min=today); a past time today is rejected by the server
  const past = rows.some(r => useTimes && r.date < today)

  const submit = async () => {
    if (past) return
    const res = await post('/api/mentor', {
      action: 'offer_slots', email: target.email, times, note,
      ...(target.kind === 'reschedule' ? { bookingId: target.bookingId } : { urgentId: target.urgentId }),
    })
    if (!res) return
    const skipped = Number(res.skipped) || 0
    onDone(target.kind === 'reschedule'
      ? `Rescheduled. ${first} got an email${times.length ? ' with your new times' : ' to pick a new slot'}.${skipped ? ` ${skipped} time${skipped === 1 ? '' : 's'} skipped (overlap).` : ''}`
      : `Times opened and ${first} has been emailed.${skipped ? ` ${skipped} skipped (overlap).` : ''}`)
  }

  return (
    <div className="ss-modal-bg" onClick={() => !busy && onClose()}>
      <div className="ss-card ss-glow ss-modal" onClick={e => e.stopPropagation()}>
        <div style={{ fontFamily: 'var(--display)', fontWeight: 800, letterSpacing: '-0.03em', fontSize: 22, marginBottom: 6 }}>
          {target.kind === 'reschedule' ? `Reschedule ${first}'s session` : `Open times for ${first}`}
        </div>
        <p className="ss-muted" style={{ fontSize: 13.5, lineHeight: 1.6, margin: '0 0 16px' }}>
          {target.kind === 'reschedule'
            ? <>Their session{target.oldStartsAt ? <> on <b style={{ color: '#121212' }}>{fmtWhen(target.oldStartsAt)}</b></> : ''} will be cancelled and they&apos;ll get an email to pick a new time.</>
            : <>Interview{target.hint ? <> on <b style={{ color: '#121212' }}>{fmtDateLabel(target.hint)}</b></> : ' coming up'}. Pick times that work for you before it.</>}
        </p>

        {target.kind === 'reschedule' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            <button type="button" className={`ss-chip${useTimes ? ' on' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => setUseTimes(true)}>
              🔒 Offer new times only {first} can book
            </button>
            <button type="button" className={`ss-chip${!useTimes ? ' on' : ''}`} style={{ justifyContent: 'flex-start' }} onClick={() => setUseTimes(false)}>
              Let {first} pick from my open slots
            </button>
          </div>
        )}

        {useTimes && (
          <>
            <div className="ss-label">Times (IST) · {SLOT_MINUTES} min each · only {first} will see these</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rows.map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="date" className="ss-input" style={{ flex: 1 }} min={today} value={r.date} onChange={e => setRow(i, 'date', e.target.value)} />
                  <select className="ss-input" style={{ flex: 1 }} value={r.time} onChange={e => setRow(i, 'time', e.target.value)}>
                    {TIME_OPTIONS.map(t => <option key={t} value={t}>{timeLabel(t)}</option>)}
                  </select>
                  {rows.length > 1 && (
                    <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" aria-label="Remove time" onClick={() => setRows(x => x.filter((_, j) => j !== i))}>✕</button>
                  )}
                </div>
              ))}
            </div>
            {rows.length < 6 && (
              <button type="button" onClick={() => setRows(x => [...x, { date: x[x.length - 1]?.date || addDays(today, 1), time: '20:00' }])}
                style={{ font: 'inherit', background: 'none', border: 'none', color: '#2B50E8', fontSize: 13, fontWeight: 700, cursor: 'pointer', padding: '8px 0 0' }}>
                + Add another time
              </button>
            )}
            {past && <div style={{ color: '#B42318', fontSize: 12.5, marginTop: 6 }}>One of these times is already in the past.</div>}
          </>
        )}

        <label className="ss-label" style={{ marginTop: 14 }}>Note to {first} <span className="ss-muted">(optional)</span></label>
        <textarea className="ss-input" rows={2} value={note} onChange={e => setNote(e.target.value)} style={{ resize: 'vertical' }}
          placeholder={target.kind === 'reschedule' ? 'e.g. Sorry, something came up at work. Any of these work?' : 'e.g. Let’s do a full mock. Bring the JD.'} />

        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <button className="ss-btn" style={{ flex: 1 }} disabled={busy || past || (useTimes && !times.length)} onClick={submit}>
            {busy ? 'Saving…' : target.kind === 'reschedule' ? (useTimes ? 'Reschedule & send times' : 'Cancel & ask them to rebook') : 'Open times & email them'}
          </button>
          <button className="ss-btn ss-btn-ghost" disabled={busy} onClick={onClose}>Back</button>
        </div>
      </div>
    </div>
  )
}

function InterviewBox({ b }: { b: Booking }) {
  if (b.session_type !== 'mock' || !b.company) return null
  return (
    <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 14, background: '#EEF2FF', border: '1px solid #C9D5FF' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#A5B8FF', marginBottom: 4 }}>Real interview</div>
      <div style={{ fontSize: 15, fontWeight: 700 }}>{b.role ? `${b.role} @ ` : ''}{b.company}</div>
      {(b.interviewer_name || b.recruiter_name) && (
        <div className="ss-muted" style={{ fontSize: 13, marginTop: 4 }}>
          {b.interviewer_name && <>Interviewer: <b style={{ color: '#121212' }}>{b.interviewer_name}</b></>}
          {b.interviewer_name && b.recruiter_name && ' · '}
          {b.recruiter_name && <>Recruiter: <b style={{ color: '#121212' }}>{b.recruiter_name}</b></>}
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────── Team (founders) ─────────────────────────── */

const EMPTY_FORM = { id: '', name: '', email: '', title: '', photoUrl: '', meetLink: '' }

function TeamTab({ post, busy, flash, onMentorsChanged }: { post: Post; busy: boolean; flash: Flash; onMentorsChanged: () => void }) {
  const [team, setTeam] = useState<TeamData | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [bulk, setBulk] = useState('')
  const [cohort, setCohort] = useState('')
  const [bulkMentor, setBulkMentor] = useState('')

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
      const slots = team.openSlots.filter(s => s.mentor_id === m.id && new Date(s.starts_at).getTime() < weekEnd && hasBookingNotice(s, team.loadedAt))
      if (!slots.length) continue
      lines.push('', `*${m.name}*${m.title ? ` (${m.title})` : ''}`)
      for (const s of slots) lines.push(`• ${fmtWhen(s.starts_at)}`)
    }
    if (lines.length === 3) return ''
    lines.push('', `Book here 👉 ${SESSIONS_URL}`, `Log in with the email you enrolled with. One upcoming session at a time, book at least ${BOOKING_NOTICE_HOURS}h ahead, and please cancel 12h+ before if you can’t make it.`)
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
    const res = await post('/api/mentor/team', { action: 'add_members', text: bulk, cohort, mentorId: bulkMentor })
    if (res) { flash(`Added ${res.added} member${res.added === 1 ? '' : 's'}. See them in the Students tab.`); setBulk(''); load() }
  }

  if (!team) return <div className="ss-muted" style={{ fontSize: 14 }}>Loading team…</div>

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
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13.5, lineHeight: 1.65, color: '#121212', margin: '0 0 14px', maxHeight: 280, overflowY: 'auto' }}>{whatsapp}</pre>
              <button className="ss-btn" onClick={copyWhatsapp}>Copy WhatsApp message</button>
            </>
          ) : <div className="ss-muted" style={{ fontSize: 14 }}>No open slots in the next 7 days yet. Once mentors add slots, the message builds itself here.</div>}
        </div>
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
                {!m.meet_link && m.active && <div style={{ fontSize: 12, color: '#B45309', marginTop: 2 }}>No meeting link yet</div>}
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
            Site photos you can reuse: /founders/anirudh.png, /founders/sanya.png, /mentors/aditya.webp, /results/aman.webp, /mentors/reesa.webp, /mentors/suhani.webp, /mentors/chitranshi.webp
          </p>
        </div>
      </section>

      <section>
        <h2 className="ss-h2">Add cohort members ({team.members.length} so far)</h2>
        <div className="ss-card">
          <label className="ss-label">Paste emails, one per line. Add a name after a comma if you like.</label>
          <textarea className="ss-input" rows={4} value={bulk} onChange={e => setBulk(e.target.value)} placeholder={'riya@gmail.com, Riya Sharma\nkaran.m@gmail.com'} style={{ resize: 'vertical', marginBottom: 12 }} />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input className="ss-input" style={{ flex: '1 1 180px' }} value={cohort} onChange={e => setCohort(e.target.value)} placeholder="Cohort label, e.g. Cohort 3" />
            <select className="ss-input" style={{ flex: '1 1 180px', colorScheme: 'light' }} value={bulkMentor} onChange={e => setBulkMentor(e.target.value)}>
              <option value="">Allocate mentor later</option>
              {team.mentors.filter(m => m.active).map(m => <option key={m.id} value={m.id}>Allocate to {m.name}</option>)}
            </select>
            <button className="ss-btn" disabled={busy || !bulk.trim()} onClick={addMembers}>Add members</button>
          </div>
          <p className="ss-muted" style={{ fontSize: 12, margin: '12px 0 0', lineHeight: 1.6 }}>
            Students can only book their allocated mentor. Change allocations anytime in the Students tab.
          </p>
        </div>
      </section>

      <RecordingsAdmin team={team} post={post} busy={busy} flash={flash} reload={load} />
    </div>
  )
}
