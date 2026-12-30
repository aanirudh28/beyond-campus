'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  actionProgress, mentorIdsOf, avgScore, countsAsDone, doneTypes, QUIET_DAYS, quietDays, fmtWhen, istDate, sessionEnded, ONE_ON_ONE_TYPES, typeInfo,
  type Booking, type Mentor, type Slot,
} from '@/lib/sessions-shared'
import { Avatar, Empty, StatusPill } from '@/app/components/sessions/ui'
import { AvgBadge, scoreColor } from '@/app/components/sessions/Scores'

import type { Recording } from '@/lib/recordings'
import type { OpenStudent } from './StudentPanel'
import LogSession from './LogSession'

export type Flash = (msg: string, kind?: 'ok' | 'err') => void
export type Post = (url: string, payload: Record<string, unknown>) => Promise<Record<string, unknown> | null>
export type Member = { email: string; name: string | null; cohort: string | null; mentor_id: string | null; co_mentor_id?: string | null; created_at: string; nudged_at?: string | null }
export type PlacementRow = {
  id: string; email: string; name: string | null; company: string; role: string | null; ctc_lpa: number | null
  quote: string | null; show_publicly: boolean; approved: boolean; created_at: string
}
export type TeamBooking = Pick<Booking,
  'id' | 'mentor_id' | 'mentee_email' | 'mentee_name' | 'session_type' | 'company' | 'role' | 'interviewer_name' |
  'recruiter_name' | 'interviewer_linkedin' | 'jd_link' | 'status' | 'created_at' | 'mentor_slots' | 'action_items' | 'action_done' | 'scores'>
export type DebriefRow = {
  email: string; company: string; role: string | null; round: string | null; interview_date: string | null; questions: string[]
  difficulty: number | null; outcome: string; tips: string | null; share: boolean; created_at: string
}
export type TeamData = { scope?: 'admin' | 'mentor'; mentors: Mentor[]; members: Member[]; openSlots: Slot[]; bookings: TeamBooking[]; placements?: PlacementRow[]; debriefs?: DebriefRow[]; recordings?: Recording[]; recordingsReady?: boolean; loadedAt: number }

const NO_COHORT = 'No cohort'
const startOf = (b: TeamBooking) => (b.mentor_slots ? new Date(b.mentor_slots.starts_at).getTime() : 0)

function csv(name: string, header: string[], rows: (string | number | null | undefined)[][]) {
  const q = (v: string | number | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const text = [header, ...rows].map(r => r.map(q).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url; a.download = `${name}-${istDate()}.csv`; a.click()
  URL.revokeObjectURL(url)
}

/** Founders: every cohort member with their mentor, 1:1s and interview calls (filter / group by mentor).
 *  Mentors: the same view, read-only, for just the students allocated to them. */
export default function StudentsTab({ post, busy, flash, openStudent }: { post: Post; busy: boolean; flash: Flash; openStudent: OpenStudent }) {
  const [team, setTeam] = useState<TeamData | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [cohort, setCohort] = useState('all')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [logging, setLogging] = useState<{ email: string; name: string; mentorId: string | null } | null>(null)
  const [attention, setAttention] = useState(false)
  const [mentorFilter, setMentorFilter] = useState<string>('all') // 'all' | mentor id | 'none'
  const [groupBy, setGroupBy] = useState<'cohort' | 'mentor'>('cohort')
  const reload = () => setReloadKey(k => k + 1)

  useEffect(() => {
    let alive = true
    fetch('/api/mentor/team', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(json => { if (alive && json) setTeam({ ...json, loadedAt: Date.now() }) })
    return () => { alive = false }
  }, [reloadKey])

  const students = useMemo(() => {
    if (!team) return []
    const byEmail = new Map<string, TeamBooking[]>()
    for (const b of team.bookings) byEmail.set(b.mentee_email, [...(byEmail.get(b.mentee_email) || []), b])
    const placedBy = new Map<string, PlacementRow[]>()
    for (const p of team.placements || []) placedBy.set(p.email, [...(placedBy.get(p.email) || []), p])
    return team.members.map(m => {
      const bs = (byEmail.get(m.email) || []).sort((a, b) => startOf(b) - startOf(a))
      const calls = new Map<string, TeamBooking>()
      for (const b of bs) if (b.session_type === 'mock' && b.company) calls.set(`${b.company}|${b.role}`.toLowerCase(), b)
      return {
        ...m,
        cohortLabel: m.cohort || NO_COHORT,
        bookings: bs,
        connected: bs.filter(countsAsDone).length,
        done: doneTypes(bs),
        calls: [...calls.values()],
        noShows: bs.filter(b => b.status === 'no_show').length,
        actions: bs.reduce((a, b) => { const p = actionProgress(b); return { done: a.done + p.done, total: a.total + p.total } }, { done: 0, total: 0 }),
        upcoming: bs.find(b => b.status === 'booked' && !sessionEnded(b)) || null,
        quiet: quietDays(m.created_at, bs, team.loadedAt),
        avg: (() => {
          const v = bs.map(b => avgScore(b.scores)).filter((n): n is number => n !== null)
          return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null
        })(),
        lastScores: bs.find(b => b.scores && Object.keys(b.scores).length)?.scores || null,
        offers: placedBy.get(m.email) || [],
        debriefs: (team.debriefs || []).filter(d => d.email === m.email).length,
      }
    })
  }, [team])

  if (!team) return <div className="ss-muted" style={{ fontSize: 14 }}>Loading students…</div>

  type Student = (typeof students)[number]
  const isAdmin = team.scope !== 'mentor'
  const mentorById = new Map(team.mentors.map(m => [m.id, m]))
  const mentorName = (id: string | null) => (id ? mentorById.get(id)?.name || 'Removed mentor' : 'No mentor yet')
  const activeMentors = team.mentors.filter(m => m.active)
  const cohorts = [...new Set(students.map(s => s.cohortLabel))].sort()
  const q = search.trim().toLowerCase()
  // k = a mentor id (main or second), or 'none'
  const hasMentor = (s: Student, k: string) => (k === 'none' ? !mentorIdsOf(s).length : mentorIdsOf(s).includes(k))
  const shown = students.filter(s =>
    (cohort === 'all' || s.cohortLabel === cohort) &&
    (mentorFilter === 'all' || hasMentor(s, mentorFilter)) &&
    (!attention || (s.quiet !== null && s.quiet >= QUIET_DAYS) || (isAdmin && !s.mentor_id)) &&
    (!q || `${s.name || ''} ${s.email} ${s.calls.map(c => c.company).join(' ')}`.toLowerCase().includes(q)))
  // mentors that actually have students, in team order, then "no mentor"
  const mentorKeys = [...team.mentors.filter(m => students.some(s => hasMentor(s, m.id))).map(m => m.id),
    ...(students.some(s => !s.mentor_id) ? ['none'] : [])]
  const groups = groupBy === 'mentor' && isAdmin
    ? mentorKeys.map(k => ({ cohort: k === 'none' ? 'No mentor yet' : mentorName(k), list: shown.filter(s => hasMentor(s, k)) })).filter(g => g.list.length)
    : cohorts.map(c => ({ cohort: c, list: shown.filter(s => s.cohortLabel === c) })).filter(g => g.list.length)
  // same order as on screen, so previous / next in the CV panel follows the list
  // (once each: grouped by mentor, a student with two mentors is listed under both)
  const refs = [...new Map(groups.flatMap(g => g.list).map(s => [s.email, { email: s.email, name: s.name || s.email.split('@')[0] }])).values()]
  const memberEmails = new Set(team.members.map(m => m.email))
  const shownEmails = new Set(shown.map(s => s.email))
  const interviews = team.bookings
    .filter(b => b.session_type === 'mock' && b.company && memberEmails.has(b.mentee_email))
    .filter(b => shownEmails.has(b.mentee_email) || (!q && !attention && (cohort === 'all' || (team.members.find(m => m.email === b.mentee_email)?.cohort || NO_COHORT) === cohort) && mentorFilter === 'all'))

  const assign = async (s: Student, mentorId: string) => {
    // always confirm: the list regroups after a move, which makes stray taps on the next card easy
    const from = s.mentor_id ? mentorById.get(s.mentor_id)?.name || 'their mentor' : 'no mentor'
    const to = mentorId ? mentorById.get(mentorId)?.name || 'the new mentor' : 'no mentor'
    if (!confirm(`Move ${s.name || s.email} from ${from} to ${to}?`)) { reload(); return }
    if (await post('/api/mentor/team', { action: 'assign_mentor', email: s.email, mentorId })) {
      flash(mentorId ? `${s.name || s.email} → ${mentorById.get(mentorId)?.name}` : 'Mentor removed.')
      reload()
    }
  }

  const assignSecond = async (s: Student, mentorId: string) => {
    const who = s.name || s.email
    const name = mentorId ? mentorById.get(mentorId)?.name || 'this mentor' : ''
    if (!confirm(mentorId ? `Make ${name} a second mentor for ${who}? They'll both see ${who}, and ${who} can book either.` : `Remove ${who}'s second mentor?`)) { reload(); return }
    if (await post('/api/mentor/team', { action: 'assign_co_mentor', email: s.email, mentorId })) {
      flash(mentorId ? `${who} now has ${name} as a second mentor.` : 'Second mentor removed.')
      reload()
    }
  }

  const remove = async (s: Student) => {
    if (!confirm(`Remove ${s.email} from cohort members? They won't be able to book new sessions. Their history is kept.`)) return
    if (await post('/api/mentor/team', { action: 'remove_member', email: s.email })) { flash('Removed.'); reload() }
  }

  const approve = async (p: PlacementRow, approved: boolean) => {
    if (await post('/api/mentor/team', { action: 'set_placement_approved', id: p.id, approved })) {
      flash(approved ? `${p.name || p.email} is now on /results.` : 'Removed from /results.'); reload()
    }
  }
  const deletePlacement = async (p: PlacementRow) => {
    if (!confirm(`Delete the ${p.company} offer reported by ${p.name || p.email}?`)) return
    if (await post('/api/mentor/team', { action: 'delete_placement', id: p.id })) { flash('Deleted.'); reload() }
  }
  const quietCount = students.filter(s => (s.quiet !== null && s.quiet >= QUIET_DAYS) || (isAdmin && !s.mentor_id)).length
  const shownPlacements = (team.placements || []).filter(p => shownEmails.has(p.email) || (mentorFilter === 'all' && !q && !attention && (cohort === 'all' || (team.members.find(m => m.email === p.email)?.cohort || NO_COHORT) === cohort)))

  const exportBank = () => csv('interview-question-bank',
    ['Company', 'Role', 'Round', 'Interview date', 'Question', 'Difficulty (1-5)', 'Outcome', 'Tips', 'Student', 'Shared'],
    (team.debriefs || []).flatMap(d => d.questions.map(q => [
      d.company, d.role, d.round, d.interview_date, q, d.difficulty, d.outcome, d.tips,
      team.members.find(m => m.email === d.email)?.name || d.email, d.share ? 'yes' : 'no',
    ])))

  const exportStudents = () => csv('students',
    ['Name', 'Email', 'Cohort', 'Mentor', '1:1s connected', `Curriculum 1:1s done (of ${ONE_ON_ONE_TYPES.length})`, 'Curriculum sessions', 'Interview calls', 'No-shows', 'Action items ticked', 'Avg score (of 5)', 'Days since last 1:1', 'Offers', 'Next session'],
    shown.map(s => [
      s.name, s.email, s.cohortLabel, mentorIdsOf(s).map(mentorName).join('; '), s.connected, s.done.size,
      ONE_ON_ONE_TYPES.filter(t => s.done.has(t.id)).map(t => t.label).join('; '),
      s.calls.map(c => (c.role ? `${c.company} (${c.role})` : c.company)).join('; '), s.noShows, s.actions.total ? `${s.actions.done}/${s.actions.total}` : '',
      s.avg ?? '', s.quiet ?? 'has one booked', s.offers.map(o => `${o.company}${o.role ? ` (${o.role})` : ''}${o.ctc_lpa ? ` ${o.ctc_lpa} LPA` : ''}`).join('; '),
      s.upcoming?.mentor_slots ? fmtWhen(s.upcoming.mentor_slots.starts_at) : '',
    ]))

  const exportCalls = () => csv('interview-calls',
    ['Student', 'Email', 'Company', 'Role', 'Interviewer', 'Recruiter', 'Interviewer LinkedIn', 'JD', 'Mock date', 'Mentor'],
    interviews.map(b => [
      b.mentee_name, b.mentee_email, b.company, b.role, b.interviewer_name, b.recruiter_name, b.interviewer_linkedin, b.jd_link,
      b.mentor_slots ? istDate(b.mentor_slots.starts_at) : '', mentorById.get(b.mentor_id)?.name,
    ]))

  if (!team.members.length) {
    return isAdmin
      ? <Empty>No students yet. Add cohort members from the Team tab and they&apos;ll show up here, grouped by cohort.</Empty>
      : <Empty>No students are allocated to you yet. Once the founders allocate mentees to you, you&apos;ll see their progress here.</Empty>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <style>{STUDENTS_CSS}</style>
      {logging && <LogSession student={logging} mentors={isAdmin ? activeMentors : null} mentorId={logging.mentorId} post={post} busy={busy}
        onClose={() => setLogging(null)} onDone={() => { flash(`Logged for ${logging.name}.`); setLogging(null); reload() }} />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className={`ss-chip${cohort === 'all' ? ' on' : ''}`} onClick={() => setCohort('all')}>All cohorts</button>
          {cohorts.map(c => <button key={c} className={`ss-chip${cohort === c ? ' on' : ''}`} onClick={() => setCohort(c)}>{c}</button>)}
          {!isAdmin && <span className="ss-muted" style={{ fontSize: 13, alignSelf: 'center' }}>Your {students.length} mentee{students.length === 1 ? '' : 's'}</span>}
          <button className={`ss-chip${attention ? ' on' : ''}`} onClick={() => setAttention(a => !a)}
            style={attention ? undefined : { borderColor: '#F5B451', color: '#B45309' }}>
            ⚠ Needs attention ({quietCount})
          </button>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="st-k" style={{ marginRight: 2 }}>Mentor</span>
            <button className={`ss-chip${mentorFilter === 'all' ? ' on' : ''}`} onClick={() => setMentorFilter('all')}>Everyone ({students.length})</button>
            {mentorKeys.map(k => {
              const n = students.filter(s => hasMentor(s, k)).length
              const m = k === 'none' ? null : mentorById.get(k)
              return (
                <button key={k} className={`ss-chip${mentorFilter === k ? ' on' : ''}`} onClick={() => setMentorFilter(f => (f === k ? 'all' : k))}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...(k === 'none' && mentorFilter !== k ? { borderColor: '#F5B451', color: '#B45309' } : {}) }}>
                  {m && <Avatar name={m.name} photo={m.photo_url} size={18} />}
                  {k === 'none' ? 'No mentor' : m?.name.split(' ')[0]} ({n})
                </button>
              )
            })}
            <span style={{ flex: 1 }} />
            <span className="st-k">Group by</span>
            <div style={{ display: 'inline-flex', border: '1px solid #E6E0D3', borderRadius: 999, padding: 2, background: '#FFFFFF' }}>
              {(['cohort', 'mentor'] as const).map(g => (
                <button key={g} onClick={() => setGroupBy(g)}
                  style={{ font: 'inherit', fontSize: 12.5, fontWeight: 700, border: 'none', cursor: 'pointer', borderRadius: 999, padding: '5px 12px', background: groupBy === g ? '#121212' : 'transparent', color: groupBy === g ? '#FBF8F1' : '#57534B' }}>
                  {g === 'cohort' ? 'Cohort' : 'Mentor'}
                </button>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input className="ss-input" style={{ flex: '1 1 240px' }} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email or company…" />
          <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={exportStudents}>Download CSV</button>
        </div>
      </div>

      {groups.length === 0 && <Empty>No students match.</Empty>}

      {groups.map(g => {
        const stats = [
          { k: 'Students', v: g.list.length },
          { k: '1:1s done', v: g.list.reduce((n, s) => n + s.connected, 0) },
          { k: 'Interview calls', v: g.list.reduce((n, s) => n + s.calls.length, 0) },
          { k: 'Placed', v: g.list.filter(s => s.offers.length).length, good: true },
          { k: `Quiet ${QUIET_DAYS}+ days`, v: g.list.filter(s => s.quiet !== null && s.quiet >= QUIET_DAYS).length, warn: true },
          ...(isAdmin ? [{ k: 'No mentor yet', v: g.list.filter(s => !s.mentor_id).length, warn: true }] : []),
        ]
        return (
          <section key={g.cohort}>
            <h2 className="ss-h2">{g.cohort}</h2>
            <div className="st-stats" style={{ ['--cols' as string]: stats.length }}>
              {stats.map(x => (
                <div key={x.k} className="ss-card" style={{ padding: '14px 16px' }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: x.warn && x.v ? '#B45309' : 'good' in x && x.v ? '#0F7A55' : '#121212' }}>{x.v}</div>
                  <div className="ss-muted" style={{ fontSize: 12 }}>{x.k}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {g.list.map(s => {
                const isOpen = open === s.email
                return (
                  <div key={s.email} className="ss-card" style={{ padding: 16, ...(!s.mentor_id ? { borderColor: '#F5B451' } : {}) }}>
                    <div className="st-head">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 220px' }}>
                        <Avatar name={s.name || s.email} size={38} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name || s.email.split('@')[0]}</div>
                          <div className="ss-muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.email}</div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 5 }}>
                            {s.offers.map(o => (
                              <span key={o.id} className="ss-pill" style={{ background: 'rgba(34,197,94,0.14)', color: '#86efac', border: '1px solid rgba(34,197,94,0.35)' }}>
                                🏆 {o.company}{o.ctc_lpa ? ` · ₹${o.ctc_lpa}L` : ''}
                              </span>
                            ))}
                            {s.quiet !== null && s.quiet >= QUIET_DAYS && (
                              <span className="ss-pill" style={{ background: '#FEF3C7', color: '#B45309', border: '1px solid #F5D98B' }}
                                title={s.nudged_at ? `Reminder emailed ${fmtWhen(s.nudged_at)}` : 'A reminder goes out with the 9 AM job'}>
                                ⚠ Quiet {s.quiet} days{s.nudged_at ? ' · nudged' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      {isAdmin ? <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '0 1 220px' }}><select className="ss-input" style={{ padding: '8px 12px', fontSize: 13, colorScheme: 'light' }}
                        value={s.mentor_id || ''} disabled={busy} onChange={e => assign(s, e.target.value)} aria-label="Allocated mentor">
                        <option value="">⚠ No mentor allocated</option>
                        {activeMentors.map(m => <option key={m.id} value={m.id}>Mentor: {m.name}</option>)}
                        {s.mentor_id && !activeMentors.some(m => m.id === s.mentor_id) && (
                          <option value={s.mentor_id}>Mentor: {mentorById.get(s.mentor_id)?.name || '?'} (removed)</option>
                        )}
                      </select>
                      {s.mentor_id && <select className="ss-input" style={{ padding: '8px 12px', fontSize: 13, colorScheme: 'light', ...(s.co_mentor_id ? {} : { color: '#57534B' }) }}
                        value={s.co_mentor_id || ''} disabled={busy} onChange={e => assignSecond(s, e.target.value)} aria-label="Second mentor">
                        <option value="">{s.co_mentor_id ? 'Remove second mentor' : '+ Add second mentor'}</option>
                        {activeMentors.filter(m => m.id !== s.mentor_id).map(m => <option key={m.id} value={m.id}>2nd: {m.name}</option>)}
                        {s.co_mentor_id && !activeMentors.some(m => m.id === s.co_mentor_id) && (
                          <option value={s.co_mentor_id}>2nd: {mentorById.get(s.co_mentor_id)?.name || '?'} (removed)</option>
                        )}
                      </select>}</div> : <span className="ss-pill" style={{ background: '#F4EFE4', color: '#57534B', fontSize: 12 }}>{s.cohortLabel}</span>}
                    </div>

                    <div className="st-grid">
                      <div>
                        <div className="st-k">1:1s connected</div>
                        <div className="st-v">{s.connected}{s.noShows > 0 && <span style={{ fontSize: 12, color: '#B45309', fontWeight: 600 }}> · {s.noShows} no-show</span>}</div>
                        {s.debriefs > 0 && (
                          <div style={{ fontSize: 12, marginTop: 3, color: '#57534B' }}>📝 {s.debriefs} interview debrief{s.debriefs === 1 ? '' : 's'}</div>
                        )}
                        {s.avg !== null && (
                          <div style={{ fontSize: 12, marginTop: 3, color: scoreColor(s.avg), fontWeight: 700 }}>★ {s.avg.toFixed(1)}/5 avg score</div>
                        )}
                        {s.actions.total > 0 && (
                          <div style={{ fontSize: 12, marginTop: 3, color: s.actions.done === s.actions.total ? '#0F7A55' : '#57534B' }}>
                            ✓ {s.actions.done}/{s.actions.total} action items ticked
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="st-k">Curriculum {s.done.size}/{ONE_ON_ONE_TYPES.length}</div>
                        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                          {ONE_ON_ONE_TYPES.map(t => (
                            <span key={t.id} title={`${t.week}. ${t.label}${s.done.has(t.id) ? ' ✓' : ''}`}
                              style={{ width: 14, height: 14, borderRadius: 4, background: s.done.has(t.id) ? '#0F7A55' : '#E6E0D3' }} />
                          ))}
                        </div>
                      </div>
                      <div style={{ gridColumn: 'span 2', minWidth: 0 }}>
                        <div className="st-k">Interview calls ({s.calls.length})</div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 5 }}>
                          {s.calls.length === 0 && <span className="ss-muted" style={{ fontSize: 13 }}>—</span>}
                          {s.calls.map(c => (
                            <span key={c.id} className="ss-pill" style={{ background: '#DCE4FF', color: '#1D3AB5', fontSize: 12, padding: '3px 9px' }}>
                              {c.company}{c.role && <span style={{ opacity: 0.6, fontWeight: 500 }}> · {c.role}</span>}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                      <span className="ss-muted" style={{ fontSize: 12.5 }}>
                        {s.upcoming?.mentor_slots
                          ? <>Next: <b style={{ color: '#1D3AB5' }}>{typeInfo(s.upcoming.session_type).label}</b> · {fmtWhen(s.upcoming.mentor_slots.starts_at)}</>
                          : 'No upcoming session'}
                      </span>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => setLogging({ email: s.email, name: s.name || s.email.split('@')[0], mentorId: s.mentor_id })}>Log a 1:1</button>
                        <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => setOpen(isOpen ? null : s.email)}>
                          {isOpen ? 'Hide history' : `History (${s.bookings.length})`}
                        </button>
                        <button className="ss-btn ss-btn-sm" onClick={() => openStudent(refs.find(r => r.email === s.email)!, refs)}>CV & notes</button>
                      </div>
                    </div>

                    {isOpen && (
                      <div style={{ marginTop: 12, borderTop: '1px solid #E6E0D3', paddingTop: 10 }}>
                        {s.bookings.length === 0 && <div className="ss-muted" style={{ fontSize: 13, padding: '6px 0' }}>No sessions yet.</div>}
                        {s.bookings.map(b => (
                          <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', fontSize: 13, flexWrap: 'wrap' }}>
                            <span style={{ width: 150, color: '#57534B' }}>{b.mentor_slots ? fmtWhen(b.mentor_slots.starts_at) : '—'}</span>
                            <span style={{ flex: '1 1 200px', minWidth: 0 }}>
                              {typeInfo(b.session_type).icon} {typeInfo(b.session_type).label}
                              {b.company && <span className="ss-muted"> · {b.role ? `${b.role} @ ` : ''}{b.company}{b.interviewer_name ? ` · interviewer ${b.interviewer_name}` : ''}{b.recruiter_name ? ` · recruiter ${b.recruiter_name}` : ''}</span>}
                              <span className="ss-muted"> · with {mentorById.get(b.mentor_id)?.name.split(' ')[0] || '—'}</span>
                            </span>
                            <AvgBadge scores={b.scores} />
                            <StatusPill status={b.status === 'booked' ? (sessionEnded(b) ? 'completed' : 'booked') : b.status} />
                          </div>
                        ))}
                        {isAdmin && (
                          <button onClick={() => remove(s)} disabled={busy} style={{ marginTop: 8, background: 'none', border: 'none', color: '#B42318', cursor: 'pointer', fontSize: 12.5, padding: 0 }}>
                            Remove from cohort
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}

      <section>
        <h2 className="ss-h2">🏆 Offers reported ({shownPlacements.length})</h2>
        {shownPlacements.length === 0 ? (
          <Empty>When a student taps &quot;I got an offer!&quot; on their dashboard, it shows up here. Approve the ones who opted in and they appear on beyond-campus.in/results.</Empty>
        ) : (
          <div className="ss-card" style={{ padding: 6 }}>
            {shownPlacements.map(p => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: 10, borderBottom: '1px solid #E6E0D3', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700 }}>
                    {p.company}{p.role && <span className="ss-muted" style={{ fontWeight: 500 }}> · {p.role}</span>}
                    {p.ctc_lpa && <span style={{ color: '#86efac' }}> · ₹{p.ctc_lpa} LPA</span>}
                  </div>
                  <div className="ss-muted" style={{ fontSize: 12.5 }}>{p.name || p.email} · {p.email} · {fmtWhen(p.created_at)}</div>
                  {p.quote && <div style={{ fontSize: 13, fontStyle: 'italic', color: '#121212', marginTop: 6, lineHeight: 1.6 }}>&ldquo;{p.quote}&rdquo;</div>}
                </div>
                {isAdmin && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {p.show_publicly ? (
                    p.approved
                      ? <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => approve(p, false)}>✓ On /results · Hide</button>
                      : <button className="ss-btn ss-btn-sm" disabled={busy} onClick={() => approve(p, true)}>Show on /results</button>
                  ) : <span className="ss-muted" style={{ fontSize: 12 }}>Private (didn&apos;t opt in)</span>}
                  <button onClick={() => deletePlacement(p)} disabled={busy} style={{ background: 'none', border: 'none', color: '#B42318', cursor: 'pointer', fontSize: 12.5 }}>Delete</button>
                </div>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
          <h2 className="ss-h2" style={{ margin: 0 }}>All interview calls ({interviews.length})</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {interviews.length > 0 && <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={exportCalls}>Download CSV</button>}
            {(team.debriefs || []).length > 0 && (
              <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={exportBank}>
                Question bank CSV ({(team.debriefs || []).reduce((n, d) => n + d.questions.length, 0)} questions)
              </button>
            )}
          </div>
        </div>
        {interviews.length === 0 ? (
          <Empty>Every time a student books a mock interview, the company, role, interviewer and recruiter land here automatically.</Empty>
        ) : (
          <div className="ss-card" style={{ padding: 6, maxHeight: 460, overflowY: 'auto' }}>
            {interviews.map(b => (
              <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderBottom: '1px solid #E6E0D3', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{b.company}{b.role && <span className="ss-muted" style={{ fontWeight: 500 }}> · {b.role}</span>}</div>
                  <div className="ss-muted" style={{ fontSize: 12 }}>
                    {b.mentee_name || b.mentee_email}
                    {b.interviewer_name && ` · interviewer ${b.interviewer_name}`}
                    {b.recruiter_name && ` · recruiter ${b.recruiter_name}`}
                    {b.mentor_slots && ` · mock ${fmtWhen(b.mentor_slots.starts_at)}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 12.5 }}>
                  {b.interviewer_linkedin && <a href={b.interviewer_linkedin} target="_blank" rel="noopener noreferrer" style={{ color: '#2B50E8' }}>LinkedIn</a>}
                  {b.jd_link && <a href={b.jd_link} target="_blank" rel="noopener noreferrer" style={{ color: '#2B50E8' }}>JD</a>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

const STUDENTS_CSS = `
  .st-stats { display:grid; grid-template-columns:repeat(var(--cols, 6), 1fr); gap:10px; margin-bottom:14px; }
  .st-head { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
  .st-grid { display:grid; grid-template-columns:120px 150px 1fr 1fr; gap:14px; margin-top:14px; padding-top:12px; border-top:1px solid #E6E0D3; }
  .st-k { font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:#57534B; }
  .st-v { font-size:20px; font-weight:800; margin-top:2px; }
  @media(max-width:700px) {
    .st-stats { grid-template-columns:1fr 1fr 1fr; }
    .st-grid { grid-template-columns:1fr 1fr; }
  }
`
