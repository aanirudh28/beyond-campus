export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, hasPackAccess, serviceClient } from '@/lib/tracker'
import { getRoles } from '@/lib/sessions'
import { HANDBOOKS_PAGE, PRIVATE_FILES } from '@/lib/handbooks'
import { signedHandbookUrl } from '@/lib/handbooks-server'

// Paid handbook downloads. Signing in is required: a typed email is not enough here, because
// anyone who knows a buyer's email could type it. The bytes never pass through Vercel (302 to
// a signed Storage link), same as /api/hiring/file.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!PRIVATE_FILES.some(f => f.id === id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const go = (path: string) => NextResponse.redirect(new URL(path, req.url), { status: 302, headers: { 'Cache-Control': 'private, no-store' } })

  const user = await getAuthedUser()
  if (!user) return go(`/login?next=${encodeURIComponent(HANDBOOKS_PAGE)}`)

  let allowed = await hasPackAccess(user.email)
  if (!allowed) {
    const [{ data }, roles] = await Promise.all([
      serviceClient().from('tracker_profiles').select('is_pro').eq('user_id', user.id).maybeSingle(),
      getRoles(user), // founders and mentors
    ])
    allowed = !!data?.is_pro || roles.isMember
  }
  if (!allowed) return go(`${HANDBOOKS_PAGE}#pack`)

  const url = await signedHandbookUrl(id).catch(() => null)
  if (!url) {
    return new NextResponse('This file isn’t available right now. Please try again in a little while.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
  return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'private, no-store' } })
}
