export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { companyKey, hasPrepAccess } from '@/lib/access'

// Interview debriefs: students log what a real interview asked. Shared ones build a
// company-wise question bank (anonymous) for students with prep access.

const ROUNDS = ['Screening / HR', 'Aptitude / Test', 'Case / Guesstimate', 'Technical / Role', 'Final / Partner', 'Other']
const OUTCOMES = ['awaiting', 'next_round', 'offer', 'rejected']
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function GET(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const email = (user.email || '').toLowerCase()
  const svc = serviceClient()
  const company = req.nextUrl.searchParams.get('company')

  const { data: mine } = await svc.from('interview_debriefs')
    .select('id, company, role, round, interview_date, questions, difficulty, outcome, tips, share, created_at')
    .eq('email', email).order('created_at', { ascending: false }).limit(200)

  let bank: unknown[] | null = null
  let locked = false
  if (company) {
    if (await hasPrepAccess(user)) {
      const { data } = await svc.from('interview_debriefs')
        .select('id, role, round, interview_date, questions, difficulty, outcome, tips, created_at')
        .eq('company_key', companyKey(company)).eq('share', true).neq('email', email)
        .order('created_at', { ascending: false }).limit(30)
      bank = data || []
    } else {
      const { count } = await svc.from('interview_debriefs').select('id', { count: 'exact', head: true })
        .eq('company_key', companyKey(company)).eq('share', true)
      locked = true
      bank = Array(Math.min(count || 0, 30)).fill(null)
    }
  }
  return NextResponse.json({ mine: mine || [], bank, locked })
}

export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const email = (user.email || '').toLowerCase()
  const body = await req.json().catch(() => ({}))
  const svc = serviceClient()

  if (body.action === 'delete') {
    await svc.from('interview_debriefs').delete().eq('id', body.id).eq('email', email)
    return NextResponse.json({ ok: true })
  }

  const company = str(body.company, 120)
  const rawQs: unknown[] = Array.isArray(body.questions) ? body.questions : str(body.questions, 6000).split('\n')
  const questions = [...new Set(rawQs.map(q => str(q, 400).replace(/^(\d+[.)]|[-*•])\s*/, '')).filter(q => q.length > 3))].slice(0, 25)
  if (!company) return NextResponse.json({ error: 'Which company was the interview with?' }, { status: 400 })
  if (!questions.length) return NextResponse.json({ error: 'Add at least one question they asked.' }, { status: 400 })

  const date = str(body.date, 10)
  const difficulty = Number(body.difficulty)
  const row = {
    user_id: user.id, email, company, company_key: companyKey(company),
    role: str(body.role, 120) || null,
    round: ROUNDS.includes(body.round) ? body.round : null,
    interview_date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
    questions,
    difficulty: Number.isInteger(difficulty) && difficulty >= 1 && difficulty <= 5 ? difficulty : null,
    outcome: OUTCOMES.includes(body.outcome) ? body.outcome : 'awaiting',
    tips: str(body.tips, 1000) || null,
    share: body.share !== false,
  }
  const { data, error } = body.id
    ? await svc.from('interview_debriefs').update(row).eq('id', body.id).eq('email', email).select().single()
    : await svc.from('interview_debriefs').insert(row).select().single()
  if (error) return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 500 })
  return NextResponse.json({ ok: true, debrief: data })
}
