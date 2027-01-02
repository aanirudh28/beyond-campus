'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ENROLL_FORM_URL } from '@/lib/enroll'
import {
  fmtTime, fmtWhen, istDate, fmtDateLabel, sessionEnded, MENTEE_CANCEL_CUTOFF_HOURS, BOOKING_NOTICE_HOURS,
  ONE_ON_ONE_TYPES, BOOKABLE_TYPES, typeInfo, doneTypes, suggestedType, gcalUrl, SLOT_MINUTES,
  type Booking, type Slot, type UrgentRequest,
} from '@/lib/sessions-shared'
import { SESSIONS_CSS, Avatar, StatusPill, Toast, Empty, CurriculumGrid } from '@/app/components/sessions/ui'
import ActionChecklist from '@/app/components/sessions/ActionChecklist'
import { ScoreBars, AvgBadge } from '@/app/components/sessions/Scores'

type MentorLite = { id: string; name: string; title: string | null; photo_url: string | null }
type MyBooking = Booking & { mentor: (Omit<MentorLite, 'id'> & { meet_link: string | null }) | null }
type Data =
  | { member: false; email: string }
  | { member: true; email: string; unallocated?: boolean; mentors: MentorLite[]; slots: OpenSlot[]; bookings: MyBooking[]; urgent?: UrgentRequest | null }
type OpenSlot = Slot & { reserved?: boolean }

const EMPTY_URGENT = { company: '', role: '', interviewerName: '', recruiterName: '', interviewDate: '', interviewTime: '', interviewer: '', jd: '', notes: '', resume: '' }
const EMPTY_FORM = { type: '', company: '', role: '', interviewerName: '', recruiterName: '', interviewer: '', jd: '', topic: '', resume: '' }

const BOOK_CSS = `
  .ss-types { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .ss-type { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:14px; text-align:left; font:inherit; color:#121212; background:#FFFFFF; border:1px solid #E6E0D3; cursor:pointer; }
  .ss-type:hover { border-color:#121212; }
  .ss-type.on { background:#DCE4FF; border-color:#2B50E8; color:#1D3AB5; }
  .ss-suggest { display:flex; align-items:center; gap:14px; width:100%; margin-bottom:8px; padding:14px 16px; border-radius:16px; font:inherit; color:#121212; cursor:pointer; background:#FFFFFF; border:1px solid #E6E0D3; text-align:left; }
  .ss-suggest:hover { border-color:#121212; }
  .ss-suggest.small { padding:10px 16px; }
  .ss-suggest.on { background:#DCE4FF; border-color:#2B50E8; }
  .ss-radio { width:18px; height:18px; border-radius:50%; border:2px solid #C9C1B1; flex-shrink:0; background:#FFFFFF; }
  .ss-suggest.on .ss-radio { border-color:#2B50E8; background:radial-gradient(circle, #2B50E8 0 4px, #FFFFFF 5px); }
  .ss-mock { margin-top:14px; padding:16px; border-radius:16px; background:#EEF2FF; border:1px solid #C9D5FF; }
  .ss-2col { display:grid; grid-template-columns:1fr 1fr; gap:12px 10px; }
  @media(max-width:480px) { .ss-types, .ss-2col { grid-template-columns:1fr; } }
`

export default function SessionsPage() {
  const [data, setData] = useState<Data | null>(null)
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState<string>('all')
  const [picked, setPicked] = useState<OpenSlot | null>(null)
  const [urgentOpen, setUrgentOpen] = useState(false)
  const [uform, setUform] = useState(EMPTY_URGENT)
  const uset = (k: keyof typeof EMPTY_URGENT) => (e: { target: { value: string } }) => setUform(f => ({ ...f, [k]: e.target.value }))
  const [form, setForm] = useState(EMPTY_FORM)
  const [showAll, setShowAll] = useState(false)
  const set = (k: keyof typeof EMPTY_FORM) => (e: { target: { value: string } }) => setForm(f => ({ ...f, [k]: e.target.value }))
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
  const done = useMemo(() => doneTypes(member?.bookings || []), [member])
  const suggested = useMemo(() => suggestedType(done), [done])
  const lastResume = member?.bookings.find(b => b.resume_link)?.resume_link || ''

  const urgent = member?.urgent || null
  const reservedCount = (member?.slots || []).filter(s => s.reserved).length

  const openSlot = (s: OpenSlot) => {
    setPicked(s)
    setShowAll(!suggested)
    // a slot your mentor opened after your urgent request: pre-fill the mock with what you sent
    if (s.reserved && urgent) {
      setForm({ ...EMPTY_FORM, type: 'mock', company: urgent.company, role: urgent.role, interviewerName: urgent.interviewer_name || '',
        recruiterName: urgent.recruiter_name || '', interviewer: urgent.interviewer_linkedin || '', jd: urgent.jd_link || '',
        topic: urgent.notes || '', resume: urgent.resume_link || lastResume })
      return
    }
    setForm({ ...EMPTY_FORM, type: suggested?.id || '', resume: lastResume })
  }

  const openUrgent = () => { setUform({ ...EMPTY_URGENT, resume: lastResume }); setUrgentOpen(true) }

  const sendUrgent = async () => {
    if ([uform.company, uform.role, uform.interviewerName, uform.recruiterName, uform.interviewDate].some(v => !v.trim())) {
      flash('Fill in the company, role, interviewer, recruiter and interview date.', 'err'); return
    }
    const ok = await post({
      action: 'urgent', company: uform.company, role: uform.role, interviewerName: uform.interviewerName, recruiterName: uform.recruiterName,
      interviewDate: uform.interviewDate, interviewTime: uform.interviewTime, interviewerLinkedin: uform.interviewer, jdLink: uform.jd,
      notes: uform.notes, resumeLink: uform.resume,
    })
    if (ok) { setUrgentOpen(false); flash('Sent! Your mentor has been emailed and will open time for you.') }
  }

  const days = useMemo(() => {
    const slots = (member?.slots || []).filter(s => filter === 'all' || s.mentor_id === filter)
    const map = new Map<string, OpenSlot[]>()
    for (const s of slots) {
      const d = istDate(s.starts_at)
      map.set(d, [...(map.get(d) || []), s])
    }
    return [...map.entries()]
  }, [member, filter])

  const book = async () => {
    if (!picked) return
    if (!form.type) { flash('Pick what this session is for.', 'err'); return }
    if (form.type === 'mock' && [form.company, form.role, form.interviewerName, form.recruiterName].some(v => !v.trim())) {
      flash('Fill in the company, role, interviewer and recruiter.', 'err'); return
    }
    if (form.type === 'other' && form.topic.trim().length < 5) { flash('Tell your mentor what you want help with.', 'err'); return }
    const ok = await post({
      action: 'book', slotId: picked.id, sessionType: form.type, topic: form.topic, resumeLink: form.resume,
      company: form.company, role: form.role, interviewerName: form.interviewerName, recruiterName: form.recruiterName,
      interviewerLinkedin: form.interviewer, jdLink: form.jd,
    })
    if (ok) {
      setPicked(null); setForm(EMPTY_FORM)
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
          <Link href="/" className="ss-logo"><span className="ss-logo-mark">B</span>Beyond Campus</Link>
          <Link href="/dashboard" className="ss-back">Dashboard</Link>
        </div>

        <div className="ss-eyebrow">1:1 sessions</div>
        <h1 className="ss-h1">Book time with <em>your mentor</em></h1>
        <p className="ss-sub">
          Pick any open slot below, at least {BOOKING_NOTICE_HOURS} hours ahead. You can hold one upcoming session at a time. Once it&apos;s done, book your next one.
        </p>

        {loadError && <Empty>{loadError}</Empty>}
        {!data && !loadError && <div className="ss-muted" style={{ fontSize: 14 }}>Loading slots…</div>}

        {data && !data.member && (
          <div className="ss-card ss-glow" style={{ maxWidth: 560 }}>
            <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>This space is for cohort members</div>
            <p className="ss-muted" style={{ fontSize: 14, lineHeight: 1.7, margin: '0 0 18px' }}>
              You&apos;re signed in as <b style={{ color: '#121212' }}>{data.email}</b>, which isn&apos;t on a cohort list.
              If you&apos;ve enrolled, message us on WhatsApp with this email and we&apos;ll add you.
              Signed up with a different email? Log out and use that one.
            </p>
            <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="ss-btn">Join a cohort →</a>
          </div>
        )}

        {member && (
          <>
            <section style={{ marginBottom: 36 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
                <h2 className="ss-h2" style={{ margin: 0 }}>Your curriculum 1:1s</h2>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#1D3AB5' }}>{done.size} / {ONE_ON_ONE_TYPES.length} 1:1s done</span>
              </div>
              <CurriculumGrid done={done} />
            </section>

            {upcoming && (
              <section style={{ marginBottom: 36 }}>
                <h2 className="ss-h2">Your next session</h2>
                <div className="ss-card ss-glow" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Avatar name={upcoming.mentor?.name || 'Mentor'} photo={upcoming.mentor?.photo_url} size={58} />
                  <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--display)', fontWeight: 800, letterSpacing: '-0.03em', fontSize: 22 }}>{upcoming.mentor?.name}</div>
                    <div style={{ fontSize: 14, color: '#1D3AB5', fontWeight: 600, marginTop: 3 }}>
                      {upcoming.mentor_slots && `${fmtWhen(upcoming.mentor_slots.starts_at)} IST`}
                    </div>
                    <div className="ss-muted" style={{ fontSize: 13, marginTop: 6, lineHeight: 1.6 }}>
                      {typeInfo(upcoming.session_type).icon} {typeInfo(upcoming.session_type).label}
                      {upcoming.company && ` · ${upcoming.role} @ ${upcoming.company}`}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {upcoming.mentor?.meet_link
                      ? <a href={upcoming.mentor.meet_link} target="_blank" rel="noopener noreferrer" className="ss-btn">Join call →</a>
                      : <span className="ss-muted" style={{ fontSize: 13 }}>Join link will be shared by your mentor</span>}
                    {upcoming.mentor_slots && (
                      <a className="ss-btn ss-btn-ghost" target="_blank" rel="noopener noreferrer" href={gcalUrl({
                        title: `${typeInfo(upcoming.session_type).label} · ${upcoming.mentor?.name || 'Mentor'} (Beyond Campus)`,
                        startsAt: upcoming.mentor_slots.starts_at, minutes: upcoming.mentor_slots.duration_min || SLOT_MINUTES,
                        details: `Join: ${upcoming.mentor?.meet_link || 'see beyond-campus.in/sessions'}`, location: upcoming.mentor?.meet_link,
                      })}>📅 Add to calendar</a>
                    )}
                    {upcoming.mentor_slots && (new Date(upcoming.mentor_slots.starts_at).getTime() - Date.now()) / 3_600_000 >= MENTEE_CANCEL_CUTOFF_HOURS
                      ? <button className="ss-btn ss-btn-ghost" disabled={busy} onClick={() => cancel(upcoming)}>Cancel</button>
                      : <span className="ss-muted" style={{ fontSize: 12, alignSelf: 'center' }}>Too late to cancel online</span>}
                  </div>
                </div>
              </section>
            )}

            <section style={{ marginBottom: 40 }}>
              <h2 className="ss-h2">Open slots</h2>
              {suggested && !upcoming && (
                <div style={{ fontSize: 14, marginBottom: 14, color: '#121212' }}>
                  Next up for you: <b style={{ color: '#121212' }}>{suggested.icon} {suggested.label}</b>. Tap any time below to book it.
                </div>
              )}
              {member.mentors.length === 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, fontSize: 14 }}>
                  <Avatar name={member.mentors[0].name} photo={member.mentors[0].photo_url} size={30} />
                  <span className="ss-muted">Your mentor: <b style={{ color: '#121212' }}>{member.mentors[0].name}</b>{member.mentors[0].title ? ` · ${member.mentors[0].title}` : ''}</span>
                </div>
              )}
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

              {reservedCount > 0 && (
                <div style={{ padding: '12px 16px', borderRadius: 14, background: '#FFF1DC', border: '1px solid #F5B451', color: '#7A3E06', fontSize: 14, fontWeight: 600, marginBottom: 16 }}>
                  🔒 Your mentor opened {reservedCount} time{reservedCount === 1 ? '' : 's'} just for you. Book one below.
                </div>
              )}
              {upcoming && (
                <div className="ss-muted" style={{ fontSize: 13, marginBottom: 14 }}>
                  You can book your next slot after your upcoming session{reservedCount > 0 ? ' (times reserved for you can still be booked)' : ''}.
                </div>
              )}

              {days.length === 0 ? (
                <Empty>
                  {member.unallocated
                    ? 'You haven’t been allocated a mentor yet. We’ll assign one soon and let you know on WhatsApp.'
                    : 'No open slots right now. Your mentor adds new ones every week. Keep an eye on the WhatsApp group.'}
                </Empty>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                  {days.map(([date, slots]) => (
                    <div key={date}>
                      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: '#121212' }}>
                        {date === istDate() ? 'Today' : fmtDateLabel(date)}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
                        {slots.map(s => {
                          const m = mentorById.get(s.mentor_id)
                          const blocked = !!upcoming && !s.reserved
                          return (
                            <button key={s.id} disabled={blocked || busy} onClick={() => openSlot(s)}
                              className="ss-card" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12, cursor: blocked ? 'not-allowed' : 'pointer', opacity: blocked ? 0.5 : 1, textAlign: 'left', font: 'inherit', color: '#121212', ...(s.reserved ? { background: '#FFF1DC', borderColor: '#F5B451' } : {}) }}>
                              <Avatar name={m?.name || '?'} photo={m?.photo_url} size={38} />
                              <span style={{ minWidth: 0 }}>
                                <span style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>{fmtTime(s.starts_at)}</span>
                                <span className="ss-muted" style={{ display: 'block', fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {s.reserved ? '🔒 Reserved for you' : `with ${m?.name.split(' ')[0]}`}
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

            {!member.unallocated && (
              <section style={{ marginBottom: 40 }}>
                {urgent ? (
                  <div className="ss-card" style={{ background: '#FFF7F5', borderColor: '#F5B4A8' }}>
                    <div style={{ fontWeight: 800, fontSize: 15.5, marginBottom: 4 }}>⚡ Urgent request sent</div>
                    <div className="ss-muted" style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                      Your mentor has the details of your <b style={{ color: '#121212' }}>{urgent.role} @ {urgent.company}</b> interview
                      {urgent.interview_date ? <> on <b style={{ color: '#121212' }}>{fmtDateLabel(urgent.interview_date)}</b></> : ''}.
                      You&apos;ll get an email as soon as they open time for you, and it will show up above as reserved for you.
                    </div>
                  </div>
                ) : (
                  <div className="ss-card" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ fontSize: 28 }}>⚡</div>
                    <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 15.5 }}>Urgent interview and no slot works?</div>
                      <div className="ss-muted" style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 2 }}>
                        Send your interview details to your mentor. They&apos;ll get an email and open time just for you.
                      </div>
                    </div>
                    <button className="ss-btn" disabled={busy} onClick={openUrgent}>I have an urgent interview</button>
                  </div>
                )}
              </section>
            )}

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
                          <div className="ss-muted" style={{ fontSize: 12.5 }}>{b.mentor_slots && fmtWhen(b.mentor_slots.starts_at)} · {typeInfo(b.session_type).label}{b.company ? ` · ${b.company}` : ''}</div>
                        </div>
                        <AvgBadge scores={b.scores} />
                        <StatusPill status={b.status === 'booked' ? 'completed' : b.status} />
                      </div>
                      {b.scores && Object.keys(b.scores).length > 0 && (
                        <div style={{ marginTop: 14 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#1D3AB5', marginBottom: 8 }}>Your mentor&apos;s scores</div>
                          <ScoreBars scores={b.scores} />
                        </div>
                      )}
                      {b.action_items ? (
                        <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 14, background: '#EEF2FF', border: '1px solid #C9D5FF' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#1D3AB5', marginBottom: 6 }}>Your action items</div>
                          <ActionChecklist bookingId={b.id} text={b.action_items} done={b.action_done} />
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
          <style>{BOOK_CSS}</style>
          <div className="ss-card ss-glow ss-modal" onClick={e => e.stopPropagation()}>
            {(() => {
              const m = mentorById.get(picked.mentor_id)
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                  <Avatar name={m?.name || '?'} photo={m?.photo_url} size={52} />
                  <div>
                    <div style={{ fontFamily: 'var(--display)', fontWeight: 800, letterSpacing: '-0.03em', fontSize: 21 }}>{m?.name}</div>
                    <div style={{ fontSize: 13.5, color: '#1D3AB5', fontWeight: 600 }}>{fmtWhen(picked.starts_at)} IST</div>
                  </div>
                </div>
              )
            })()}
            {!showAll && suggested ? (
              <>
                <div className="ss-label">Your next curriculum session</div>
                <button type="button" className={`ss-suggest${form.type === suggested.id ? ' on' : ''}`} onClick={() => setForm(f => ({ ...f, type: suggested.id }))}>
                  <span style={{ fontSize: 24 }}>{suggested.icon}</span>
                  <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                    <span style={{ display: 'block', fontWeight: 800, fontSize: 15 }}>{suggested.label}</span>
                    <span style={{ display: 'block', fontSize: 12.5, color: '#57534B' }}>Week {suggested.week} · {suggested.hint}</span>
                  </span>
                  <span className="ss-radio" />
                </button>
                <button type="button" className={`ss-suggest small${form.type === 'mock' ? ' on' : ''}`} onClick={() => setForm(f => ({ ...f, type: 'mock' }))}>
                  <span style={{ fontSize: 18 }}>🎤</span>
                  <span style={{ flex: 1, textAlign: 'left', fontSize: 13.5, fontWeight: 700 }}>I have a real interview, I want a mock</span>
                  <span className="ss-radio" />
                </button>
                <button type="button" onClick={() => setShowAll(true)} style={{ font: 'inherit', background: 'none', border: 'none', color: '#2B50E8', fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: '4px 0 0' }}>
                  Pick a different session →
                </button>
              </>
            ) : (
              <>
                <div className="ss-label">What is this session for? *</div>
                <div className="ss-types">
                  {BOOKABLE_TYPES.map(t => (
                    <button key={t.id} type="button" className={`ss-type${form.type === t.id ? ' on' : ''}`} onClick={() => setForm(f => ({ ...f, type: t.id }))}>
                      <span style={{ fontSize: 16 }}>{t.icon}</span>
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: 'block', fontWeight: 700, fontSize: 13 }}>{t.label}</span>
                        {done.has(t.id) && <span style={{ display: 'block', fontSize: 11, color: '#0F7A55' }}>✓ done before</span>}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {form.type === 'mock' && (
              <div className="ss-mock">
                <div style={{ fontSize: 12.5, color: '#1D3AB5', fontWeight: 600, marginBottom: 12, lineHeight: 1.5 }}>
                  Tell us about the interview so your mentor can prep for it.
                </div>
                <div className="ss-2col">
                  <div>
                    <label className="ss-label" htmlFor="company">Company *</label>
                    <input id="company" className="ss-input" value={form.company} onChange={set('company')} placeholder="e.g. ZS Associates" />
                  </div>
                  <div>
                    <label className="ss-label" htmlFor="role">Role *</label>
                    <input id="role" className="ss-input" value={form.role} onChange={set('role')} placeholder="e.g. Business Analyst" />
                  </div>
                  <div>
                    <label className="ss-label" htmlFor="iname">Interviewer&apos;s name *</label>
                    <input id="iname" className="ss-input" value={form.interviewerName} onChange={set('interviewerName')} placeholder="Who will interview you" />
                  </div>
                  <div>
                    <label className="ss-label" htmlFor="rname">Recruiter&apos;s name *</label>
                    <input id="rname" className="ss-input" value={form.recruiterName} onChange={set('recruiterName')} placeholder="HR who set it up" />
                  </div>
                </div>
                <label className="ss-label" htmlFor="interviewer" style={{ marginTop: 12 }}>Interviewer&apos;s LinkedIn <span className="ss-muted">(optional)</span></label>
                <input id="interviewer" className="ss-input" value={form.interviewer} onChange={set('interviewer')} placeholder="linkedin.com/in/…" />
                <label className="ss-label" htmlFor="jd" style={{ marginTop: 12 }}>Job description link <span className="ss-muted">(optional)</span></label>
                <input id="jd" className="ss-input" value={form.jd} onChange={set('jd')} placeholder="Link to the JD or job post" />
              </div>
            )}

            {form.type && (
              <>
                <label className="ss-label" htmlFor="topic" style={{ marginTop: 16 }}>
                  {form.type === 'other' ? 'What do you want help with? *' : <>Anything specific? <span className="ss-muted">(optional)</span></>}
                </label>
                <textarea id="topic" className="ss-input" rows={2} value={form.topic} onChange={set('topic')}
                  placeholder={form.type === 'mock' ? 'e.g. It is the second round, case-based.' : 'e.g. I have sent 60 cold emails with 2 replies.'} style={{ resize: 'vertical', marginBottom: 14 }} />
                <label className="ss-label" htmlFor="resume">Resume link <span className="ss-muted">({form.resume && form.resume === lastResume ? 'from your last booking' : 'Google Drive, optional'})</span></label>
                <input id="resume" className="ss-input" value={form.resume} onChange={set('resume')} placeholder="https://drive.google.com/…" style={{ marginBottom: 20 }} />
              </>
            )}
            {!form.type && <div style={{ height: 16 }} />}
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

      {urgentOpen && (
        <div className="ss-modal-bg" onClick={() => !busy && setUrgentOpen(false)}>
          <style>{BOOK_CSS}</style>
          <div className="ss-card ss-glow ss-modal" onClick={e => e.stopPropagation()}>
            <div style={{ fontFamily: 'var(--display)', fontWeight: 800, letterSpacing: '-0.03em', fontSize: 22, marginBottom: 6 }}>⚡ I have an urgent interview</div>
            <p className="ss-muted" style={{ fontSize: 13.5, lineHeight: 1.6, margin: '0 0 6px' }}>
              Your mentor gets these details by email and opens a time just for you. You&apos;ll get an email when it&apos;s ready.
            </p>
            <div className="ss-mock">
              <div className="ss-2col">
                <div>
                  <label className="ss-label" htmlFor="u-company">Company *</label>
                  <input id="u-company" className="ss-input" value={uform.company} onChange={uset('company')} placeholder="e.g. ZS Associates" />
                </div>
                <div>
                  <label className="ss-label" htmlFor="u-role">Role *</label>
                  <input id="u-role" className="ss-input" value={uform.role} onChange={uset('role')} placeholder="e.g. Business Analyst" />
                </div>
                <div>
                  <label className="ss-label" htmlFor="u-iname">Interviewer&apos;s name *</label>
                  <input id="u-iname" className="ss-input" value={uform.interviewerName} onChange={uset('interviewerName')} placeholder="Who will interview you" />
                </div>
                <div>
                  <label className="ss-label" htmlFor="u-rname">Recruiter&apos;s name *</label>
                  <input id="u-rname" className="ss-input" value={uform.recruiterName} onChange={uset('recruiterName')} placeholder="HR who set it up" />
                </div>
                <div>
                  <label className="ss-label" htmlFor="u-date">Interview date *</label>
                  <input id="u-date" type="date" className="ss-input" min={istDate()} value={uform.interviewDate} onChange={uset('interviewDate')} />
                </div>
                <div>
                  <label className="ss-label" htmlFor="u-time">Interview time <span className="ss-muted">(optional)</span></label>
                  <input id="u-time" type="time" className="ss-input" value={uform.interviewTime} onChange={uset('interviewTime')} />
                </div>
              </div>
              <label className="ss-label" htmlFor="u-li" style={{ marginTop: 12 }}>Interviewer&apos;s LinkedIn <span className="ss-muted">(optional)</span></label>
              <input id="u-li" className="ss-input" value={uform.interviewer} onChange={uset('interviewer')} placeholder="linkedin.com/in/…" />
              <label className="ss-label" htmlFor="u-jd" style={{ marginTop: 12 }}>Job description link <span className="ss-muted">(optional)</span></label>
              <input id="u-jd" className="ss-input" value={uform.jd} onChange={uset('jd')} placeholder="Link to the JD or job post" />
            </div>
            <label className="ss-label" htmlFor="u-notes" style={{ marginTop: 16 }}>Anything your mentor should know? <span className="ss-muted">(optional)</span></label>
            <textarea id="u-notes" className="ss-input" rows={2} value={uform.notes} onChange={uset('notes')} placeholder="e.g. Second round, case-based. I'm free any evening before it." style={{ resize: 'vertical', marginBottom: 14 }} />
            <label className="ss-label" htmlFor="u-resume">Resume link <span className="ss-muted">(optional)</span></label>
            <input id="u-resume" className="ss-input" value={uform.resume} onChange={uset('resume')} placeholder="https://drive.google.com/…" style={{ marginBottom: 20 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="ss-btn" style={{ flex: 1 }} disabled={busy} onClick={sendUrgent}>{busy ? 'Sending…' : 'Send to my mentor'}</button>
              <button className="ss-btn ss-btn-ghost" disabled={busy} onClick={() => setUrgentOpen(false)}>Back</button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast msg={toast.msg} kind={toast.kind} />}
    </main>
  )
}
