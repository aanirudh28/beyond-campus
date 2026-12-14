export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { getAuthedUser, parseClaudeJson, recordGeneration, serviceClient } from '@/lib/tracker'
import { companyKey, hasPrepAccess } from '@/lib/access'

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

// JD uploads: PDF or a screenshot, sent as base64 (Vercel caps request bodies at ~4.5 MB).
const FILE_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'] as const
type FileType = (typeof FILE_TYPES)[number]
const MAX_FILE_B64 = 4_000_000

export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ access: await hasPrepAccess(user) })
}

export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!(await hasPrepAccess(user))) {
    return NextResponse.json({ error: 'LOCKED', message: 'Interview prep kits come with the Career Toolkit or the cohort.' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const company = typeof body.company === 'string' ? body.company.trim().slice(0, 120) : ''
  const role = typeof body.role === 'string' ? body.role.trim().slice(0, 120) : ''
  if (!company) return NextResponse.json({ error: 'Company is required.' }, { status: 400 })
  const key = keyOf(company, role)
  const jdText = typeof body.jdText === 'string' ? body.jdText.trim().slice(0, 12000) : ''
  const f = body.jdFile
  const jdFile = f && typeof f.data === 'string' && FILE_TYPES.includes(f.mediaType) ? { mediaType: f.mediaType as FileType, data: f.data as string } : null
  if (jdFile && jdFile.data.length > MAX_FILE_B64) {
    return NextResponse.json({ error: 'That file is too big. Use a file under 3 MB, or paste the JD text instead.' }, { status: 413 })
  }
  const hasNewJd = !!(jdText || jdFile)

  const svc = serviceClient()
  const { data: cached } = await svc.from('ai_generations').select('output')
    .eq('user_id', user.id).eq('kind', 'interview_prep').eq('output->>key', key)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (cached && !body.refresh && !hasNewJd) return NextResponse.json(cached.output)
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

  const jd = jdText || (!jdFile && app?.jd_text ? app.jd_text.slice(0, 4000) : '')

  // Real questions Beyond Campus students were asked at this company (interview debriefs).
  const { data: debriefs } = await svc.from('interview_debriefs').select('questions')
    .eq('company_key', companyKey(company)).eq('share', true).order('created_at', { ascending: false }).limit(10)
  const realQs = [...new Set((debriefs || []).flatMap(d => d.questions as string[]))].slice(0, 20)
  const userPrompt = `Company: ${company}
Role: ${role || 'not specified (assume an entry-level business role)'}
${jd ? `Job description:\n${jd}\n` : ''}${realQs.length ? `Questions real candidates were asked at ${company} recently (weave the most relevant ones in, adapted to this role):\n${realQs.map(q => `- ${q}`).join('\n')}\n` : ''}${jdFile ? 'The job description is attached. Base the questions on its specific requirements and responsibilities.\n' : ''}Candidate: final-year / recent non-tech graduate (BBA/BCom/similar) applying off-campus in India.`

  const content: Anthropic.ContentBlockParam[] = []
  if (jdFile?.mediaType === 'application/pdf') {
    content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: jdFile.data } })
  } else if (jdFile) {
    content.push({ type: 'image', source: { type: 'base64', media_type: jdFile.mediaType as 'image/png' | 'image/jpeg' | 'image/webp', data: jdFile.data } })
  }
  content.push({ type: 'text', text: userPrompt })

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1800,
      system: systemPrompt,
      messages: [{ role: 'user', content }],
    })
    const raw = message.content[0].type === 'text' ? message.content[0].text : ''
    const data = { ...parseClaudeJson(raw), key, company, role, used_jd: !!(jd || jdFile), used_bank: realQs.length, generated_at: new Date().toISOString() }
    if (!Array.isArray(data.questions)) throw new Error('bad output')
    await recordGeneration(user.id, 'interview_prep', data)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Could not generate the prep kit. Try again in a minute.' }, { status: 500 })
  }
}
