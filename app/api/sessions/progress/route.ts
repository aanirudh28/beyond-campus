export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles } from '@/lib/sessions'
import { doneTypes, sessionEnded, type Booking } from '@/lib/sessions-shared'

// Lightweight: which curriculum 1:1s the caller has completed (dashboard checklist).
export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  if (!roles.isMember) return NextResponse.json({ member: false })

  const { data } = await serviceClient().from('session_bookings')
    .select('status, session_type, mentor_slots(starts_at, duration_min)')
    .eq('mentee_email', roles.email).neq('status', 'cancelled')
  const bookings = (data || []) as unknown as Pick<Booking, 'status' | 'session_type' | 'mentor_slots'>[]
  const next = bookings.find(b => b.status === 'booked' && !sessionEnded(b))

  return NextResponse.json({
    member: true,
    done: [...doneTypes(bookings)],
    next: next ? { type: next.session_type, startsAt: next.mentor_slots?.starts_at ?? null } : null,
  })
}
