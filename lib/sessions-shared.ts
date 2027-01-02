// 1:1 sessions — helpers shared by the browser pages and the API routes.
// Everything is expressed in IST (Asia/Kolkata, fixed +05:30, no DST).

export const IST = 'Asia/Kolkata'
export const MENTEE_CANCEL_CUTOFF_HOURS = 12
/** Students must book at least this long before a slot starts, so mentors get time to prepare. */
export const BOOKING_NOTICE_HOURS = 10
export const SESSIONS_URL = 'https://www.beyond-campus.in/sessions'
/** Every new slot is 20 minutes (was 30 until Dec 2026; older slots keep their stored duration_min). Mentees never pick a length. */
export const SLOT_MINUTES = 20

/**
 * The 1:1 sessions promised in the cohort curriculum, one per week.
 * Completing one ticks it off on the mentee's dashboard. 'other' is
 * bookable but doesn't count towards the curriculum.
 * To rename/reorder: edit labels here (keep the ids — they're stored in the DB).
 */
// The cohort curriculum, in order (Dec 2026). Ids are stored on bookings, so never rename one:
// 'targeting' is the old "Target list" slot, now Company research. `group` = a cohort-wide
// session (not booked 1:1), shown in the curriculum but not counted in 1:1 progress.
export const SESSION_TYPES = [
  { id: 'resume',     week: 1, icon: '📄', label: 'Resume review',                  hint: 'Line-by-line feedback on your resume', group: false },
  { id: 'targeting',  week: 2, icon: '🔎', label: 'Company research',               hint: 'Which companies fit you, and what each one looks for', group: false },
  { id: 'outreach',   week: 3, icon: '📧', label: 'Outreach review',                hint: 'Cold emails, LinkedIn DMs, follow-ups', group: false },
  { id: 'profiles',   week: 4, icon: '🔗', label: 'LinkedIn & Naukri optimisation', hint: 'Make recruiters find you', group: false },
  { id: 'guesstimate',week: 5, icon: '🧮', label: 'Guesstimate practice',           hint: 'Live guesstimate with feedback', group: false },
  { id: 'case',       week: 6, icon: '🧩', label: 'Case practice',                  hint: 'Live case interview with feedback', group: false },
  { id: 'hr',         week: 7, icon: '🤝', label: 'HR & behavioural prep',          hint: 'Tell me about yourself, strengths, why this company', group: false },
  { id: 'guest',      week: 8, icon: '🎙️', label: 'Guest session',                  hint: 'Group session with a guest from the industry', group: true },
] as const
/** The curriculum sessions a student books 1:1 (progress is counted out of these). */
export const ONE_ON_ONE_TYPES = SESSION_TYPES.filter(t => !t.group)
/** Bookable any time, outside the weekly order. */
export const MOCK_TYPE = { id: 'mock', week: 0, icon: '🎤', label: 'Mock interview', hint: 'For a real interview call you have', group: false } as const
export const OTHER_TYPE = { id: 'other', week: 0, icon: '💬', label: 'Something else', hint: 'Any other doubt', group: false } as const
// retired, kept so past bookings still show their name
const LEGACY_TYPES = [{ id: 'offer', week: 0, icon: '🏁', label: 'Offers & next steps', hint: '', group: false }] as const
export type SessionTypeId = (typeof SESSION_TYPES)[number]['id'] | 'mock' | 'other'
export const BOOKABLE_TYPES = [...ONE_ON_ONE_TYPES, MOCK_TYPE, OTHER_TYPE]
export const ALL_TYPES = [...SESSION_TYPES, MOCK_TYPE, ...LEGACY_TYPES, OTHER_TYPE]
export function typeInfo(id: string | null | undefined) {
  return ALL_TYPES.find(t => t.id === id) || OTHER_TYPE
}

export type Mentor = {
  id: string
  email: string
  name: string
  title: string | null
  photo_url: string | null
  meet_link: string | null
  active: boolean
  repeat_weekly?: boolean
}

/** A student's mentors, main one first. co_mentor_id is missing until sessions-v9.sql has been run. */
export function mentorIdsOf(m: { mentor_id?: string | null; co_mentor_id?: string | null } | null | undefined): string[] {
  return [...new Set([m?.mentor_id, m?.co_mentor_id].filter((id): id is string => !!id))]
}

export type Slot = {
  id: string
  mentor_id: string
  starts_at: string
  duration_min: number
  status: 'open' | 'booked' | 'closed'
  /** set when a mentor opened this slot for one student only (reschedule / urgent interview) */
  reserved_for?: string | null
}

/**
 * Is there still enough notice to book this slot? Times a mentor reserved for one
 * student (reschedule / urgent interview) are exempt: the mentor picked that time themselves.
 */
export function hasBookingNotice(s: { starts_at: string; reserved_for?: string | null }, now = Date.now()): boolean {
  const notice = s.reserved_for ? 0 : BOOKING_NOTICE_HOURS * 3_600_000
  return new Date(s.starts_at).getTime() - now >= notice
}

/** A student's "urgent interview, no slot works" request to their mentor. */
export type UrgentRequest = {
  id: string
  mentor_id: string | null
  email: string
  name: string | null
  company: string
  role: string
  interviewer_name: string | null
  recruiter_name: string | null
  interviewer_linkedin: string | null
  jd_link: string | null
  interview_date: string | null
  interview_time: string | null
  notes: string | null
  resume_link: string | null
  status: 'open' | 'handled'
  created_at: string
}

/** One CV link a student attached, and the booking it came with. */
export type StudentCv = { url: string; at: string; from: string }

export const NOTE_MAX = 20_000

/** GET /api/mentor/student: a student's CVs and the caller's notes on them. */
export type StudentFile = {
  email: string
  name: string
  cohort: string | null
  cvs: StudentCv[]
  /** 'setup' = supabase/mentor-notes.sql hasn't been run yet */
  notes: 'ok' | 'setup' | 'error'
  /** null when the caller isn't a mentor (founders can still read) */
  note: { body: string; rev: number } | null
  otherNotes: { mentor: string; body: string; at: string }[]
}

export type BookingStatus = 'booked' | 'completed' | 'no_show' | 'cancelled'

export type Booking = {
  id: string
  slot_id: string
  mentor_id: string
  mentee_email: string
  mentee_name: string | null
  topic: string
  resume_link: string | null
  status: BookingStatus
  cancelled_by: string | null
  action_items: string | null
  session_type: string | null
  company: string | null
  role: string | null
  interviewer_linkedin: string | null
  jd_link: string | null
  interviewer_name?: string | null
  recruiter_name?: string | null
  action_done?: string[] | null
  scores?: Scores | null
  created_at: string
  mentor_slots: { starts_at: string; duration_min: number } | null
}

/** 'YYYY-MM-DD' for the IST calendar day of an instant. */
export function istDate(d: Date | string = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(typeof d === 'string' ? new Date(d) : d)
}

/** Shift a 'YYYY-MM-DD' date by n days (calendar arithmetic, timezone-free). */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** Monday ('YYYY-MM-DD') of the IST week containing `date`. */
export function mondayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sun
  return addDays(date, dow === 0 ? -6 : 1 - dow)
}

/** An IST wall-clock date + 'HH:MM' as an absolute ISO instant. */
export function istToIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00+05:30`).toISOString()
}

export function fmtTime(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', { timeZone: IST, hour: 'numeric', minute: '2-digit', hour12: true })
    .format(new Date(iso)).replace(/\s/g, ' ').toUpperCase()
}

export function fmtDay(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', { timeZone: IST, weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(iso))
}

/** e.g. 'Mon 8 Dec · 7:00 PM' */
export function fmtWhen(iso: string): string {
  return `${fmtDay(iso)} · ${fmtTime(iso)}`
}

/** Label for a 'YYYY-MM-DD' day, e.g. 'Mon 8 Dec'. */
export function fmtDateLabel(date: string): string {
  return fmtDay(`${date}T12:00:00+05:30`)
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('')
}

export function sessionEnded(b: Pick<Booking, 'mentor_slots'>): boolean {
  if (!b.mentor_slots) return true
  return new Date(b.mentor_slots.starts_at).getTime() + b.mentor_slots.duration_min * 60_000 <= Date.now()
}

/** A session counts as done once it has happened (and wasn't a no-show/cancel). */
export function countsAsDone(b: Pick<Booking, 'status' | 'mentor_slots'>): boolean {
  return b.status === 'completed' || (b.status === 'booked' && sessionEnded(b))
}

/** Curriculum session ids this mentee has completed. */
/** Curriculum 1:1s this student has completed (mock interviews and 'other' don't count). */
export function doneTypes(bookings: Pick<Booking, 'status' | 'mentor_slots' | 'session_type'>[]): Set<string> {
  const ids = new Set<string>(ONE_ON_ONE_TYPES.map(t => t.id))
  return new Set(bookings.filter(countsAsDone).map(b => b.session_type || 'other').filter(t => ids.has(t)))
}

/** 'HH:MM' (24h) wall-clock time in IST for an instant. */
export function istHM(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: IST, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(iso))
  const h = parts.find(p => p.type === 'hour')?.value ?? '00'
  const m = parts.find(p => p.type === 'minute')?.value ?? '00'
  return `${h}:${m}`
}

const calStamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** "Add to Google Calendar" link for a session. */
export function gcalUrl(o: { title: string; startsAt: string; minutes: number; details?: string; location?: string | null }): string {
  const start = new Date(o.startsAt).getTime()
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: o.title,
    dates: `${calStamp(start)}/${calStamp(start + o.minutes * 60_000)}`,
    details: o.details || '',
    location: o.location || '',
  })
  return `https://calendar.google.com/calendar/render?${p.toString()}`
}

/** .ics file contents (Apple/Outlook calendars). */
export function icsFile(o: { uid: string; title: string; startsAt: string; minutes: number; details?: string; location?: string | null }): string {
  const start = new Date(o.startsAt).getTime()
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => `\\${m}`)
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Beyond Campus//Sessions//EN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${o.uid}@beyond-campus.in`,
    `DTSTAMP:${calStamp(start)}`,
    `DTSTART:${calStamp(start)}`,
    `DTEND:${calStamp(start + o.minutes * 60_000)}`,
    `SUMMARY:${esc(o.title)}`,
    `DESCRIPTION:${esc(o.details || '')}`,
    `LOCATION:${esc(o.location || '')}`,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Session in 15 minutes', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
}

/** First curriculum session not done yet (mock interviews need a real call, so never suggested). */
export function suggestedType(done: Set<string>) {
  return ONE_ON_ONE_TYPES.find(t => !done.has(t.id)) || null
}

/** Split a mentor's action-items text into individual tickable lines (bullets / numbering stripped). */
export function actionLines(text: string | null | undefined): string[] {
  return (text || '').split('\n')
    .map(l => l.trim().replace(/^(\d+[.)]|[-*•✓]|\[\s?\])\s*/, '').trim())
    .filter(Boolean)
}

/** How many of a booking's action items the student has ticked. */
export function actionProgress(b: { action_items: string | null; action_done?: string[] | null }) {
  const lines = actionLines(b.action_items)
  const done = new Set(b.action_done || [])
  return { total: lines.length, done: lines.filter(l => done.has(l)).length }
}

// ── Interview scores (mentor rates mock / case / guesstimate sessions 1-5) ──
export const SCORED_TYPES = ['mock', 'case', 'guesstimate'] as const
export const SCORE_KEYS = [
  { id: 'communication', label: 'Communication' },
  { id: 'structure', label: 'Structure' },
  { id: 'problem_solving', label: 'Problem solving' },
  { id: 'confidence', label: 'Confidence' },
] as const
export type ScoreKey = (typeof SCORE_KEYS)[number]['id']
export type Scores = Partial<Record<ScoreKey, number>>

export function isScoredType(t: string | null | undefined): boolean {
  return !!t && (SCORED_TYPES as readonly string[]).includes(t)
}

/** Average of the filled-in scores, 1 decimal; null if none. */
export function avgScore(s: Scores | null | undefined): number | null {
  const v = Object.values(s || {}).filter((n): n is number => typeof n === 'number')
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null
}

// ── Quiet students ──
export const QUIET_DAYS = 10

/** Days since a cohort member's last 1:1 (or since joining), or null if they have one coming up. */
export function quietDays(
  joinedAt: string,
  bookings: Pick<Booking, 'status' | 'mentor_slots'>[],
  now = Date.now(),
): number | null {
  if (bookings.some(b => b.status === 'booked' && !sessionEnded(b))) return null
  const last = bookings
    .filter(b => b.status !== 'cancelled' && b.mentor_slots)
    .map(b => new Date(b.mentor_slots!.starts_at).getTime())
    .filter(t => t <= now)
  const since = Math.max(new Date(joinedAt).getTime(), ...last)
  return Math.floor((now - since) / 86_400_000)
}
