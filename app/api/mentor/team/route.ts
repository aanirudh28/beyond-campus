export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles, cleanEmail, cleanUrl } from '@/lib/sessions'
import { mentorIdsOf } from '@/lib/sessions-shared'
import { ensureBucket, isUuid, listMaterials, MATERIALS_BUCKET, safeFileName } from '@/lib/recordings-server'

async function requireAdmin() {
  const user = await getAuthedUser()
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const roles = await getRoles(user)
  if (!roles.isAdmin) return { error: NextResponse.json({ error: 'Only founders can manage the team.' }, { status: 403 }) }
  return { roles }
}

// Admin: all mentors, cohort members, and upcoming open slots (for the WhatsApp blast).
// Mentor (non-admin): read-only view of just the students allocated to them.
export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  if (!roles.isAdmin && roles.mentor) return mentorView(roles.mentor.id)
  if (!roles.isAdmin) return NextResponse.json({ error: 'Only founders can manage the team.' }, { status: 403 })

  const svc = serviceClient()
  const now = new Date().toISOString()
  const horizon = new Date(Date.now() + 14 * 86_400_000).toISOString()
  const [mentors, members, slots, bookings, placements, debriefs, recordings] = await Promise.all([
    svc.from('mentors').select('*').order('created_at'),
    svc.from('cohort_members').select('*').order('created_at', { ascending: false }),
    svc.from('mentor_slots').select('*')
      .eq('status', 'open').gt('starts_at', now).lt('starts_at', horizon).order('starts_at'),
    // every non-cancelled booking: drives the interview-calls log + per-member progress
    svc.from('session_bookings')
      .select(BOOKING_COLS)
      .neq('status', 'cancelled').order('created_at', { ascending: false }).limit(5000),
    svc.from('placements').select('*').order('created_at', { ascending: false }).limit(1000),
    svc.from('interview_debriefs').select('email, company, role, round, interview_date, questions, difficulty, outcome, tips, share, created_at')
      .order('created_at', { ascending: false }).limit(3000),
    svc.from('cohort_recordings').select('*').order('created_at').limit(1000),
  ])

  const recs = (recordings.data || []) as { id: string; materials?: unknown }[]
  const materials = recs.length ? await listMaterials(recs.map(r => r.id), true).catch(() => ({} as Awaited<ReturnType<typeof listMaterials>>)) : {}
  for (const r of recs) r.materials = materials[r.id] || []

  return NextResponse.json({
    scope: 'admin',
    mentors: mentors.data || [],
    members: members.data || [],
    // slots reserved for one student aren't advertised to the cohort
    openSlots: ((slots.data || []) as { reserved_for?: string | null }[]).filter(x => !x.reserved_for),
    bookings: bookings.data || [],
    placements: placements.data || [],
    debriefs: debriefs.data || [],
    recordings: recs,
    // null = the cohort_recordings table isn't created yet (SQL not run)
    recordingsReady: !recordings.error,
  })
}

const BOOKING_COLS = 'id, mentor_id, mentee_email, mentee_name, session_type, company, role, interviewer_name, recruiter_name, interviewer_linkedin, jd_link, status, created_at, action_items, action_done, scores, mentor_slots(starts_at, duration_min)'

// Only this mentor's allocated students, their sessions (with any mentor),
// offers and debrief counts. No other students, no team management data.
async function mentorView(mentorId: string) {
  const svc = serviceClient()
  const [mentors, main, second] = await Promise.all([
    svc.from('mentors').select('id, name, title, photo_url, active, email, meet_link').order('created_at'),
    svc.from('cohort_members').select('*').eq('mentor_id', mentorId).order('created_at', { ascending: false }),
    // an error here only means sessions-v9.sql hasn't been run
    svc.from('cohort_members').select('*').eq('co_mentor_id', mentorId).order('created_at', { ascending: false }),
  ])
  const list = [...new Map([...(main.data || []), ...(second.data || [])].map(m => [m.email as string, m])).values()]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  const emails = list.map(m => m.email as string)
  if (!emails.length) {
    return NextResponse.json({ scope: 'mentor', mentors: (mentors.data || []).filter(m => m.id === mentorId), members: [], openSlots: [], bookings: [], placements: [], debriefs: [] })
  }
  const [bookings, placements, debriefs] = await Promise.all([
    svc.from('session_bookings').select(BOOKING_COLS).in('mentee_email', emails)
      .neq('status', 'cancelled').order('created_at', { ascending: false }).limit(3000),
    svc.from('placements').select('*').in('email', emails).order('created_at', { ascending: false }).limit(500),
    svc.from('interview_debriefs').select('email, company, role, round, interview_date, questions, difficulty, outcome, tips, share, created_at')
      .in('email', emails).order('created_at', { ascending: false }).limit(1000),
  ])
  // names only for these students' mentors and mentors in their bookings (+ self)
  const used = new Set([mentorId, ...list.flatMap(mentorIdsOf), ...((bookings.data || []) as { mentor_id: string }[]).map(b => b.mentor_id)])
  const ms = (mentors.data || []).filter(m => used.has(m.id)).map(m => ({ ...m, email: '', meet_link: null }))
  return NextResponse.json({
    scope: 'mentor',
    mentors: ms,
    members: list,
    openSlots: [],
    bookings: bookings.data || [],
    placements: placements.data || [],
    debriefs: debriefs.data || [],
  })
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin()
  if (gate.error) return gate.error
  const body = await req.json().catch(() => ({}))
  const svc = serviceClient()

  switch (body.action) {
    case 'save_mentor': {
      const email = cleanEmail(body.email)
      const name = typeof body.name === 'string' ? body.name.trim() : ''
      if (!email || !name) return NextResponse.json({ error: 'Name and a valid email are required.' }, { status: 400 })
      const row = {
        email, name: name.slice(0, 80),
        title: typeof body.title === 'string' ? body.title.trim().slice(0, 120) || null : null,
        photo_url: cleanUrl(body.photoUrl),
        meet_link: cleanUrl(body.meetLink),
        active: true,
      }
      const { error } = body.id
        ? await svc.from('mentors').update(row).eq('id', body.id)
        : await svc.from('mentors').upsert(row, { onConflict: 'email' })
      if (error) {
        const dup = error.message.includes('duplicate')
        return NextResponse.json({ error: dup ? 'Another mentor already uses that email.' : 'Could not save mentor.' }, { status: dup ? 409 : 500 })
      }
      return NextResponse.json({ ok: true })
    }

    case 'set_mentor_active': {
      await svc.from('mentors').update({ active: !!body.active }).eq('id', body.id)
      return NextResponse.json({ ok: true })
    }

    case 'add_members': {
      const text: string = typeof body.text === 'string' ? body.text : ''
      const cohort = typeof body.cohort === 'string' ? body.cohort.trim().slice(0, 60) || null : null
      const mentorId = typeof body.mentorId === 'string' && body.mentorId ? body.mentorId : null
      const rows = new Map<string, { email: string; name: string | null; cohort: string | null; added_by: string; mentor_id?: string }>()
      for (const line of text.split(/\r?\n/)) {
        const parts = line.split(/[,\t]/).map(p => p.trim()).filter(Boolean)
        const email = parts.map(cleanEmail).find(Boolean)
        if (!email) continue
        const name = parts.find(p => !p.includes('@')) || null
        rows.set(email, { email, name, cohort, added_by: gate.roles.email, ...(mentorId ? { mentor_id: mentorId } : {}) })
      }
      if (!rows.size) return NextResponse.json({ error: 'No valid emails found.' }, { status: 400 })
      const { error } = await svc.from('cohort_members').upsert([...rows.values()], { onConflict: 'email' })
      if (error) return NextResponse.json({ error: 'Could not add members.' }, { status: 500 })
      return NextResponse.json({ ok: true, added: rows.size })
    }

    case 'save_recording': {
      const cohort = typeof body.cohort === 'string' ? body.cohort.trim().slice(0, 60) : ''
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : ''
      const url = cleanUrl(body.url)
      const recordedOn = typeof body.recordedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.recordedOn) ? body.recordedOn : null
      if (!cohort || !title || !url || url.startsWith('/')) return NextResponse.json({ error: 'Cohort, title and a full video link are required.' }, { status: 400 })
      const { data: last } = await svc.from('cohort_recordings').select('sort').eq('cohort', cohort).order('sort', { ascending: false }).limit(1).maybeSingle()
      const { data: row, error } = await svc.from('cohort_recordings')
        .insert({ cohort, title, url, recorded_on: recordedOn, sort: (last?.sort ?? 0) + 1, added_by: gate.roles.email }).select('id').single()
      if (error || !row) return NextResponse.json({ error: 'Could not save the recording. Has the cohort-recordings SQL been run?' }, { status: 500 })
      return NextResponse.json({ ok: true, id: row.id })
    }

    case 'material_upload_url': {
      // The browser uploads straight to Storage with this one-time token (no Vercel size limit).
      if (!isUuid(body.recordingId) || typeof body.fileName !== 'string') return NextResponse.json({ error: 'Invalid file.' }, { status: 400 })
      const { data: rec } = await svc.from('cohort_recordings').select('id').eq('id', body.recordingId).maybeSingle()
      if (!rec) return NextResponse.json({ error: 'Recording not found.' }, { status: 404 })
      try { await ensureBucket() } catch { return NextResponse.json({ error: 'Could not prepare file storage.' }, { status: 500 }) }
      const path = `${body.recordingId}/${safeFileName(body.fileName)}`
      const { data, error } = await svc.storage.from(MATERIALS_BUCKET).createSignedUploadUrl(path, { upsert: true })
      if (error || !data) return NextResponse.json({ error: 'Could not start the upload.' }, { status: 500 })
      return NextResponse.json({ ok: true, bucket: MATERIALS_BUCKET, path: data.path, token: data.token })
    }

    case 'delete_material': {
      const path = typeof body.path === 'string' ? body.path : ''
      const [dir, file, extra] = path.split('/')
      if (!isUuid(dir) || !file || extra !== undefined || file !== safeFileName(file)) return NextResponse.json({ error: 'Invalid file.' }, { status: 400 })
      const { error } = await svc.storage.from(MATERIALS_BUCKET).remove([path])
      if (error) return NextResponse.json({ error: 'Could not remove the file.' }, { status: 500 })
      return NextResponse.json({ ok: true })
    }

    case 'delete_recording': {
      if (typeof body.id !== 'string') return NextResponse.json({ error: 'Invalid recording.' }, { status: 400 })
      const { error } = await svc.from('cohort_recordings').delete().eq('id', body.id)
      // also clear its attached files (best effort)
      if (!error && isUuid(body.id)) {
        const files = (await listMaterials([body.id]).catch(() => ({} as Record<string, { path: string }[]>)))[body.id] || []
        if (files.length) await svc.storage.from(MATERIALS_BUCKET).remove(files.map(f => f.path))
      }
      if (error) return NextResponse.json({ error: 'Could not remove the recording.' }, { status: 500 })
      return NextResponse.json({ ok: true })
    }

    case 'assign_mentor': {
      const email = cleanEmail(body.email)
      if (!email) return NextResponse.json({ error: 'Invalid email.' }, { status: 400 })
      const mentorId = typeof body.mentorId === 'string' && body.mentorId ? body.mentorId : null
      const { data: member, error: readError } = await svc.from('cohort_members').select('*').eq('email', email).maybeSingle()
      if (readError || !member) return NextResponse.json({ error: 'Student not found.' }, { status: readError ? 500 : 404 })
      const patch: { mentor_id?: string | null; co_mentor_id?: string | null } = { mentor_id: mentorId }
      // never the same mentor twice; removing the main mentor moves the second one up
      if (member.co_mentor_id && (!mentorId || mentorId === member.co_mentor_id)) {
        patch.mentor_id = member.co_mentor_id
        patch.co_mentor_id = null
      }
      const { error } = await svc.from('cohort_members').update(patch).eq('email', email)
      if (error) return NextResponse.json({ error: 'Could not allocate mentor.' }, { status: 500 })
      return NextResponse.json({ ok: true })
    }

    case 'assign_co_mentor': {
      const email = cleanEmail(body.email)
      if (!email) return NextResponse.json({ error: 'Invalid email.' }, { status: 400 })
      const mentorId = typeof body.mentorId === 'string' && body.mentorId ? body.mentorId : null
      const { data: member, error: readError } = await svc.from('cohort_members').select('*').eq('email', email).maybeSingle()
      if (readError || !member) return NextResponse.json({ error: 'Student not found.' }, { status: readError ? 500 : 404 })
      if (!('co_mentor_id' in member)) return NextResponse.json({ error: 'A second mentor needs a one-time database update: run sessions-v9.sql in Supabase.' }, { status: 409 })
      if (mentorId && !member.mentor_id) return NextResponse.json({ error: 'Pick the main mentor first.' }, { status: 400 })
      if (mentorId && mentorId === member.mentor_id) return NextResponse.json({ error: 'That is already their main mentor.' }, { status: 400 })
      const { error } = await svc.from('cohort_members').update({ co_mentor_id: mentorId }).eq('email', email)
      if (error) return NextResponse.json({ error: 'Could not allocate the second mentor.' }, { status: 500 })
      return NextResponse.json({ ok: true })
    }

    case 'set_placement_approved': {
      const { error } = await svc.from('placements').update({ approved: !!body.approved }).eq('id', body.id)
      if (error) return NextResponse.json({ error: 'Could not update.' }, { status: 500 })
      return NextResponse.json({ ok: true })
    }

    case 'delete_placement': {
      await svc.from('placements').delete().eq('id', body.id)
      return NextResponse.json({ ok: true })
    }

    case 'remove_member': {
      const email = cleanEmail(body.email)
      if (!email) return NextResponse.json({ error: 'Invalid email.' }, { status: 400 })
      await svc.from('cohort_members').delete().eq('email', email)
      return NextResponse.json({ ok: true })
    }
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
