import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Channel attribution rollup for /admin. Answers the one question the June
// distribution plan cannot currently answer: of the WhatsApp drop, Reels and
// TPO outreach, which is actually producing leads and signups?
//
// Aggregates in JS rather than through the attribution_rollup view so the tab
// still renders if only the ALTER TABLE half of attribution-schema.sql was run.

const ADMIN_PASSWORD = 'beyondcampus2024'

interface ChannelRow {
  source: string
  medium: string
  leads: number
  signups: number
  campaigns: Record<string, number>
  lastSeen: string | null
}

interface AttributedRow {
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  created_at: string
}

function bucket(rows: AttributedRow[], kind: 'leads' | 'signups', into: Map<string, ChannelRow>) {
  for (const row of rows) {
    const source = row.utm_source?.trim() || 'direct'
    const medium = row.utm_medium?.trim() || '—'
    const key = `${source}|${medium}`

    let entry = into.get(key)
    if (!entry) {
      entry = { source, medium, leads: 0, signups: 0, campaigns: {}, lastSeen: null }
      into.set(key, entry)
    }

    entry[kind] += 1
    const campaign = row.utm_campaign?.trim()
    if (campaign) entry.campaigns[campaign] = (entry.campaigns[campaign] ?? 0) + 1
    if (!entry.lastSeen || row.created_at > entry.lastSeen) entry.lastSeen = row.created_at
  }
}

export async function POST(req: Request) {
  try {
    const { password, days } = await req.json()
    if (password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const windowDays = Number.isFinite(days) && days > 0 && days <= 365 ? Math.floor(days) : 30
    const since = new Date(Date.now() - windowDays * 86_400_000).toISOString()

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const [leadsRes, signupsRes] = await Promise.all([
      supabase
        .from('leads')
        .select('utm_source, utm_medium, utm_campaign, created_at')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(5000),
      supabase
        .from('signup_attribution')
        .select('utm_source, utm_medium, utm_campaign, created_at')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(5000),
    ])

    // The signup_attribution table may not exist yet if the SQL has not been
    // pasted. That is a setup state, not an error — report it so the tab can
    // tell the founder what to do instead of showing an empty table.
    const pendingSetup =
      (leadsRes.error?.message.includes('utm_source') ? 'leads' : null) ??
      (signupsRes.error?.message.includes('signup_attribution') ? 'signup_attribution' : null)

    if (leadsRes.error && !pendingSetup) {
      return NextResponse.json({ error: leadsRes.error.message }, { status: 500 })
    }

    const channels = new Map<string, ChannelRow>()
    bucket((leadsRes.data as AttributedRow[]) ?? [], 'leads', channels)
    bucket((signupsRes.data as AttributedRow[]) ?? [], 'signups', channels)

    const rows = [...channels.values()].sort(
      (a, b) => (b.leads + b.signups) - (a.leads + a.signups)
    )

    return NextResponse.json({
      data: {
        windowDays,
        pendingSetup,
        totalLeads: rows.reduce((sum, r) => sum + r.leads, 0),
        totalSignups: rows.reduce((sum, r) => sum + r.signups, 0),
        attributedLeads: rows.filter(r => r.source !== 'direct').reduce((sum, r) => sum + r.leads, 0),
        rows,
      },
    })
  } catch (error) {
    console.error('Admin channels error:', error)
    return NextResponse.json({ error: 'Failed to fetch channels' }, { status: 500 })
  }
}
