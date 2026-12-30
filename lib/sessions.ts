// 1:1 sessions — server-only helpers (roles + emails). Tables live in
// supabase/sessions-schema.sql and are only touched via the service role.
import { Resend } from 'resend'
import type { User } from '@supabase/supabase-js'
import { serviceClient } from '@/lib/tracker'
import { mentorIdsOf,
  addDays, doneTypes, fmtDateLabel, fmtWhen, gcalUrl, icsFile, istDate, istToIso, QUIET_DAYS, quietDays, SESSIONS_URL, SLOT_MINUTES,
  suggestedType, typeInfo,
  type Booking, type Mentor, type UrgentRequest,
} from '@/lib/sessions-shared'

export type Roles = {
  email: string
  isAdmin: boolean
  mentor: Mentor | null
  isMember: boolean
}

export async function getRoles(user: User): Promise<Roles> {
  const email = (user.email || '').toLowerCase()
  const svc = serviceClient()
  const [admin, mentor, member] = await Promise.all([
    svc.from('platform_admins').select('email').eq('email', email).maybeSingle(),
    svc.from('mentors').select('*').eq('email', email).eq('active', true).maybeSingle(),
    svc.from('cohort_members').select('email').eq('email', email).maybeSingle(),
  ])
  return {
    email,
    isAdmin: !!admin.data,
    mentor: (mentor.data as Mentor) || null,
    // admins and mentors can always see the booking page (handy for testing)
    isMember: !!member.data || !!admin.data || !!mentor.data,
  }
}

export function cleanEmail(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const e = v.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null
}

export function cleanUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null
  const s = v.trim()
  if (s.startsWith('/')) return s
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

// ── Emails ────────────────────────────────────────────────────────────
const resend = new Resend(process.env.RESEND_API_KEY ?? 'placeholder')
const FROM = 'Beyond Campus <bookings@beyond-campus.in>'

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

function shell(title: string, body: string) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#0B0B0F;font-family:Arial,sans-serif;">
<div style="max-width:540px;margin:0 auto;padding:32px 20px;">
  <div style="font-size:13px;font-weight:700;letter-spacing:2px;color:#93BBFF;margin-bottom:18px;">BEYOND CAMPUS</div>
  <div style="background:#111827;border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:28px;">
    <h1 style="font-size:22px;color:#fff;margin:0 0 16px;">${title}</h1>
    ${body}
  </div>
</div></body></html>`
}

const row = (k: string, v: string) =>
  `<tr><td style="padding:6px 0;color:rgba(255,255,255,0.45);font-size:14px;width:110px;vertical-align:top;">${k}</td><td style="padding:6px 0;color:#fff;font-size:14px;">${v}</td></tr>`

type MailCtx = {
  mentor: Pick<Mentor, 'name' | 'email' | 'meet_link'>
  menteeName: string
  menteeEmail: string
  startsAt: string
  durationMin: number
  topic: string
  resumeLink: string | null
  sessionType?: string | null
  company?: string | null
  role?: string | null
  interviewerLinkedin?: string | null
  jdLink?: string | null
  interviewerName?: string | null
  recruiterName?: string | null
}

type Attachment = { filename: string; content: string }

async function send(to: string, subject: string, html: string, attachments?: Attachment[], replyTo?: string) {
  try {
    await resend.emails.send({ from: FROM, to, subject, html, ...(attachments ? { attachments } : {}), ...(replyTo ? { replyTo } : {}) })
  } catch (e) {
    console.error('[sessions] email failed', to, e)
  }
}

const btn = (href: string, label: string, primary = false) =>
  `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:10px;font-weight:700;font-size:13px;text-decoration:none;${primary ? 'background:#4F7CFF;color:#fff;' : 'background:rgba(255,255,255,0.08);color:#fff;border:1px solid rgba(255,255,255,0.15);'}">${label}</a>`

/** Generic branded email (alumni intros etc.). `bodyHtml` must already be escaped. */
export async function emailSimple(to: string, subject: string, title: string, bodyHtml: string, cta?: { href: string; label: string }) {
  await send(to, subject, shell(esc(title), `<div style="color:rgba(255,255,255,0.8);font-size:15px;line-height:1.7;">${bodyHtml}</div>${cta ? `<div style="margin-top:18px;">${btn(cta.href, cta.label, true)}</div>` : ''}`))
}
export const escHtml = esc

const link = (u: string | null | undefined, label: string) => (u ? `<a href="${esc(u)}" style="color:#93BBFF;">${label}</a>` : '—')

/** Calendar event for one side of the session (title names the other person). */
function calendar(c: MailCtx, forWhom: 'mentee' | 'mentor') {
  const t = typeInfo(c.sessionType)
  const other = forWhom === 'mentee' ? c.mentor.name : c.menteeName
  const ev = {
    uid: `${c.startsAt}-${c.menteeEmail}`.replace(/[^a-zA-Z0-9]/g, ''),
    title: `${t.label} · ${other} (Beyond Campus)`,
    startsAt: c.startsAt,
    minutes: c.durationMin || SLOT_MINUTES,
    details: `${t.label} with ${other}.${c.mentor.meet_link ? `\nJoin: ${c.mentor.meet_link}` : ''}\nDetails: ${forWhom === 'mentee' ? SESSIONS_URL : 'https://www.beyond-campus.in/mentor'}`,
    location: c.mentor.meet_link,
  }
  return {
    button: btn(gcalUrl(ev), '📅 Add to Google Calendar'),
    file: { filename: 'beyond-campus-session.ics', content: Buffer.from(icsFile(ev)).toString('base64') },
  }
}

function mockRows(c: MailCtx) {
  if (c.sessionType !== 'mock') return ''
  return `${row('Interview', `${esc(c.role || '')} @ ${esc(c.company || '')}`)}${row('Interviewer', `${esc(c.interviewerName || '—')}${c.interviewerLinkedin ? ` · ${link(c.interviewerLinkedin, 'LinkedIn')}` : ''}`)}${row('Recruiter', esc(c.recruiterName || '—'))}${row('JD', link(c.jdLink, 'Open JD'))}`
}

export async function emailBooked(c: MailCtx) {
  const when = `${fmtWhen(c.startsAt)} IST`
  const t = typeInfo(c.sessionType)
  const meet = c.mentor.meet_link ? link(c.mentor.meet_link, esc(c.mentor.meet_link)) : 'Your mentor will share the link'
  const notes = c.topic ? row('Notes', esc(c.topic)) : ''
  const calMentee = calendar(c, 'mentee')
  const calMentor = calendar(c, 'mentor')
  await Promise.all([
    send(c.menteeEmail, `Confirmed: your ${t.label.toLowerCase()} with ${c.mentor.name}`, shell('Your 1:1 is booked ✅', `
      <table style="width:100%;border-collapse:collapse;">${row('Session', `${t.icon} ${esc(t.label)}`)}${row('Mentor', esc(c.mentor.name))}${row('When', when)}${row('Join link', meet)}${mockRows(c)}${notes}</table>
      <div style="margin-top:18px;">${calMentee.button}</div>
      <p style="color:rgba(255,255,255,0.5);font-size:13px;line-height:1.6;margin:10px 0 0;">We'll also email you a reminder on the morning of the session. Need to cancel? Do it at least 12 hours before from <a href="${SESSIONS_URL}" style="color:#93BBFF;">your sessions page</a> so someone else can take the slot.</p>`),
      [calMentee.file]),
    send(c.mentor.email, `New ${t.label.toLowerCase()}: ${c.menteeName} · ${fmtWhen(c.startsAt)}`, shell('A mentee booked your slot', `
      <table style="width:100%;border-collapse:collapse;">${row('Session', `${t.icon} ${esc(t.label)}`)}${row('Mentee', `${esc(c.menteeName)} (${esc(c.menteeEmail)})`)}${row('When', `${when} · ${c.durationMin || SLOT_MINUTES} min`)}${mockRows(c)}${notes}${row('Resume', link(c.resumeLink, 'Open resume'))}</table>
      <div style="margin-top:18px;">${calMentor.button}</div>
      <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:10px 0 0;">See all your bookings at <a href="https://www.beyond-campus.in/mentor" style="color:#93BBFF;">beyond-campus.in/mentor</a>.</p>`),
      [calMentor.file]),
  ])
}

/** Morning-of reminder, one email per side. */
async function emailReminder(c: MailCtx) {
  const t = typeInfo(c.sessionType)
  const time = `${fmtWhen(c.startsAt).split(' · ')[1]} IST`
  const join = c.mentor.meet_link ? btn(c.mentor.meet_link, 'Join call →', true) : ''
  await send(c.menteeEmail, `Today at ${time}: your ${t.label.toLowerCase()} with ${c.mentor.name}`, shell('Your 1:1 is today ⏰', `
    <table style="width:100%;border-collapse:collapse;">${row('Session', `${t.icon} ${esc(t.label)}`)}${row('Mentor', esc(c.mentor.name))}${row('Time', time)}</table>
    <div style="margin-top:18px;">${join}${btn(SESSIONS_URL, 'View session')}</div>
    <p style="color:rgba(255,255,255,0.5);font-size:13px;line-height:1.6;margin:10px 0 0;">Join a couple of minutes early, with your resume open and your questions ready.</p>`))
  await new Promise(r => setTimeout(r, 550)) // Resend rate limit
  await send(c.mentor.email, `Today at ${time}: ${c.menteeName} · ${t.label}`, shell('You have a 1:1 today', `
    <table style="width:100%;border-collapse:collapse;">${row('Session', `${t.icon} ${esc(t.label)}`)}${row('Mentee', esc(c.menteeName))}${row('Time', time)}${mockRows(c)}${c.topic ? row('Notes', esc(c.topic)) : ''}${row('Resume', link(c.resumeLink, 'Open resume'))}</table>
    <div style="margin-top:18px;">${join}${btn('https://www.beyond-campus.in/mentor', 'Open portal')}</div>`))
  await new Promise(r => setTimeout(r, 550))
}

export async function emailCancelled(c: MailCtx, by: 'mentee' | 'mentor') {
  const when = `${fmtWhen(c.startsAt)} IST`
  if (by === 'mentee') {
    await send(c.mentor.email, `Cancelled: ${c.menteeName} · ${fmtWhen(c.startsAt)}`, shell('A mentee cancelled', `
      <p style="color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;margin:0;">${esc(c.menteeName)} cancelled their session on <b>${when}</b>. The slot is open again for others to book.</p>`))
  } else {
    await send(c.menteeEmail, `Your 1:1 on ${fmtWhen(c.startsAt)} was cancelled`, shell('Your session was cancelled', `
      <p style="color:rgba(255,255,255,0.7);font-size:14px;line-height:1.6;margin:0 0 16px;">Sorry — ${esc(c.mentor.name)} can't make your session on <b>${when}</b>. Please pick another slot.</p>
      <a href="${SESSIONS_URL}" style="display:inline-block;padding:11px 20px;border-radius:10px;background:#4F7CFF;color:#fff;font-weight:700;font-size:14px;text-decoration:none;">Book another slot →</a>`))
  }
}

export async function emailActionItems(c: MailCtx, items: string) {
  await send(c.menteeEmail, `Your action items from ${c.mentor.name}`, shell('Next steps from your 1:1', `
    <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:0 0 12px;">From your session on ${fmtWhen(c.startsAt)} IST</p>
    <div style="white-space:pre-wrap;color:#fff;font-size:14px;line-height:1.7;background:rgba(79,124,255,0.08);border:1px solid rgba(79,124,255,0.2);border-radius:12px;padding:16px;">${esc(items)}</div>
    <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:16px 0 0;">They're also saved on <a href="${SESSIONS_URL}" style="color:#93BBFF;">your sessions page</a>.</p>`))
}

/** Mentor opened times just for this student (after a reschedule or an urgent request). */
export async function emailTimesOffered(o: {
  mentorName: string; menteeEmail: string; menteeName: string; times: string[]; note: string | null
  reason: 'reschedule' | 'urgent'; oldStartsAt?: string | null
}) {
  const first = (o.menteeName || '').split(' ')[0] || 'there'
  const mentorFirst = o.mentorName.split(' ')[0]
  const list = o.times.map(t => `<li style="margin:0 0 6px;">${esc(fmtWhen(t))} IST</li>`).join('')
  const intro = o.reason === 'reschedule'
    ? `${esc(mentorFirst)} needs to move your session${o.oldStartsAt ? ` on <b>${esc(fmtWhen(o.oldStartsAt))} IST</b>` : ''}. Your old booking is cancelled, so please pick a new time.`
    : `${esc(mentorFirst)} saw your urgent interview request and opened time to prep you.`
  const times = o.times.length
    ? `<p style="color:rgba(255,255,255,0.75);font-size:15px;line-height:1.7;margin:0 0 8px;">These times are <b style="color:#fff;">reserved only for you</b>:</p><ul style="color:#fff;font-size:15px;line-height:1.6;padding-left:20px;margin:0 0 16px;">${list}</ul>`
    : `<p style="color:rgba(255,255,255,0.75);font-size:15px;line-height:1.7;margin:0 0 16px;">Pick any open slot on your sessions page.</p>`
  const note = o.note ? `<div style="white-space:pre-wrap;color:#fff;font-size:14px;line-height:1.7;background:rgba(79,124,255,0.08);border:1px solid rgba(79,124,255,0.2);border-radius:12px;padding:14px;margin:0 0 16px;">${esc(o.note)}<div style="color:rgba(255,255,255,0.45);font-size:12.5px;margin-top:6px;">${esc(o.mentorName)}</div></div>` : ''
  const subject = o.reason === 'reschedule'
    ? `${mentorFirst} needs to reschedule your 1:1. Pick a new time`
    : `${mentorFirst} opened time for your interview prep`
  await send(o.menteeEmail, subject, shell(o.reason === 'reschedule' ? `Let's find a new time, ${esc(first)}` : `Time for your mock, ${esc(first)}`, `
    <p style="color:rgba(255,255,255,0.75);font-size:15px;line-height:1.7;margin:0 0 14px;">${intro}</p>
    ${times}${note}
    ${btn(SESSIONS_URL, o.times.length ? 'Book one of these times →' : 'Pick a new time →', true)}`))
}

/** Student asked for urgent time: details go to their mentor (replies go to the student). */
export async function emailUrgentToMentor(mentor: Pick<Mentor, 'name' | 'email'>, r: UrgentRequest) {
  const who = r.name || r.email
  const when = [r.interview_date ? fmtDateLabel(r.interview_date) : null, r.interview_time].filter(Boolean).join(' · ') || 'Not given'
  await send(mentor.email, `⚡ Urgent: ${who} has an interview at ${r.company} (${when})`, shell('A student has an urgent interview', `
    <p style="color:rgba(255,255,255,0.75);font-size:15px;line-height:1.7;margin:0 0 14px;">
      ${esc(who)} has a real interview coming up and none of your open slots work. Please open a couple of times for them (you can reserve them only for ${esc(who.split(' ')[0])}).
    </p>
    <table style="width:100%;border-collapse:collapse;">
      ${row('Student', `${esc(who)} (${esc(r.email)})`)}${row('Interview', `${esc(r.role)} @ ${esc(r.company)}`)}${row('When', esc(when))}
      ${row('Interviewer', `${esc(r.interviewer_name || '—')}${r.interviewer_linkedin ? ` · ${link(r.interviewer_linkedin, 'LinkedIn')}` : ''}`)}${row('Recruiter', esc(r.recruiter_name || '—'))}
      ${row('JD', link(r.jd_link, 'Open JD'))}${row('Resume', link(r.resume_link, 'Open resume'))}${r.notes ? row('Notes', esc(r.notes)) : ''}
    </table>
    <div style="margin-top:18px;">${btn('https://www.beyond-campus.in/mentor', 'Open times for them →', true)}</div>
    <p style="color:rgba(255,255,255,0.45);font-size:12.5px;margin:10px 0 0;">Reply to this email to reach ${esc(who.split(' ')[0])} directly.</p>`), undefined, r.email)
}

// ── Slots ─────────────────────────────────────────────────────────────

/**
 * Adds SLOT_MINUTES-long slots for a mentor at the given start instants, skipping
 * past times and anything that would overlap an existing (or another new) slot.
 * Existing slots are checked with their own stored length (older ones are 30 min).
 */
export async function insertSlots(mentorId: string, starts: string[], reservedFor?: string) {
  const svc = serviceClient()
  const now = Date.now()
  const gap = SLOT_MINUTES * 60_000
  const wanted = [...new Set(starts.map(s => new Date(s).getTime()))].filter(t => Number.isFinite(t) && t > now).sort((a, b) => a - b)
  if (!wanted.length) return 0
  const lookback = 3 * 60 * 60_000 // covers any existing slot long enough to reach into the range
  const { data: existing } = await svc.from('mentor_slots').select('starts_at, duration_min')
    .eq('mentor_id', mentorId).neq('status', 'closed')
    .gt('starts_at', new Date(wanted[0] - lookback).toISOString())
    .lt('starts_at', new Date(wanted[wanted.length - 1] + gap).toISOString())
  const taken = (existing || []).map(e => {
    const start = new Date(e.starts_at).getTime()
    return { start, end: start + (e.duration_min || SLOT_MINUTES) * 60_000 }
  })
  const rows: { mentor_id: string; starts_at: string; duration_min: number; reserved_for?: string }[] = []
  for (const t of wanted) {
    if (taken.some(x => t < x.end && x.start < t + gap)) continue
    taken.push({ start: t, end: t + gap })
    rows.push({ mentor_id: mentorId, starts_at: new Date(t).toISOString(), duration_min: SLOT_MINUTES, ...(reservedFor ? { reserved_for: reservedFor } : {}) })
  }
  if (!rows.length) return 0
  const { error } = await svc.from('mentor_slots').insert(rows)
  if (error) throw error
  return rows.length
}

/** Copies a mentor's live slots in [fromIso, toIso) forward by `days`. */
export async function copySlots(mentorId: string, fromIso: string, toIso: string, days: number) {
  const { data } = await serviceClient().from('mentor_slots').select('*')
    .eq('mentor_id', mentorId).neq('status', 'closed').gte('starts_at', fromIso).lt('starts_at', toIso)
  // one-off slots opened for a single student are not part of the weekly pattern
  const starts = ((data || []) as { starts_at: string; reserved_for?: string | null }[]).filter(p => !p.reserved_for).map(p => new Date(new Date(p.starts_at).getTime() + days * 86_400_000).toISOString())
  return starts.length ? insertSlots(mentorId, starts) : 0
}

// ── Daily job (rides on the 09:00 IST cron) ─────────────────────────────

/** Repeats weekly slots and sends morning-of reminders. Never throws. */
export async function runSessionsDaily() {
  const out = { repeated: 0, reminders: 0, nudged: 0, errors: 0 }
  const svc = serviceClient()
  const today = istDate()

  // 1. "Repeat every week": today's slots → same time next week.
  try {
    const { data: mentors } = await svc.from('mentors').select('id').eq('active', true).eq('repeat_weekly', true)
    for (const m of mentors || []) {
      out.repeated += await copySlots(m.id, istToIso(today, '00:00'), istToIso(addDays(today, 1), '00:00'), 7)
    }
  } catch (e) { out.errors++; console.error('[sessions] repeat failed', e) }

  // 2. Reminders for sessions later today.
  try {
    const { data } = await svc.from('session_bookings')
      .select('*, mentor_slots!inner(starts_at, duration_min), mentors(name, email, meet_link)')
      .eq('status', 'booked').is('reminder_sent_at', null)
      .gt('mentor_slots.starts_at', new Date().toISOString())
      .lt('mentor_slots.starts_at', istToIso(addDays(today, 1), '00:00'))
    for (const raw of data || []) {
      const b = raw as Booking & { mentors: Pick<Mentor, 'name' | 'email' | 'meet_link'> | null }
      if (!b.mentor_slots || !b.mentors) continue
      await svc.from('session_bookings').update({ reminder_sent_at: new Date().toISOString() }).eq('id', b.id)
      await emailReminder({
        mentor: b.mentors, menteeName: b.mentee_name || b.mentee_email, menteeEmail: b.mentee_email,
        startsAt: b.mentor_slots.starts_at, durationMin: b.mentor_slots.duration_min, topic: b.topic, resumeLink: b.resume_link,
        sessionType: b.session_type, company: b.company, role: b.role, interviewerLinkedin: b.interviewer_linkedin,
        jdLink: b.jd_link, interviewerName: b.interviewer_name, recruiterName: b.recruiter_name,
      })
      out.reminders++
    }
  } catch (e) { out.errors++; console.error('[sessions] reminders failed', e) }

  // 3. Quiet students: no 1:1 in QUIET_DAYS+ days and nothing booked → nudge them, tell their mentor.
  try {
    out.nudged = await nudgeQuietStudents()
  } catch (e) { out.errors++; console.error('[sessions] nudges failed', e) }

  return out
}

const NUDGE_CAP = 25 // per day, keeps us well inside the Resend free tier
const NUDGE_EVERY_DAYS = 7

async function nudgeQuietStudents(): Promise<number> {
  const svc = serviceClient()
  const now = Date.now()
  const [{ data: members }, { data: mentors }] = await Promise.all([
    svc.from('cohort_members').select('*').not('mentor_id', 'is', null),
    svc.from('mentors').select('id, name, email, active'),
  ])
  if (!members?.length) return 0
  const { data: bookings } = await svc.from('session_bookings')
    .select('mentee_email, status, session_type, mentor_slots(starts_at, duration_min)')
    .in('mentee_email', members.map(m => m.email)).neq('status', 'cancelled')
  const byEmail = new Map<string, Booking[]>()
  for (const b of (bookings || []) as unknown as Booking[]) byEmail.set(b.mentee_email, [...(byEmail.get(b.mentee_email) || []), b])
  const mentorById = new Map(((mentors || []) as Pick<Mentor, 'id' | 'name' | 'email' | 'active'>[]).map(m => [m.id, m]))

  type MemberRow = { email: string; name: string | null; mentor_id: string | null; co_mentor_id?: string | null; created_at: string; nudged_at: string | null }
  const due = (members as MemberRow[])
    .map(m => ({ ...m, quiet: quietDays(m.created_at, byEmail.get(m.email) || [], now) }))
    .filter(m => m.quiet !== null && m.quiet >= QUIET_DAYS)
    .filter(m => !m.nudged_at || now - new Date(m.nudged_at).getTime() >= NUDGE_EVERY_DAYS * 86_400_000)
    .map(m => ({ ...m, mentors: mentorIdsOf(m).map(id => mentorById.get(id)).filter((x): x is Pick<Mentor, 'id' | 'name' | 'email' | 'active'> => !!x?.active) }))
    .filter(m => m.mentors.length)
    .sort((a, b) => (b.quiet ?? 0) - (a.quiet ?? 0))
    .slice(0, NUDGE_CAP)

  const perMentor = new Map<string, { name: string; email: string; quiet: number; next: string }[]>()
  for (const m of due) {
    const withNames = m.mentors.map(x => x.name.split(' ')[0]).join(' or ')
    const next = suggestedType(doneTypes(byEmail.get(m.email) || []))
    const first = (m.name || m.email.split('@')[0]).split(' ')[0]
    await svc.from('cohort_members').update({ nudged_at: new Date().toISOString() }).eq('email', m.email)
    await send(m.email, `${first}, time for your next 1:1 with ${withNames}`, shell(`Let's keep your momentum going, ${esc(first)}`, `
      <p style="color:rgba(255,255,255,0.75);font-size:15px;line-height:1.7;margin:0 0 14px;">
        It's been <b style="color:#fff;">${m.quiet} days</b> since your last 1:1. Students who meet their mentor every week land offers much faster, so let's get the next one on the calendar.
      </p>
      ${next ? `<p style="color:rgba(255,255,255,0.75);font-size:15px;line-height:1.7;margin:0 0 18px;">Next up in your curriculum: <b style="color:#fff;">${next.icon} ${esc(next.label)}</b> (week ${next.week}).</p>` : ''}
      ${btn(SESSIONS_URL, 'Book my next 1:1 →', true)}
      <p style="color:rgba(255,255,255,0.4);font-size:12.5px;line-height:1.6;margin:16px 0 0;">Stuck on something or busy with interviews? Just reply and tell us. We'll help.</p>`))
    await new Promise(r => setTimeout(r, 550))
    for (const mentor of m.mentors) perMentor.set(mentor.id, [...(perMentor.get(mentor.id) || []), { name: m.name || m.email, email: m.email, quiet: m.quiet!, next: next?.label || 'any session' }])
  }

  for (const [mentorId, list] of perMentor) {
    const mentor = mentorById.get(mentorId)!
    const rows = list.map(s => row(esc(`${s.quiet} days`), `<b>${esc(s.name)}</b><br><span style="color:rgba(255,255,255,0.5);font-size:13px;">${esc(s.email)} · next: ${esc(s.next)}</span>`)).join('')
    await send(mentor.email, `${list.length} of your students ${list.length === 1 ? 'has' : 'have'} gone quiet`, shell('Students who could use a nudge', `
      <p style="color:rgba(255,255,255,0.75);font-size:15px;line-height:1.7;margin:0 0 14px;">
        These students haven't had a 1:1 in ${QUIET_DAYS}+ days and have nothing booked. We've emailed them a reminder. A quick WhatsApp from you usually gets them back.
      </p>
      <table style="width:100%;border-collapse:collapse;">${rows}</table>
      <div style="margin-top:18px;">${btn('https://www.beyond-campus.in/mentor', 'Open my dashboard →', true)}</div>`))
    await new Promise(r => setTimeout(r, 550))
  }
  return due.length
}
