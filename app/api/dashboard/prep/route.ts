export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { getAuthedUser, parseClaudeJson, recordGeneration, serviceClient } from '@/lib/tracker'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
const PREP_CAP = 15 // new prep kits per user per month (cached kits are free)

const systemPrompt = `You prepare Indian students and fresh graduates for a real job interview at a specific company, for non-tech roles (consulting, finance, BD, marketing, operations, Founder's Office, analyst roles).

Be specific to the company, its business and the role. No generic fluff. Keep every item short.

Return ONLY valid JSON, no markdown fences:
{
  "company_brief": <2 sentences: what the company does and what this role likely involves day to day>,
  "questions": [<8 objects {"category": "Role" | "Company" | "Behavioural" | "Case / Guesstimate", "q": <likely interview question>, "tip": <one-line hint on how to answer well>}>],
  "research": [<3 specific things to look up about the company before the interview>],
  "ask_them": [<3 sharp questions the candidate can ask the interviewer>]
}`

const keyOf = (company: string, role: string) => `${company}|${role}`.trim().toLowerCase()

export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const company = typeof body.company === 'string' ? body.company.trim().slice(0, 120) : ''
  const role = typeof body.role === 'string' ? body.role.trim().slice(0, 120) : ''
  if (!company) return NextResponse.json({ error: 'Company is required.' }, { status: 400 })
  const key = keyOf(company, role)

  const svc = serviceClient()
  const { data: cached } = await svc.from('ai_generations').select('output')
    .eq('user_id', user.id).eq('kind', 'interview_prep').eq('output->>key', key)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (cached && !body.refresh) return NextResponse.json(cached.output)
  if (body.cachedOnly) return NextResponse.json({ cached: false })

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const { count } = await svc.from('ai_generations').select('id', { count: 'exact', head: true })
    .eq('user_id', user.id).eq('kind', 'interview_prep').gte('created_at', monthStart.toISOString())
  if ((count || 0) >= PREP_CAP) {
    return NextResponse.json({ error: `You've used all ${PREP_CAP} prep kits for this month. They reset on the 1st.` }, { status: 429 })
  }

  // Use the JD they saved in the tracker for this company, if any.
  const { data: app } = await svc.from('applications').select('jd_text, notes')
    .eq('user_id', user.id).ilike('company', company.replace(/[%_\\]/g, '\\$&')).not('jd_text', 'is', null).limit(1).maybeSingle()

  const userPrompt = `Company: ${company}
Role: ${role || 'not specified (assume an entry-level business role)'}
${app?.jd_text ? `Job description excerpt:\n${app.jd_text.slice(0, 2000)}\n` : ''}Candidate: final-year / recent non-tech graduate (BBA/BCom/similar) applying off-campus in India.`

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1800,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })
    const raw = message.content[0].type === 'text' ? message.content[0].text : ''
    const data = { ...parseClaudeJson(raw), key, company, role, generated_at: new Date().toISOString() }
    if (!Array.isArray(data.questions)) throw new Error('bad output')
    await recordGeneration(user.id, 'interview_prep', data)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Could not generate the prep kit. Try again in a minute.' }, { status: 500 })
  }
}
