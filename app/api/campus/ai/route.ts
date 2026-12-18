export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { campusUser } from '@/lib/campus/server'
import { parseClaudeJson } from '@/lib/tracker'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
const MODEL = 'claude-haiku-4-5'

const clip = (v: unknown, n: number) => String(v ?? '').slice(0, n)

async function ask(system: string, user: string, maxTokens = 1500) {
  const msg = await anthropic.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: user }],
  })
  const text = msg.content.map(b => (b.type === 'text' ? b.text : '')).join('')
  return parseClaudeJson(text)
}

const VOICE = `Writing rules: plain, warm, professional Indian business English. No em dashes or en dashes (use commas or full stops). No "I hope this email finds you well", no "I am writing to". Never invent facts, numbers, rankings, alumni or past recruiters: use only the facts given. If a fact is missing, leave it out.`

export async function POST(req: NextRequest) {
  const { allowed } = await campusUser()
  if (!allowed) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const action = body.action as string

  try {
    if (action === 'extract') {
      // Pull company names out of a pasted peer-college placement report / recruiter list.
      const sectors = (body.sectors || []) as { key: string; label: string }[]
      const out = await ask(
        `You extract recruiting companies from text copied out of Indian college placement reports or recruiter lists. Return ONLY JSON, no fences:
{"companies":[{"name":string,"sector":string,"domain":string}]}
- name: the company's common name, cleaned (no "Pvt Ltd").
- sector: one of these keys: ${sectors.map(s => `${s.key} (${s.label})`).join(', ')}, or "other".
- domain: the company's main website domain if you are confident, else "".
- Skip anything that is not a company (headings, numbers, student names, salaries). Deduplicate.`,
        clip(body.text, 15000),
        4000,
      )
      return NextResponse.json(out)
    }

    if (action === 'suggest') {
      const existing = ((body.existing || []) as string[]).slice(0, 300).join('; ')
      const out = await ask(
        `You know the Indian entry-level job market well. Suggest companies that are known to hire fresh graduates (BBA, BCom, BA, MBA freshers) in India for business roles in the given sector. Prefer companies with a real campus or fresher hiring track record and a presence in India. Do not repeat companies from the existing list. Return ONLY JSON, no fences:
{"companies":[{"name":string,"domain":string,"why":string}]}
- domain: main website domain if confident, else "".
- why: under 12 words, the fresher roles they typically hire for.`,
        `Sector: ${clip(body.sectorLabel, 80)}\nCount: ${Math.min(Number(body.count) || 15, 25)}\nExisting (skip these): ${existing}`,
        2500,
      )
      return NextResponse.json(out)
    }

    if (action === 'draft') {
      const inst = body.institution || {}
      const step = Number(body.step) || 0 // 0 invite, 1 follow-up 1, 2 follow-up 2
      const facts = [
        `Institution: ${clip(inst.name, 120)}${inst.campus ? `, ${clip(inst.campus, 120)}` : ''}${inst.city ? `, ${clip(inst.city, 60)}` : ''}`,
        inst.programs && `Graduating programs: ${clip(inst.programs, 300)}`,
        inst.batchSize && `Batch size: ${clip(inst.batchSize, 100)}`,
        inst.driveWindow && `Placement season / drive window: ${clip(inst.driveWindow, 120)}`,
        inst.highlights && `Highlights (use at most two): ${clip(inst.highlights, 800)}`,
        `Sender: ${clip(inst.placementHead, 80) || '[Name]'}, ${clip(inst.designation, 80)}`,
        inst.phone && `Sender phone: ${clip(inst.phone, 30)}`,
      ].filter(Boolean).join('\n')
      const target = [
        `Company: ${clip(body.company, 120)}`,
        `Sector: ${clip(body.sectorLabel, 80)}`,
        `Roles this sector usually hires freshers for: ${clip(body.roles, 300)}`,
        body.contactName && `Recipient: ${clip(body.contactName, 80)}${body.contactTitle ? `, ${clip(body.contactTitle, 100)}` : ''}`,
      ].filter(Boolean).join('\n')

      const brief = step === 0
        ? `Write the FIRST email: the placement cell inviting the company's campus / talent acquisition team to recruit from this year's graduating batch. Max 160 words. Mention 1 or 2 roles that fit this company. Offer flexibility (on-campus, virtual or pooled drive, PPT, internships). One clear ask: reply with a convenient date or share a JD. Subject: specific, under 9 words, include the institution's short name.`
        : step === 1
          ? `Write FOLLOW-UP 1 to an invite sent a few days ago that got no reply. Max 80 words. Add one new useful detail (e.g. flexible virtual drive, or sharing student profiles in advance). Subject: "Re: " + a short version of the original invite subject.`
          : `Write FOLLOW-UP 2, the final polite nudge. Max 60 words. Make it easy to say "not this year" or to redirect to the right colleague. Subject: "Re: " + a short invite subject.`

      const out = await ask(
        `You draft recruiter outreach emails for Indian college placement cells. The email is sent by the placement officer from the college's own mailbox. ${VOICE}
Greet the recipient by first name if given, else "Dear Campus Recruitment Team". Sign off with the sender's name, designation, institution and phone (if given), each on its own line.
Return ONLY JSON, no fences: {"subject":string,"body":string} with \\n line breaks in body.`,
        `${brief}\n\nFACTS\n${facts}\n\nRECIPIENT\n${target}`,
        900,
      )
      return NextResponse.json(out)
    }

    if (action === 'classify') {
      const out = await ask(
        `You read a company's reply to a college placement cell's campus recruitment invite. Return ONLY JSON, no fences:
{"category":"interested"|"later"|"not_hiring"|"wrong_person"|"auto_reply"|"question","summary":string,"nextAction":string}
- summary: one line, under 20 words.
- nextAction: the placement officer's concrete next step, under 20 words (e.g. "Send student profiles and propose 2 dates in February").`,
        clip(body.text, 6000),
        400,
      )
      return NextResponse.json(out)
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    console.error('[campus-ai]', err)
    return NextResponse.json({ error: 'AI request failed, try again' }, { status: 502 })
  }
}
