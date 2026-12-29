export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { denyUnlessAdmin } from '@/lib/adminAuth'
import { serviceClient } from '@/lib/tracker'

/**
 * Payments, leads, roasts and manual access for /admin. The page used to query
 * these tables from the browser with the public key; going through here means
 * they can be closed to everyone but the server (supabase/lock-admin-tables.sql).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const denied = denyUnlessAdmin(body?.password)
  if (denied) return denied

  const svc = serviceClient()
  const fail = (message: string, status = 500) => NextResponse.json({ error: message }, { status })

  switch (body.action) {
    case 'login':
      return NextResponse.json({ success: true })

    case 'resources': {
      const [purchases, leads] = await Promise.all([
        svc.from('resource_purchases').select('*').order('created_at', { ascending: false }),
        svc.from('leads').select('*').order('created_at', { ascending: false }),
      ])
      const error = purchases.error || leads.error
      if (error) return fail(error.message)
      return NextResponse.json({ purchases: purchases.data, leads: leads.data })
    }

    case 'roasts': {
      const { data, error } = await svc.from('roast_results')
        .select('id, email, tone, overall_score, grade, grade_label, domain, created_at')
        .order('created_at', { ascending: false }).limit(200)
      if (error) return fail(error.message)
      return NextResponse.json({ roasts: data })
    }

    case 'manual_access': {
      const { data, error } = await svc.from('manual_access').select('*').order('granted_at', { ascending: false })
      if (error) return fail(error.message)
      return NextResponse.json({ access: data })
    }

    case 'grant_access': {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Enter a valid email', 400)
      if (typeof body.accessType !== 'string' || !body.accessType) return fail('Choose an access type', 400)
      const { error } = await svc.from('manual_access').upsert(
        { email, access_type: body.accessType, granted_by: 'admin' },
        { onConflict: 'email' }
      )
      if (error) return fail(error.message)
      return NextResponse.json({ success: true })
    }

    case 'revoke_access': {
      if (!body.id) return fail('id required', 400)
      const { error } = await svc.from('manual_access').delete().eq('id', body.id)
      if (error) return fail(error.message)
      return NextResponse.json({ success: true })
    }

    default:
      return fail('Unknown action', 400)
  }
}
