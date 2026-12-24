export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles } from '@/lib/sessions'
import { firmBySlug } from '@/lib/hiring'
import { MATERIALS_BUCKET } from '@/lib/recordings-server'

// Cohort-only firm downloads (case booklets). The PDFs live in the PRIVATE
// `cohort-files` Storage bucket in a hiring/<firm> folder, never in this repo
// (the repo is public on GitHub). Folder and file names are matched loosely
// (any case; file found by a keyword) so dashboard uploads work as named.
// Members get a short-lived signed link.

async function findPath(slug: string, match: string): Promise<string | null> {
  const store = serviceClient().storage.from(MATERIALS_BUCKET)
  const pick = async (dir: string, test: (name: string) => boolean) => {
    const { data } = await store.list(dir, { limit: 100 })
    const hit = (data || []).find(f => f.name !== '.emptyFolderPlaceholder' && test(f.name.toLowerCase()))
    return hit ? (dir ? `${dir}/${hit.name}` : hit.name) : null
  }
  const root = await pick('', n => n === 'hiring')
  const firmDir = root && await pick(root, n => n === slug)
  return firmDir ? pick(firmDir, n => n.includes(match) && n.endsWith('.pdf')) : null
}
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

  const filePath = await findPath(firm.slug, resource.match)
  const { data } = filePath
    ? await serviceClient().storage.from(MATERIALS_BUCKET).createSignedUrl(filePath, 60 * 10, { download: false })
    : { data: null }
  if (!data?.signedUrl) {
    return new NextResponse('This file is being uploaded. Please try again in a little while.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: { 'Cache-Control': 'private, no-store' } })
}
