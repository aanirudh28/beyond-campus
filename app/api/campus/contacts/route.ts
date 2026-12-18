export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { campusUser } from '@/lib/campus/server'

// Finds recruiting / HR contacts for a company domain via Hunter.io (free plan: 25 searches a
// month, up to 10 emails per search). The client caches results on the company so a domain is
// only searched once.

type HunterEmail = {
  value: string
  type: 'personal' | 'generic'
  confidence: number
  first_name: string | null
  last_name: string | null
  position: string | null
  department: string | null
}

const RECRUIT = /campus|university|graduate|talent|recruit|hiring|acquisition|\bhr\b|human|people|staffing/i
const GENERIC_OK = /^(campus|careers?|jobs|hr|recruit|recruitment|talent|hiring|people|university|graduates?)[._-]?/i

async function hunter(domain: string, params: string, key: string) {
  const url = `https://api.hunter.io/v2/domain-search?domain=${encodeURIComponent(domain)}&limit=10&${params}&api_key=${key}`
  const res = await fetch(url, { cache: 'no-store' })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = json?.errors?.[0]?.details || `Hunter error ${res.status}`
    throw new Error(msg)
  }
  return (json?.data?.emails || []) as HunterEmail[]
}

export async function POST(req: NextRequest) {
  const { allowed } = await campusUser()
  if (!allowed) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })

  const key = process.env.HUNTER_API_KEY
  if (!key) return NextResponse.json({ error: 'NO_KEY' }, { status: 400 })

  const { domain } = await req.json().catch(() => ({}))
  const d = String(domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return NextResponse.json({ error: 'Invalid domain' }, { status: 400 })

  try {
    let emails = await hunter(d, 'department=hr', key)
    if (!emails.length) emails = (await hunter(d, 'type=generic', key)).filter(e => GENERIC_OK.test(e.value.split('@')[0]))

    const contacts = emails
      .map(e => {
        const name = [e.first_name, e.last_name].filter(Boolean).join(' ')
        const title = e.position || (e.type === 'generic' ? 'Team inbox' : e.department ? `${e.department.toUpperCase()} team` : '')
        const score = (RECRUIT.test(title) ? 50 : 0) + (/campus|university|graduate/i.test(title) ? 40 : 0) + e.confidence / 10
        return { name: name || e.value.split('@')[0], title, email: e.value, confidence: e.confidence, score }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(c => ({ name: c.name, title: c.title, email: c.email, confidence: c.confidence }))

    return NextResponse.json({ contacts })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Lookup failed' }, { status: 502 })
  }
}
