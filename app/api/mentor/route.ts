export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles, cleanUrl, cleanEmail, emailCancelled, emailActionItems, emailTimesOffered, insertSlots, copySlots } from '@/lib/sessions'
import { addDays, mentorIdsOf, isScoredType, istDate, istToIso, mondayOf, SCORE_KEYS, sessionEnded, type Booking, type Scores, type UrgentRequest } from '@/lib/sessions-shared'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function weekRange(week: string) {
  return { from: istToIso(week, '00:00'), to: istToIso(addDays(week, 7), '00:00') }
}

// Open urgent requests sent to this mentor, or by a student they are second mentor to.
// Errors (table or column not created yet) just mean none.
async function openUrgent(mentorId: string): Promise<UrgentRequest[]> {
  const svc = serviceClient()
  const [sent, co] = await Promise.all([
    svc.from('urgent_requests').select('*').eq('mentor_id', mentorId).eq('status', 'open'),
    svc.from('cohort_members').select('email, mentor_id, co_mentor_id').or(`mentor_id.eq.${mentorId},co_mentor_id.eq.${mentorId}`).not('co_mentor_id', 'is', null),
  ])
  const emails = (co.data || []).map(m => m.email as string)
  const shared = emails.length ? await svc.from('urgent_requests').select('*').in('email', emails).eq('status', 'open') : null
  const rows = [...(sent.data || []), ...(shared?.data || [])] as UrgentRequest[]
  return [...new Map(rows.map(r => [r.id, r])).values()].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

async function markUrgentHandled(mentorId: string, urgentId: string) {
  if ((await openUrgent(mentorId)).some(r => r.id === urgentId)) {
    await serviceClient().from('urgent_requests').update({ status: 'handled' }).eq('id', urgentId)
  }
}

// Mentor portal: the caller's slots for one IST week + their bookings.
export async function GET(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  if (!roles.mentor && !roles.isAdmin) return NextResponse.json({ error: 'NOT_MENTOR', email: roles.email }, { status: 403 })

  const param = req.nextUrl.searchParams.get('week') || ''
  const week = DATE_RE.test(param) ? mondayOf(param) : mondayOf(istDate())
  if (!roles.mentor) {
    return NextResponse.json({ isAdmin: roles.isAdmin, mentor: null, week, slots: [], bookings: [] })
  }

  const svc = serviceClient()
  const { from, to } = weekRange(week)
  const since = new Date(Date.now() - 45 * 86_400_000).toISOString()
  const [slotsRes, bookingsRes, urgent] = await Promise.all([
    svc.from('mentor_slots').select('*').eq('mentor_id', roles.mentor.id).neq('status', 'closed')
      .gte('starts_at', from).lt('starts_at', to).order('starts_at'),
    svc.from('session_bookings').select('*, mentor_slots(starts_at, duration_min)')
      .eq('mentor_id', roles.mentor.id).gte('created_at', since).order('created_at', { ascending: false }),
    openUrgent(roles.mentor.id),
  ])

  return NextResponse.json({
    isAdmin: roles.isAdmin,
    mentor: roles.mentor,
    week,
    slots: slotsRes.data || [],
    bookings: bookingsRes.data || [],
    urgent,
  })
}

export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  const mentor = roles.mentor
  if (!mentor) return NextResponse.json({ error: 'Only mentors can do this.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const svc = serviceClient()

  try {
    switch (body.action) {
      case 'set_slots': {
        // tap-grid: add these start instants, close these open slots
        const add: string[] = Array.isArray(body.add)
          ? body.add.filter((v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v))).slice(0, 300) : []
        const remove: string[] = Array.isArray(body.remove) ? body.remove.filter((v: unknown) => typeof v === 'string').slice(0, 300) : []
        let removed = 0
        if (remove.length) {
          const { data, error } = await svc.from('mentor_slots').update({ status: 'closed' })
            .eq('mentor_id', mentor.id).eq('status', 'open').in('id', remove).select('id')
          if (error) throw error
          removed = data?.length || 0
        }
        const added = add.length ? await insertSlots(mentor.id, add) : 0
        return NextResponse.json({ ok: true, added, removed, skipped: add.length - added + remove.length - removed })
      }

      case 'set_repeat': {
        const on = !!body.on
        await svc.from('mentors').update({ repeat_weekly: on }).eq('id', mentor.id)
        // switching on: fill next week straight away from this week's pattern
        let added = 0
        if (on) {
          const week = mondayOf(istDate())
          added = await copySlots(mentor.id, istToIso(week, '00:00'), istToIso(addDays(week, 7), '00:00'), 7)
        }
        return NextResponse.json({ ok: true, added })
      }

      case 'copy_week': {
        const week = typeof body.week === 'string' && DATE_RE.test(body.week) ? mondayOf(body.week) : null
        if (!week) return NextResponse.json({ error: 'Invalid week.' }, { status: 400 })
        const { from, to } = weekRange(addDays(week, -7))
        const added = await copySlots(mentor.id, from, to, 7)
        return NextResponse.json({ ok: true, added })
      }

      case 'remove_slot': {
        const { data, error } = await svc.from('mentor_slots').update({ status: 'closed' })
          .eq('id', body.slotId).eq('mentor_id', mentor.id).eq('status', 'open').select('id')
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'Only open slots can be removed. Cancel the booking instead.' }, { status: 400 })
        return NextResponse.json({ ok: true })
      }

      case 'cancel_booking': {
        const { data: b } = await svc.from('session_bookings').select('*, mentor_slots(starts_at, duration_min)')
          .eq('id', body.bookingId).eq('mentor_id', mentor.id).maybeSingle()
        const booking = b as Booking | null
        if (!booking || booking.status !== 'booked') return NextResponse.json({ error: 'Booking not found.' }, { status: 404 })
        await svc.from('session_bookings').update({ status: 'cancelled', cancelled_by: 'mentor', updated_at: new Date().toISOString() }).eq('id', booking.id)
        // the mentor can't make it, so the slot goes away rather than reopening
        await svc.from('mentor_slots').update({ status: 'closed' }).eq('id', booking.slot_id)
        if (booking.mentor_slots) {
          await emailCancelled({
            mentor, menteeName: booking.mentee_name || booking.mentee_email, menteeEmail: booking.mentee_email,
            startsAt: booking.mentor_slots.starts_at, durationMin: booking.mentor_slots.duration_min,
            topic: booking.topic, resumeLink: booking.resume_link,
          }, 'mentor')
        }
        return NextResponse.json({ ok: true })
      }

      // Reschedule (cancels the booking) and/or answer an urgent request by opening
      // times only this student can see and book.
      case 'offer_slots': {
        const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) || null : null
        const times: string[] = Array.isArray(body.times)
          ? [...new Set<string>(body.times.filter((v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v as string))))].slice(0, 6) : []
        if (times.some(t => new Date(t).getTime() <= Date.now())) return NextResponse.json({ error: 'One of the times is in the past.' }, { status: 400 })

        let email = cleanEmail(body.email)
        let booking: Booking | null = null
        if (body.bookingId) {
          const { data: b } = await svc.from('session_bookings').select('*, mentor_slots(starts_at, duration_min)')
            .eq('id', body.bookingId).eq('mentor_id', mentor.id).maybeSingle()
          booking = b as Booking | null
          if (!booking || booking.status !== 'booked') return NextResponse.json({ error: 'Booking not found.' }, { status: 404 })
          email = booking.mentee_email
        }
        if (!email) return NextResponse.json({ error: 'Which student is this for?' }, { status: 400 })
        if (!booking && !times.length) return NextResponse.json({ error: 'Add at least one time.' }, { status: 400 })

        const { data: member } = await svc.from('cohort_members').select('*').eq('email', email).maybeSingle()
        if (!booking && !mentorIdsOf(member).includes(mentor.id) && !roles.isAdmin) {
          return NextResponse.json({ error: 'You can only open times for your own students.' }, { status: 403 })
        }

        // open the new times first, so a failure never leaves the student with nothing
        let added = 0
        if (times.length) {
          try {
            added = await insertSlots(mentor.id, times, email)
          } catch (e) {
            console.error('[mentor] reserved slots failed', e)
            return NextResponse.json({ error: 'Reserved slots need a one-time database update (sessions-v8.sql). Ask Anirudh to run it.' }, { status: 500 })
          }
          if (!added) return NextResponse.json({ error: 'Those times overlap slots you already have. Pick different times.' }, { status: 400 })
        }
        if (booking) {
          await svc.from('session_bookings').update({ status: 'cancelled', cancelled_by: 'mentor', updated_at: new Date().toISOString() }).eq('id', booking.id)
          await svc.from('mentor_slots').update({ status: 'closed' }).eq('id', booking.slot_id)
        }
        if (typeof body.urgentId === 'string') {
          await markUrgentHandled(mentor.id, body.urgentId)
        }
        // only the times that were actually created (overlaps are skipped)
        let offered: string[] = []
        if (added) {
          const { data: live } = await svc.from('mentor_slots').select('starts_at')
            .eq('mentor_id', mentor.id).eq('reserved_for', email).eq('status', 'open').gt('starts_at', new Date().toISOString()).order('starts_at')
          const wanted = new Set(times.map(t => new Date(t).getTime()))
          offered = (live || []).map(l => l.starts_at as string).filter(t => wanted.has(new Date(t).getTime()))
        }
        await emailTimesOffered({
          mentorName: mentor.name, menteeEmail: email, menteeName: member?.name || booking?.mentee_name || '',
          times: offered, note, reason: booking ? 'reschedule' : 'urgent',
          oldStartsAt: booking?.mentor_slots?.starts_at,
        })
        return NextResponse.json({ ok: true, added, skipped: times.length - added })
      }

      case 'resolve_urgent': {
        if (typeof body.urgentId === 'string') await markUrgentHandled(mentor.id, body.urgentId)
        return NextResponse.json({ ok: true })
      }

      case 'update_booking': {
        const { data: b } = await svc.from('session_bookings').select('*, mentor_slots(starts_at, duration_min)')
          .eq('id', body.bookingId).eq('mentor_id', mentor.id).maybeSingle()
        const booking = b as Booking | null
        if (!booking || booking.status === 'cancelled') return NextResponse.json({ error: 'Booking not found.' }, { status: 404 })

        const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
        if (body.status === 'completed' || body.status === 'no_show' || body.status === 'booked') patch.status = body.status
        let newItems: string | null = null
        if (typeof body.actionItems === 'string') {
          newItems = body.actionItems.trim().slice(0, 4000) || null
          patch.action_items = newItems
          if (newItems && !patch.status && booking.status === 'booked') patch.status = 'completed'
        }
        if (body.scores && typeof body.scores === 'object' && isScoredType(booking.session_type)) {
          const scores: Scores = {}
          for (const k of SCORE_KEYS) {
            const v = Number(body.scores[k.id])
            if (Number.isInteger(v) && v >= 1 && v <= 5) scores[k.id] = v
          }
          patch.scores = Object.keys(scores).length ? scores : null
          if (patch.scores && !patch.status && booking.status === 'booked' && sessionEnded(booking)) patch.status = 'completed'
        }
        await svc.from('session_bookings').update(patch).eq('id', booking.id)

        if (newItems && body.notify && newItems !== booking.action_items && booking.mentor_slots) {
          await emailActionItems({
            mentor, menteeName: booking.mentee_name || booking.mentee_email, menteeEmail: booking.mentee_email,
            startsAt: booking.mentor_slots.starts_at, durationMin: booking.mentor_slots.duration_min,
            topic: booking.topic, resumeLink: booking.resume_link,
          }, newItems)
        }
        return NextResponse.json({ ok: true })
      }

      case 'update_profile': {
        const patch: Record<string, unknown> = {}
        if ('meetLink' in body) patch.meet_link = cleanUrl(body.meetLink)
        if (typeof body.title === 'string') patch.title = body.title.trim().slice(0, 120) || null
        if (!Object.keys(patch).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })
        await svc.from('mentors').update(patch).eq('id', mentor.id)
        return NextResponse.json({ ok: true })
      }
    }
  } catch (e) {
    console.error('[mentor] action failed', body.action, e)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
