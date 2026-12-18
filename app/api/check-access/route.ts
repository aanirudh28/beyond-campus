import { NextResponse } from 'next/server'
import { getAuthedUser, hasPackAccess, serviceClient } from '@/lib/tracker'

// Resource pack access for the gated resource pages. Checks the email the
// visitor typed into the unlock popup AND the account they're signed in with,
// so a buyer (or someone the founder granted manual access) who logs in is
// unlocked without having to type their email into the popup again.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const typed = typeof body?.email === 'string' ? body.email.trim() : ''
  const user = await getAuthedUser().catch(() => null)
  const signedInEmail = user?.email || null

  let hasAccess = (await hasPackAccess(signedInEmail)) ||
    (!!typed && typed.toLowerCase() !== signedInEmail?.toLowerCase() && await hasPackAccess(typed))

  // Tracker Pro (or is_pro set by hand) includes the pack
  if (!hasAccess && user) {
    const { data } = await serviceClient().from('tracker_profiles').select('is_pro').eq('user_id', user.id).maybeSingle()
    hasAccess = !!data?.is_pro
  }

  return NextResponse.json({ hasAccess, signedInEmail, revoked: !hasAccess })
}
