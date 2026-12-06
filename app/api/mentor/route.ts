export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles, cleanUrl, emailCancelled, emailActionItems } from '@/lib/sessions'
import { addDays, istDate, istToIso, mondayOf, SLOT_MINUTES, type Booking } from '@/lib/sessions-shared'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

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

// Adds 30-min slots, skipping past times and anything that would overlap an
// existing slot (or another new one) for this mentor.
async function insertSlots(mentorId: string, starts: string[]) {
  const svc = serviceClient()
  const now = Date.now()
  const gap = SLOT_MINUTES * 60_000
  const wanted = [...new Set(starts.map(s => new Date(s).getTime()))].filter(t => t > now).sort((a, b) => a - b)
  if (!wanted.length) return 0
  const { data: existing } = await svc.from('mentor_slots').select('starts_at')
    .eq('mentor_id', mentorId).neq('status', 'closed')
    .gt('starts_at', new Date(wanted[0] - gap).toISOString())
    .lt('starts_at', new Date(wanted[wanted.length - 1] + gap).toISOString())
  const taken = (existing || []).map(e => new Date(e.starts_at).getTime())
  const rows: { mentor_id: string; starts_at: string; duration_min: number }[] = []
  for (const t of wanted) {
    if (taken.some(x => Math.abs(x - t) < gap)) continue
    taken.push(t)
    rows.push({ mentor_id: mentorId, starts_at: new Date(t).toISOString(), duration_min: SLOT_MINUTES })
  }
  if (!rows.length) return 0
  const { error } = await svc.from('mentor_slots').insert(rows)
  if (error) throw error
  return rows.length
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
      case 'add_slots': {
        const dates: string[] = Array.isArray(body.dates) ? body.dates.filter((d: unknown) => typeof d === 'string' && DATE_RE.test(d)) : []
        const times: string[] = Array.isArray(body.times) ? body.times.filter((t: unknown) => typeof t === 'string' && TIME_RE.test(t)) : []
        if (!dates.length || !times.length) return NextResponse.json({ error: 'Pick at least one day and one time.' }, { status: 400 })
        const starts = dates.flatMap(d => times.map(t => istToIso(d, t)))
        const added = await insertSlots(mentor.id, starts)
        return NextResponse.json({ ok: true, added, skipped: starts.length - added })
      }

      case 'copy_week': {
        const week = typeof body.week === 'string' && DATE_RE.test(body.week) ? mondayOf(body.week) : null
        if (!week) return NextResponse.json({ error: 'Invalid week.' }, { status: 400 })
        const { from, to } = weekRange(addDays(week, -7))
        const { data: prev } = await svc.from('mentor_slots').select('starts_at')
          .eq('mentor_id', mentor.id).neq('status', 'closed').gte('starts_at', from).lt('starts_at', to)
        const starts = (prev || []).map(p => new Date(new Date(p.starts_at).getTime() + 7 * 86_400_000).toISOString())
        const added = starts.length ? await insertSlots(mentor.id, starts) : 0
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
