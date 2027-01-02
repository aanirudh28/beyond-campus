export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles, cleanUrl, emailBooked, emailCancelled, emailUrgentToMentor } from '@/lib/sessions'
import { actionLines, hasBookingNotice, mentorIdsOf, BOOKABLE_TYPES, BOOKING_NOTICE_HOURS, MENTEE_CANCEL_CUTOFF_HOURS, sessionEnded, type Booking, type Mentor, type Slot, type UrgentRequest } from '@/lib/sessions-shared'

const BOOKING_SELECT = '*, mentor_slots(starts_at, duration_min)'

// Mentee view: open slots across active mentors + the caller's own bookings.
export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  if (!roles.isMember) return NextResponse.json({ member: false, email: roles.email })

  const svc = serviceClient()
  const horizon = new Date(Date.now() + 28 * 86_400_000).toISOString()
  const [mentorsRes, slotsRes, bookingsRes, memberRes, urgentRes] = await Promise.all([
    svc.from('mentors').select('*').order('created_at'),
    svc.from('mentor_slots').select('*')
      .eq('status', 'open').gt('starts_at', new Date().toISOString()).lt('starts_at', horizon)
      .order('starts_at'),
    svc.from('session_bookings').select(BOOKING_SELECT).eq('mentee_email', roles.email)
      .order('created_at', { ascending: false }).limit(50),
    svc.from('cohort_members').select('*').eq('email', roles.email).maybeSingle(),
    // errors (table not created yet) just mean no request
    svc.from('urgent_requests').select('*').eq('email', roles.email).eq('status', 'open').order('created_at', { ascending: false }).limit(1),
  ])

  const allMentors = (mentorsRes.data || []) as Mentor[]
  const byId = new Map(allMentors.map(m => [m.id, m]))
  // Cohort members only see the mentor(s) they're allocated to. Founders/mentors
  // without a cohort row (testing) see everyone.
  const allocated = mentorIdsOf(memberRes.data)
  const restricted = !!memberRes.data
  const mentors = allMentors.filter(m => m.active && (!restricted || allocated.includes(m.id)))
  const visible = new Set(mentors.map(m => m.id))
  const bookings = ((bookingsRes.data || []) as Booking[]).map(b => {
    const m = byId.get(b.mentor_id)
    const live = b.status === 'booked' && !sessionEnded(b)
    return {
      ...b,
      mentor: m ? { name: m.name, title: m.title, photo_url: m.photo_url, meet_link: live ? m.meet_link : null } : null,
    }
  })

  return NextResponse.json({
    member: true,
    email: roles.email,
    unallocated: restricted && !mentors.length,
    mentors: mentors.map(m => ({ id: m.id, name: m.name, title: m.title, photo_url: m.photo_url })),
    // slots a mentor reserved for someone else are hidden; ones reserved for you are flagged.
    // open slots starting too soon to book are hidden as well
    slots: ((slotsRes.data || []) as Slot[])
      .filter(s => visible.has(s.mentor_id) && (!s.reserved_for || s.reserved_for.toLowerCase() === roles.email) && hasBookingNotice(s))
      .map(s => ({ id: s.id, mentor_id: s.mentor_id, starts_at: s.starts_at, duration_min: s.duration_min, status: s.status, reserved: !!s.reserved_for })),
    bookings,
    urgent: (!urgentRes.error && urgentRes.data?.[0]) || null,
  })
}

export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  if (!roles.isMember) return NextResponse.json({ error: 'Only cohort members can book sessions.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const svc = serviceClient()

  if (body.action === 'book') {
    const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
    const type = BOOKABLE_TYPES.some(t => t.id === body.sessionType) ? String(body.sessionType) : null
    if (!type) return NextResponse.json({ error: 'Pick what the session is for.' }, { status: 400 })
    if (typeof body.slotId !== 'string') return NextResponse.json({ error: 'Pick a slot.' }, { status: 400 })
    const topic = str(body.topic, 1000)
    const resume = cleanUrl(body.resumeLink)
    const isMock = type === 'mock'
    const company = isMock ? str(body.company, 120) : ''
    const role = isMock ? str(body.role, 120) : ''
    const interviewerName = isMock ? str(body.interviewerName, 120) : ''
    const recruiterName = isMock ? str(body.recruiterName, 120) : ''
    if (isMock && (!company || !role || !interviewerName || !recruiterName)) {
      return NextResponse.json({ error: 'Add the company, role, interviewer and recruiter for your mock interview.' }, { status: 400 })
    }
    const interviewer = isMock ? cleanUrl(body.interviewerLinkedin) : null
    const jd = isMock ? cleanUrl(body.jdLink) : null
    if (type === 'other' && topic.length < 5) return NextResponse.json({ error: 'Tell your mentor what you want help with.' }, { status: 400 })

    const { data: member } = await svc.from('cohort_members').select('*').eq('email', roles.email).maybeSingle()
    const name: string = member?.name || user.user_metadata?.full_name || user.user_metadata?.name || roles.email.split('@')[0]
    if (member) {
      const allocated = mentorIdsOf(member)
      if (!allocated.length) return NextResponse.json({ error: 'You have not been allocated a mentor yet. We will assign one soon.' }, { status: 403 })
      const { data: target } = await svc.from('mentor_slots').select('mentor_id').eq('id', body.slotId).maybeSingle()
      if (!target || !allocated.includes(target.mentor_id)) return NextResponse.json({ error: 'You can only book slots with your allocated mentor.' }, { status: 403 })
    }
    const { data: slotRow } = await svc.from('mentor_slots').select('*').eq('id', body.slotId).maybeSingle()
    const reservedFor = (slotRow as Slot | null)?.reserved_for
    if (reservedFor && reservedFor.toLowerCase() !== roles.email) return NextResponse.json({ error: 'This slot is no longer available.' }, { status: 409 })
    // the page hides these, but it may have been open for hours
    if (slotRow && !hasBookingNotice(slotRow as Slot)) {
      return NextResponse.json({ error: `Sessions must be booked at least ${BOOKING_NOTICE_HOURS} hours before they start. Please pick a later slot.` }, { status: 409 })
    }

    const { data: bookingId, error } = await svc.rpc('book_mentor_slot', {
      p_slot_id: body.slotId, p_user_id: user.id, p_email: roles.email, p_name: name,
      p_topic: topic, p_resume: resume, p_type: type,
      p_company: company || null, p_role: role || null, p_interviewer: interviewer, p_jd: jd,
    })
    if (error) {
      const msg = error.message || ''
      if (msg.includes('HAS_UPCOMING')) return NextResponse.json({ error: 'You already have an upcoming session. You can book the next one after it.' }, { status: 409 })
      if (msg.includes('SLOT_TAKEN') || msg.includes('duplicate')) return NextResponse.json({ error: 'Someone just booked this slot. Please pick another one.' }, { status: 409 })
      if (msg.includes('SLOT_PAST') || msg.includes('SLOT_NOT_FOUND')) return NextResponse.json({ error: 'This slot is no longer available.' }, { status: 409 })
      console.error('[sessions] book failed', error)
      return NextResponse.json({ error: 'Could not book. Please try again.' }, { status: 500 })
    }
    if (isMock && bookingId) {
      await svc.from('session_bookings').update({ interviewer_name: interviewerName, recruiter_name: recruiterName }).eq('id', bookingId)
      // a mock got booked, so any open urgent request is taken care of
      await svc.from('urgent_requests').update({ status: 'handled' }).eq('email', roles.email).eq('status', 'open')
    }

    const { data: slot } = await svc.from('mentor_slots').select('starts_at, duration_min, mentors(name, email, meet_link)').eq('id', body.slotId).single()
    const mentor = slot?.mentors as unknown as Pick<Mentor, 'name' | 'email' | 'meet_link'> | null
    if (slot && mentor) {
      await emailBooked({
        mentor, menteeName: name, menteeEmail: roles.email, startsAt: slot.starts_at, durationMin: slot.duration_min, topic, resumeLink: resume,
        sessionType: type, company, role, interviewerLinkedin: interviewer, jdLink: jd, interviewerName, recruiterName,
      })
    }
    return NextResponse.json({ ok: true })
  }

  // No slot works and the interview is soon: tell the allocated mentor(s) so they can open time.
  if (body.action === 'urgent') {
    const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
    const company = str(body.company, 120), role = str(body.role, 120)
    const interviewerName = str(body.interviewerName, 120), recruiterName = str(body.recruiterName, 120)
    const date = /^\d{4}-\d{2}-\d{2}$/.test(str(body.interviewDate, 10)) ? str(body.interviewDate, 10) : ''
    if (!company || !role || !interviewerName || !recruiterName || !date) {
      return NextResponse.json({ error: 'Add the company, role, interviewer, recruiter and interview date.' }, { status: 400 })
    }
    const { data: member } = await svc.from('cohort_members').select('*').eq('email', roles.email).maybeSingle()
    const allocated = mentorIdsOf(member)
    if (!allocated.length) return NextResponse.json({ error: 'You have not been allocated a mentor yet. Message us on WhatsApp.' }, { status: 403 })
    const { data: found } = await svc.from('mentors').select('id, name, email, active').in('id', allocated)
    // anyone still active; if none are, fall back to whoever is on record
    const reachable = (found || []).some(m => m.active) ? found!.filter(m => m.active) : found || []
    const mentor = reachable.find(m => m.id === allocated[0]) || reachable[0]
    if (!mentor) return NextResponse.json({ error: 'Could not find your mentor. Message us on WhatsApp.' }, { status: 404 })

    const req: Omit<UrgentRequest, 'id' | 'status' | 'created_at'> = {
      mentor_id: mentor.id, email: roles.email, name: member?.name || null, company, role,
      interviewer_name: interviewerName, recruiter_name: recruiterName,
      interviewer_linkedin: cleanUrl(body.interviewerLinkedin), jd_link: cleanUrl(body.jdLink),
      interview_date: date, interview_time: str(body.interviewTime, 20) || null,
      notes: str(body.notes, 1000) || null, resume_link: cleanUrl(body.resumeLink),
    }
    const { data: open } = await svc.from('urgent_requests').select('id, created_at').eq('email', roles.email).eq('status', 'open')
      .gt('created_at', new Date(Date.now() - 6 * 3_600_000).toISOString()).limit(1)
    if (open?.length) return NextResponse.json({ error: 'You already sent an urgent request in the last few hours. Your mentor has it. For anything more, message them on WhatsApp.' }, { status: 429 })
    const { data: saved, error } = await svc.from('urgent_requests').insert(req).select('*').single()
    if (error) console.error('[sessions] urgent request not stored (run sessions-v8.sql?)', error)
    const request = (saved as UrgentRequest) || { ...req, id: '', status: 'open', created_at: new Date().toISOString() }
    for (const m of reachable) await emailUrgentToMentor(m, request)
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'toggle_action') {
    const item = typeof body.item === 'string' ? body.item.trim() : ''
    const { data: b } = await svc.from('session_bookings').select('id, action_items, action_done')
      .eq('id', body.bookingId).eq('mentee_email', roles.email).maybeSingle()
    if (!b || !item || !actionLines(b.action_items).includes(item)) {
      return NextResponse.json({ error: 'Action item not found.' }, { status: 404 })
    }
    const lines = actionLines(b.action_items)
    const set = new Set<string>((b.action_done || []).filter((l: string) => lines.includes(l)))
    if (body.done) set.add(item); else set.delete(item)
    const actionDone = [...set]
    const { error } = await svc.from('session_bookings').update({ action_done: actionDone }).eq('id', b.id)
    if (error) return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 })
    return NextResponse.json({ ok: true, actionDone })
  }

  if (body.action === 'cancel') {
    const { data: b } = await svc.from('session_bookings').select(BOOKING_SELECT)
      .eq('id', body.bookingId).eq('mentee_email', roles.email).maybeSingle()
    const booking = b as Booking | null
    if (!booking || booking.status !== 'booked' || !booking.mentor_slots) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 })
    }
    const hoursLeft = (new Date(booking.mentor_slots.starts_at).getTime() - Date.now()) / 3_600_000
    if (hoursLeft < MENTEE_CANCEL_CUTOFF_HOURS) {
      return NextResponse.json({ error: `Sessions can only be cancelled up to ${MENTEE_CANCEL_CUTOFF_HOURS} hours before. Please message your mentor directly.` }, { status: 400 })
    }

    await svc.from('session_bookings').update({ status: 'cancelled', cancelled_by: 'mentee', updated_at: new Date().toISOString() }).eq('id', booking.id)
    await svc.from('mentor_slots').update({ status: 'open' }).eq('id', booking.slot_id).eq('status', 'booked')

    const { data: mentor } = await svc.from('mentors').select('name, email, meet_link').eq('id', booking.mentor_id).single()
    if (mentor) {
      await emailCancelled({
        mentor, menteeName: booking.mentee_name || roles.email, menteeEmail: roles.email,
        startsAt: booking.mentor_slots.starts_at, durationMin: booking.mentor_slots.duration_min,
        topic: booking.topic, resumeLink: booking.resume_link,
      }, 'mentee')
    }
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
