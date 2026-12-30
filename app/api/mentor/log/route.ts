export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { cleanEmail, getRoles } from '@/lib/sessions'
import { mentorIdsOf, BOOKABLE_TYPES, istDate, SLOT_MINUTES } from '@/lib/sessions-shared'

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })
const NO_USER = '00000000-0000-0000-0000-000000000000'

/**
 * Records a 1:1 that already happened outside the booking page (a phone call, WhatsApp).
 * Founders can log for any mentor; a mentor logs their own calls with their own students.
 * Sends no emails.
 */
export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return fail('Please log in again.', 401)
  const roles = await getRoles(user)
  if (!roles.isAdmin && !roles.mentor) return fail('Only mentors can do this.', 403)

  const body = await req.json().catch(() => ({}))
  const str = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 120) : '')
  const email = cleanEmail(body.email)
  const type = BOOKABLE_TYPES.find(t => t.id === body.type)
  const startMs = typeof body.startsAt === 'string' ? Date.parse(body.startsAt) : NaN
  const mentorId = roles.isAdmin ? str(body.mentorId) : roles.mentor!.id
  const isMock = type?.id === 'mock'
  const company = isMock ? str(body.company) : ''
  const role = isMock ? str(body.role) : ''
  if (!email || !type || !mentorId || Number.isNaN(startMs)) return fail('Pick the session, mentor, date and time.', 400)
  if (isMock && !company) return fail('Add the company for the mock interview.', 400)
  if (startMs + SLOT_MINUTES * 60_000 > Date.now()) return fail('Only sessions that have already finished can be logged.', 400)

  const svc = serviceClient()
  try {
    const [member, mentor, existing] = await Promise.all([
      svc.from('cohort_members').select('*').eq('email', email).maybeSingle(),
      svc.from('mentors').select('id').eq('id', mentorId).maybeSingle(),
      svc.from('session_bookings').select('mentee_user_id, mentor_id, session_type, company, mentor_slots(starts_at)')
        .eq('mentee_email', email).neq('status', 'cancelled'),
    ])
    if (member.error || mentor.error || existing.error) throw member.error || mentor.error || existing.error
    if (!member.data || (!roles.isAdmin && !mentorIdsOf(member.data).includes(mentorId))) return fail('You can only log sessions for your own students.', 403)
    if (!mentor.data) return fail('Mentor not found.', 404)

    const startsAt = new Date(startMs).toISOString()
    const rows = (existing.data || []) as unknown as { mentee_user_id: string; mentor_id: string; session_type: string | null; company: string | null; mentor_slots: { starts_at: string } | null }[]
    const same = rows.some(b => b.mentor_id === mentorId && b.session_type === type.id && b.mentor_slots
      && istDate(b.mentor_slots.starts_at) === istDate(startsAt) && (b.company || '').toLowerCase() === company.toLowerCase())
    if (same) return fail('This session is already recorded for that day.', 409)

    // 'closed' keeps it off the mentor's week and out of the weekly repeat
    const slot = await svc.from('mentor_slots')
      .insert({ mentor_id: mentorId, starts_at: startsAt, duration_min: SLOT_MINUTES, status: 'closed' }).select('id').single()
    if (slot.error) throw slot.error
    const { error } = await svc.from('session_bookings').insert({
      slot_id: slot.data.id, mentor_id: mentorId, mentee_email: email, mentee_name: member.data.name,
      // a student who never booked may not have an account yet; sessions are matched by email
      mentee_user_id: rows[0]?.mentee_user_id || NO_USER,
      topic: '', status: 'completed', session_type: type.id, company: company || null, role: role || null,
    })
    if (error) {
      await svc.from('mentor_slots').delete().eq('id', slot.data.id)
      throw error
    }
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[mentor/log] failed', e)
    return fail('Could not log this session. Please try again.', 500)
  }
}
