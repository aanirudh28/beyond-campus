export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles, cleanUrl, emailCancelled, emailActionItems, insertSlots, copySlots } from '@/lib/sessions'
import { addDays, isScoredType, istDate, istToIso, mondayOf, SCORE_KEYS, sessionEnded, type Booking, type Scores } from '@/lib/sessions-shared'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function weekRange(week: string) {
  return { from: istToIso(week, '00:00'), to: istToIso(addDays(week, 7), '00:00') }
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
  const [slotsRes, bookingsRes] = await Promise.all([
    svc.from('mentor_slots').select('*').eq('mentor_id', roles.mentor.id).neq('status', 'closed')
      .gte('starts_at', from).lt('starts_at', to).order('starts_at'),
    svc.from('session_bookings').select('*, mentor_slots(starts_at, duration_min)')
      .eq('mentor_id', roles.mentor.id).gte('created_at', since).order('created_at', { ascending: false }),
  ])

  return NextResponse.json({
    isAdmin: roles.isAdmin,
    mentor: roles.mentor,
    week,
    slots: slotsRes.data || [],
    bookings: bookingsRes.data || [],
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
