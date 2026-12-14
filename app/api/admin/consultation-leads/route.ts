export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { serviceClient } from '@/lib/tracker'

const ADMIN_PASSWORD = 'beyondcampus2024'

/**
 * Call requests from the lead popup and the older homepage form.
 * The table's RLS only lets signed-in Supabase users read it, and the admin page
 * isn't signed in to Supabase, so the read has to happen here with the service role.
 */
export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({}))
  if (password !== ADMIN_PASSWORD) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await serviceClient().from('consultation_leads')
    .select('*').order('created_at', { ascending: false }).limit(1000)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ leads: data || [] })
}
