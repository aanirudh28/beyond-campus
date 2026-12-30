export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles } from '@/lib/sessions'
import { mentorIdsOf, countsAsDone, doneTypes, sessionEnded, type Booking } from '@/lib/sessions-shared'
import { cohortKey, sortRecordings, type Recording } from '@/lib/recordings'
import { listMaterials } from '@/lib/recordings-server'

type Row = Pick<Booking, 'id' | 'status' | 'session_type' | 'mentor_slots' | 'company' | 'role' | 'action_items' | 'action_done' |
  'interviewer_name' | 'recruiter_name' | 'interviewer_linkedin' | 'jd_link' | 'scores'> & {
  mentors: { name: string; meet_link: string | null } | null
}

/** Student dashboard data: 1:1 totals, curriculum ticks, mentor, next session, interview calls. */
export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  if (!roles.isMember) return NextResponse.json({ member: false })

  const svc = serviceClient()
  const [{ data }, { data: cm }, { data: recs }] = await Promise.all([
    svc.from('session_bookings')
      .select('id, status, session_type, company, role, action_items, action_done, interviewer_name, recruiter_name, interviewer_linkedin, jd_link, scores, mentor_slots(starts_at, duration_min), mentors(name, meet_link)')
      .eq('mentee_email', roles.email).neq('status', 'cancelled'),
    svc.from('cohort_members').select('*').eq('email', roles.email).maybeSingle(),
    // errors (e.g. table not created yet) just mean no recordings
    svc.from('cohort_recordings').select('id, cohort, title, url, recorded_on, sort, created_at').limit(500),
  ])
  // Members see their own cohort's recordings; founders see every cohort's (to preview).
  const myKey = cohortKey(cm?.cohort)
  const recordings = sortRecordings(((recs || []) as Recording[]).filter(r => roles.isAdmin || (myKey && cohortKey(r.cohort) === myKey)))
  // session PDFs / slides: private files, handed out as short-lived signed links
  const materials = await listMaterials(recordings.map(r => r.id), true).catch(() => ({} as Awaited<ReturnType<typeof listMaterials>>))
  for (const r of recordings) r.materials = materials[r.id] || []
  const rows = ((data || []) as unknown as Row[])
    .sort((a, b) => (a.mentor_slots?.starts_at || '').localeCompare(b.mentor_slots?.starts_at || ''))

  const mentorIds = mentorIdsOf(cm)
  let mentors: { name: string; title: string | null; photo_url: string | null }[] = []
  if (mentorIds.length) {
    const { data: ms } = await svc.from('mentors').select('id, name, title, photo_url').in('id', mentorIds)
    mentors = mentorIds.flatMap(id => (ms || []).filter(m => m.id === id)).map(m => ({ name: m.name, title: m.title, photo_url: m.photo_url }))
  }

  const next = rows.find(b => b.status === 'booked' && !sessionEnded(b))
  const doneRows = rows.filter(countsAsDone)

  return NextResponse.json({
    member: true,
    cohort: cm?.cohort || null,
    recordings,
    mentors,
    done: [...doneTypes(rows)],
    total: doneRows.length,
    noShows: rows.filter(b => b.status === 'no_show').length,
    next: next ? {
      type: next.session_type,
      startsAt: next.mentor_slots?.starts_at ?? null,
      mentorName: next.mentors?.name ?? null,
      meetLink: next.mentors?.meet_link ?? null,
    } : null,
    calls: rows.filter(b => b.session_type === 'mock' && b.company).map(b => ({
      company: b.company, role: b.role, date: b.mentor_slots?.starts_at ?? null,
      interviewer: b.interviewer_name ?? null, recruiter: b.recruiter_name ?? null,
      interviewerLinkedin: b.interviewer_linkedin, jdLink: b.jd_link,
    })),
    // newest first: every session where the mentor left action items
    actions: rows.filter(b => b.action_items).reverse().map(b => ({
      bookingId: b.id, text: b.action_items, done: b.action_done || [], type: b.session_type,
      date: b.mentor_slots?.starts_at ?? null, mentorName: b.mentors?.name ?? null,
    })),
    sessionDates: doneRows.map(b => b.mentor_slots?.starts_at).filter(Boolean),
    // oldest first: mentor-scored mock / case / guesstimate sessions
    scored: rows.filter(b => b.scores && Object.keys(b.scores).length).map(b => ({
      type: b.session_type, date: b.mentor_slots?.starts_at ?? null, company: b.company, scores: b.scores,
    })),
  })
}
