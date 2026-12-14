export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { cleanUrl } from '@/lib/sessions'

// Students report offers from their dashboard. Founders review them in /mentor → Students;
// only approved + consented ones appear on /results.

export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data } = await serviceClient().from('placements')
    .select('id, company, role, ctc_lpa, quote, show_publicly, approved, created_at, referrals_open, help_note, linkedin')
    .eq('email', (user.email || '').toLowerCase()).order('created_at', { ascending: false })
  return NextResponse.json({ placements: data || [] })
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const email = (user.email || '').toLowerCase()
  const svc = serviceClient()

  if (body.action === 'update_help') {
    const { data, error } = await svc.from('placements').update({
      referrals_open: !!body.referralsOpen,
      help_note: str(body.helpNote, 300) || null,
      linkedin: cleanUrl(body.linkedin),
    }).eq('id', body.id).eq('email', email)
      .select('id, company, role, ctc_lpa, quote, show_publicly, approved, created_at, referrals_open, help_note, linkedin').single()
    if (error) return NextResponse.json({ error: 'Could not save.' }, { status: 500 })
    return NextResponse.json({ ok: true, placement: data })
  }

  if (body.action === 'delete') {
    await svc.from('placements').delete().eq('id', body.id).eq('email', email)
    return NextResponse.json({ ok: true })
  }

  const company = str(body.company, 120)
  if (!company) return NextResponse.json({ error: 'Which company is the offer from?' }, { status: 400 })
  const ctc = Number(body.ctcLpa)
  const ctcLpa = Number.isFinite(ctc) && ctc > 0 && ctc < 1000 ? Math.round(ctc * 100) / 100 : null

  const { data: profile } = await svc.from('profiles').select('name').eq('id', user.id).maybeSingle()
  const name = profile?.name || user.user_metadata?.full_name || user.user_metadata?.name || null

  const { data, error } = await svc.from('placements').insert({
    user_id: user.id, email, name, company,
    role: str(body.role, 120) || null,
    ctc_lpa: ctcLpa,
    quote: str(body.quote, 600) || null,
    show_publicly: !!body.showPublicly,
    referrals_open: !!body.referralsOpen,
    help_note: str(body.helpNote, 300) || null,
    linkedin: cleanUrl(body.linkedin),
  }).select('id, company, role, ctc_lpa, quote, show_publicly, approved, created_at, referrals_open, help_note, linkedin').single()
  if (error) return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 })

  // the journey's final step
  await svc.from('profiles').update({ stage: 5, is_placed: true }).eq('id', user.id)
  return NextResponse.json({ ok: true, placement: data })
}
