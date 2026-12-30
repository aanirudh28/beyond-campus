export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { cleanEmail, getRoles, type Roles } from '@/lib/sessions'
import { mentorIdsOf, NOTE_MAX, typeInfo, type StudentCv, type StudentFile } from '@/lib/sessions-shared'

type BookingRow = { mentor_id: string; mentee_name: string | null; session_type: string | null; resume_link: string | null; status: string; created_at: string }
type UrgentRow = { mentor_id: string | null; name: string | null; resume_link: string | null; created_at: string }

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })
const noTable = (e: { code?: string }) => e.code === '42P01' || e.code === 'PGRST205'

/**
 * What this caller may see of a student. Founders and the student's allocated mentors
 * see every CV. A mentor who only had a session with them sees the CVs sent to that
 * mentor. Anyone else gets null.
 */
async function studentAccess(roles: Roles, email: string) {
  const svc = serviceClient()
  const [member, bookings, urgent] = await Promise.all([
    svc.from('cohort_members').select('*').eq('email', email).maybeSingle(),
    svc.from('session_bookings').select('mentor_id, mentee_name, session_type, resume_link, status, created_at')
      .eq('mentee_email', email).order('created_at', { ascending: false }).limit(200),
    svc.from('urgent_requests').select('mentor_id, name, resume_link, created_at')
      .eq('email', email).order('created_at', { ascending: false }).limit(50),
  ])
  if (member.error || bookings.error) throw member.error || bookings.error

  let bs = (bookings.data || []) as BookingRow[]
  let us = (urgent.data || []) as UrgentRow[] // an error here only means that table isn't set up
  const me = roles.mentor?.id
  if (!roles.isAdmin && !(me && mentorIdsOf(member.data).includes(me))) {
    bs = bs.filter(b => b.mentor_id === me && b.status !== 'cancelled')
    us = us.filter(u => u.mentor_id === me)
    if (!me || (!bs.length && !us.length)) return null
  }
  return { member: member.data, bookings: bs, urgent: us }
}

// One student's CVs plus the caller's own notes on them.
export async function GET(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return fail('Please log in again.', 401)
  const roles = await getRoles(user)
  if (!roles.mentor && !roles.isAdmin) return fail('Only mentors can do this.', 403)
  const email = cleanEmail(req.nextUrl.searchParams.get('email'))
  if (!email) return fail('Which student?', 400)

  try {
    const access = await studentAccess(roles, email)
    if (!access) return fail('You can only open your own students.', 403)

    // newest first, each link once
    const cvs = new Map<string, StudentCv>()
    const all = [
      ...access.bookings.map(b => ({ url: b.resume_link, at: b.created_at, from: typeInfo(b.session_type).label })),
      ...access.urgent.map(u => ({ url: u.resume_link, at: u.created_at, from: 'Urgent interview' })),
    ].sort((a, b) => b.at.localeCompare(a.at))
    for (const c of all) if (c.url && !cvs.has(c.url)) cvs.set(c.url, { url: c.url, at: c.at, from: c.from })

    // founders can also read other mentors' notes; a mentor only ever gets their own
    let q = serviceClient().from('mentor_notes').select('mentor_id, body, rev, updated_at, mentors(name)').eq('student_email', email)
    if (!roles.isAdmin) q = q.eq('mentor_id', roles.mentor!.id)
    const { data, error } = await q
    if (error && !noTable(error)) console.error('[mentor/student] notes read failed', error)
    const rows = (data || []) as unknown as { mentor_id: string; body: string; rev: number; updated_at: string; mentors: { name: string } | null }[]
    const own = rows.find(r => r.mentor_id === roles.mentor?.id)

    const file: StudentFile = {
      email,
      name: access.member?.name || access.bookings[0]?.mentee_name || access.urgent[0]?.name || email.split('@')[0],
      cohort: access.member?.cohort || null,
      cvs: [...cvs.values()],
      notes: error ? (noTable(error) ? 'setup' : 'error') : 'ok',
      note: roles.mentor ? { body: own?.body || '', rev: own?.rev || 0 } : null,
      otherNotes: rows.filter(r => r !== own && r.body.trim()).map(r => ({ mentor: r.mentors?.name || 'Mentor', body: r.body, at: r.updated_at })),
    }
    return NextResponse.json(file)
  } catch (e) {
    console.error('[mentor/student] load failed', e)
    return fail('Could not load this student. Please try again.', 500)
  }
}

// Save the caller's own note. `rev` is the version they were editing (0 = none yet);
// if a newer one exists it is returned instead of being overwritten.
export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return fail('Please log in again.', 401)
  const roles = await getRoles(user)
  if (!roles.mentor) return fail('Only mentors can write notes.', 403)

  const input = await req.json().catch(() => ({}))
  const email = cleanEmail(input.email)
  const { body, rev } = input
  if (!email || typeof body !== 'string' || !Number.isInteger(rev) || rev < 0) return fail('Invalid note.', 400)
  if (body.length > NOTE_MAX) return fail('This note is too long.', 400)

  try {
    if (!(await studentAccess(roles, email))) return fail('You can only write notes on your own students.', 403)

    const svc = serviceClient()
    const key = { mentor_id: roles.mentor.id, student_email: email }
    const next = { body, rev: rev + 1, updated_at: new Date().toISOString() }
    const { data, error } = rev === 0
      ? await svc.from('mentor_notes').insert({ ...key, ...next }).select('rev')
      : await svc.from('mentor_notes').update(next).match({ ...key, rev }).select('rev')
    if (error && error.code !== '23505') throw error // 23505 = a note already exists
    if (data?.length) return NextResponse.json({ rev: next.rev })

    const { data: current, error: readError } = await svc.from('mentor_notes').select('body, rev').match(key).maybeSingle()
    if (readError) throw readError
    return NextResponse.json({ conflict: true, body: current?.body || '', rev: current?.rev || 0 }, { status: 409 })
  } catch (e) {
    console.error('[mentor/student] save failed', e)
    return fail('Could not save.', 500)
  }
}
