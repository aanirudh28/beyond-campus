export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { serviceClient } from '@/lib/tracker'
import { cleanReport, REPORT_EVENT } from '@/lib/apti-reports'

// Open to anyone, no login: a student fresh out of a test will not sign up to
// help. The sender is not recorded, even when signed in. The limit is loose
// because a whole college can share one network address.
const LIMIT = 60
const HOUR = 3600_000
const seen = new Map<string, { n: number; from: number }>()

export async function POST(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()
  const now = Date.now()
  if (seen.size > 5000) seen.clear()
  const s = seen.get(ip)
  const cur = s && now - s.from < HOUR ? s : { n: 0, from: now }
  cur.n++
  seen.set(ip, cur)
  if (cur.n > LIMIT) return NextResponse.json({ error: 'Too many reports from this network. Try again in an hour.' }, { status: 429 })

  let body: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > 10_000) throw new Error('too long')
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }
  if (body?.website) return NextResponse.json({ ok: true }) // hidden field: only bots fill it
  const r = cleanReport(body)
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: 400 })
  const { error } = await serviceClient().from('apti_events').insert({ user_id: null, name: REPORT_EVENT, props: r.report })
  if (error) return NextResponse.json({ error: 'Could not save that. Try again in a minute.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
