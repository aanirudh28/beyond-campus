export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'

/**
 * Creates the dashboard `profiles` row for a signed-in user who doesn't have one.
 * Only email signup (/api/create-account) creates it; Google/LinkedIn sign-ins
 * don't, so without this they'd land on an empty dashboard.
 */
export async function POST() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const svc = serviceClient()
  const { data: existing } = await svc.from('profiles').select('*').eq('id', user.id).maybeSingle()
  if (existing) return NextResponse.json({ profile: existing })

  const meta = user.user_metadata || {}
  let name: string = (meta.full_name || meta.name || '').trim()
  if (!name) {
    const { data: tp } = await svc.from('tracker_profiles').select('name').eq('user_id', user.id).maybeSingle()
    name = (tp?.name || '').trim()
  }
  if (!name) name = (user.email || 'there').split('@')[0]

  const { data, error } = await svc
    .from('profiles')
    .insert({ id: user.id, name, email: user.email, stage: 1, cold_emails_sent: 0, interview_calls: 0, is_placed: false })
    .select('*')
    .single()

  if (error) {
    console.error('[dashboard/profile] insert failed', user.id, error.message)
    return NextResponse.json({ error: 'Could not set up your dashboard' }, { status: 500 })
  }
  return NextResponse.json({ profile: data })
}
