// 1:1 sessions — helpers shared by the browser pages and the API routes.
// Everything is expressed in IST (Asia/Kolkata, fixed +05:30, no DST).

export const IST = 'Asia/Kolkata'
export const MENTEE_CANCEL_CUTOFF_HOURS = 12
export const SESSIONS_URL = 'https://www.beyond-campus.in/sessions'

export type Mentor = {
  id: string
  email: string
  name: string
  title: string | null
  photo_url: string | null
  meet_link: string | null
  active: boolean
}

export type Slot = {
  id: string
  mentor_id: string
  starts_at: string
  duration_min: number
  status: 'open' | 'booked' | 'closed'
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
