export const runtime = 'nodejs'
export const revalidate = 3600

import { NextResponse } from 'next/server'
import { serviceClient } from '@/lib/tracker'

/** Approved placements whose students agreed to be featured (for /results). No emails or CTC. */
export async function GET() {
  const { data } = await serviceClient().from('placements')
    .select('id, name, company, role, quote, created_at')
    .eq('approved', true).eq('show_publicly', true)
    .order('created_at', { ascending: false }).limit(60)
  const list = (data || []).map(p => {
    const parts = (p.name || 'A Beyond Campus student').trim().split(/\s+/)
    return {
      id: p.id,
      name: parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0],
      company: p.company, role: p.role, quote: p.quote, date: p.created_at,
    }
  })
  return NextResponse.json({ placements: list })
}
