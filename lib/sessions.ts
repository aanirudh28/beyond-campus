// 1:1 sessions — server-only helpers (roles + emails). Tables live in
// supabase/sessions-schema.sql and are only touched via the service role.
import { Resend } from 'resend'
import type { User } from '@supabase/supabase-js'
import { serviceClient } from '@/lib/tracker'
import { fmtWhen, SESSIONS_URL, typeInfo, type Mentor } from '@/lib/sessions-shared'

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

async function send(to: string, subject: string, html: string) {
  try {
    await resend.emails.send({ from: FROM, to, subject, html })
  } catch (e) {
    console.error('[sessions] email failed', to, e)
  }
}

export async function emailBooked(c: MailCtx) {
  const when = `${fmtWhen(c.startsAt)} IST`
  const t = typeInfo(c.sessionType)
  const link = (u: string | null | undefined, label: string) => (u ? `<a href="${esc(u)}" style="color:#93BBFF;">${label}</a>` : '—')
  const meet = c.mentor.meet_link ? link(c.mentor.meet_link, esc(c.mentor.meet_link)) : 'Your mentor will share the link'
  const mock = c.sessionType === 'mock'
    ? `${row('Interview', `${esc(c.role || '')} @ ${esc(c.company || '')}`)}${row('Interviewer', `${esc(c.interviewerName || '—')}${c.interviewerLinkedin ? ` · ${link(c.interviewerLinkedin, 'LinkedIn')}` : ''}`)}${row('Recruiter', esc(c.recruiterName || '—'))}${row('JD', link(c.jdLink, 'Open JD'))}`
    : ''
  const notes = c.topic ? row('Notes', esc(c.topic)) : ''
  await Promise.all([
    send(c.menteeEmail, `Confirmed: your ${t.label.toLowerCase()} with ${c.mentor.name}`, shell('Your 1:1 is booked ✅', `
      <table style="width:100%;border-collapse:collapse;">${row('Session', `${t.icon} ${esc(t.label)}`)}${row('Mentor', esc(c.mentor.name))}${row('When', when)}${row('Join link', meet)}${mock}${notes}</table>
      <p style="color:rgba(255,255,255,0.5);font-size:13px;line-height:1.6;margin:18px 0 0;">Need to cancel? Do it at least 12 hours before from <a href="${SESSIONS_URL}" style="color:#93BBFF;">your sessions page</a> so someone else can take the slot.</p>`)),
    send(c.mentor.email, `New ${t.label.toLowerCase()}: ${c.menteeName} · ${fmtWhen(c.startsAt)}`, shell('A mentee booked your slot', `
      <table style="width:100%;border-collapse:collapse;">${row('Session', `${t.icon} ${esc(t.label)}`)}${row('Mentee', `${esc(c.menteeName)} (${esc(c.menteeEmail)})`)}${row('When', `${when} · 30 min`)}${mock}${notes}${row('Resume', link(c.resumeLink, 'Open resume'))}</table>
      <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:18px 0 0;">See all your bookings at <a href="https://www.beyond-campus.in/mentor" style="color:#93BBFF;">beyond-campus.in/mentor</a>.</p>`)),
  ])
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
