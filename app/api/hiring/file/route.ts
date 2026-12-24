export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles } from '@/lib/sessions'
import { firmBySlug } from '@/lib/hiring'
import { MATERIALS_BUCKET } from '@/lib/recordings-server'

// Cohort-only firm downloads (case booklets). The PDFs live in the PRIVATE
// `cohort-files` Storage bucket at hiring/<firm>/<file>, never in this repo
// (the repo is public on GitHub). Members get a short-lived signed link.
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const firm = firmBySlug(sp.get('firm') || '')
  const resource = firm?.resources?.find(r => r.id === sp.get('id'))
  if (!firm || !resource) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const forum = `/hiring/${firm.slug}/forum`
  const user = await getAuthedUser()
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(forum)}`, req.url))
  const roles = await getRoles(user)
  // Non-members land on the forum page, which explains how to get access.
  if (!roles.isMember) return NextResponse.redirect(new URL(forum, req.url))

  const { data } = await serviceClient().storage.from(MATERIALS_BUCKET)
    .createSignedUrl(`hiring/${firm.slug}/${resource.file}`, 60 * 10, { download: false })
  if (!data?.signedUrl) {
    return new NextResponse('This file is being uploaded. Please try again in a little while.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: { 'Cache-Control': 'private, no-store' } })
}
