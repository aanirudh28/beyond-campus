export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getRoles } from '@/lib/sessions'
import { firmBySlug, composePost, type HiringPost } from '@/lib/hiring'
import { ROOM_KITS, SEED_THREADS, SEED_EMAIL } from '@/lib/hiring-room'

// Cohort-only firm forums. Members, mentors and admins can read, ask and reply;
// admins can pin and hide; authors can hide their own posts.

const resend = new Resend(process.env.RESEND_API_KEY ?? 'placeholder')
const TEAM_INBOX = 'bookings@beyond-campus.in'

type Row = HiringPost & { author_email: string; hidden: boolean }

// Never send emails or the hidden flag to the browser.
function publicPost(row: Row, viewer: string): HiringPost {
  return {
    id: row.id, firm: row.firm, parent_id: row.parent_id, author_name: row.author_name, author_role: row.author_role,
    body: row.body, pinned: row.pinned, created_at: row.created_at, mine: row.author_email === viewer,
  }
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
}

// Posts each firm's starter threads once (question by the team, answer by the
// mentor team). Hidden seeds still count, so removing one keeps it removed.
const seeded = new Set<string>()
async function ensureSeeds(firm: string) {
  const seeds = SEED_THREADS[firm]
  if (!seeds?.length || seeded.has(firm)) return
  const svc = serviceClient()
  const { count, error } = await svc.from('hiring_posts').select('id', { count: 'exact', head: true })
    .eq('firm', firm).eq('author_email', SEED_EMAIL)
  if (error) return
  seeded.add(firm)
  if (count) return
  const now = Date.now()
  for (const [i, s] of seeds.entries()) {
    const at = new Date(now - (i + 1) * 3600_000)
    const { data: q } = await svc.from('hiring_posts').insert({
      firm, author_email: SEED_EMAIL, author_name: 'Beyond Campus', author_role: 'team',
      body: composePost(s.flair, s.title, s.text || ''), pinned: !!s.pinned, created_at: at.toISOString(),
    }).select('id').single()
    if (!q) continue
    await svc.from('hiring_posts').insert({
      firm, parent_id: q.id, author_email: SEED_EMAIL, author_name: 'Mentor team', author_role: 'mentor',
      body: s.answer, created_at: new Date(at.getTime() + 600_000).toISOString(),
    })
  }
}

async function context() {
  const user = await getAuthedUser()
  if (!user) return null
  const roles = await getRoles(user)
  return { user, roles }
}

export async function GET(req: NextRequest) {
  const firm = firmBySlug(req.nextUrl.searchParams.get('firm') || '')
  if (!firm) return NextResponse.json({ error: 'Unknown firm' }, { status: 404 })
  const ctx = await context()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ctx.roles.isMember) return NextResponse.json({ member: false })

  await ensureSeeds(firm.slug)

  const { data, error } = await serviceClient()
    .from('hiring_posts').select('*')
    .eq('firm', firm.slug).eq('hidden', false)
    .order('created_at', { ascending: true }).limit(1000)
  const kit = ROOM_KITS[firm.slug] || null
  if (error) return NextResponse.json({ member: true, isAdmin: ctx.roles.isAdmin, posts: [], kit, setupNeeded: true })

  const posts = ((data || []) as Row[]).map(r => publicPost(r, ctx.roles.email))
  return NextResponse.json({ member: true, isAdmin: ctx.roles.isAdmin, posts, kit })
}

export async function POST(req: NextRequest) {
  const ctx = await context()
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { roles, user } = ctx
  if (!roles.isMember) return NextResponse.json({ error: 'The forum is for cohort members.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const action = String(body.action || '')
  const svc = serviceClient()

  if (action === 'ask' || action === 'reply') {
    const firm = firmBySlug(String(body.firm || ''))
    if (!firm) return NextResponse.json({ error: 'Unknown firm' }, { status: 404 })
    const text = typeof body.body === 'string' ? body.body.trim() : ''
    if (text.length < 2 || text.length > 4000) return NextResponse.json({ error: 'Write between 2 and 4,000 characters.' }, { status: 400 })

    let parentId: string | null = null
    if (action === 'reply') {
      const { data: parent } = await svc.from('hiring_posts').select('id, firm, parent_id')
        .eq('id', String(body.parentId || '')).maybeSingle()
      if (!parent || parent.firm !== firm.slug || parent.parent_id) return NextResponse.json({ error: 'Question not found' }, { status: 404 })
      parentId = parent.id
    }

    const { data: member } = await svc.from('cohort_members').select('name').eq('email', roles.email).maybeSingle()
    const meta = user.user_metadata || {}
    const name = (roles.mentor?.name || member?.name || meta.full_name || meta.name || roles.email.split('@')[0]) as string
    const role = roles.isAdmin ? 'team' : roles.mentor ? 'mentor' : 'member'

    const { data, error } = await svc.from('hiring_posts').insert({
      firm: firm.slug, parent_id: parentId, author_email: roles.email, author_name: name, author_role: role, body: text,
    }).select('*').single()
    if (error) return NextResponse.json({ error: 'Could not post. Try again in a minute.' }, { status: 500 })

    // New member questions go to the team inbox so nothing waits unanswered.
    if (action === 'ask' && role === 'member') {
      try {
        await resend.emails.send({
          from: 'Beyond Campus <bookings@beyond-campus.in>',
          to: TEAM_INBOX,
          subject: `New ${firm.name} forum question from ${name}`,
          html: `<p><b>${esc(name)}</b> asked in the ${esc(firm.name)} forum:</p><blockquote>${esc(text).replace(/\n/g, '<br>')}</blockquote><p><a href="https://www.beyond-campus.in/hiring/${firm.slug}/forum">Answer it in the forum</a></p>`,
        })
      } catch { /* the post is saved either way */ }
    }

    return NextResponse.json({ post: publicPost(data as Row, roles.email) })
  }

  if (action === 'pin' || action === 'hide') {
    const id = String(body.id || '')
    const { data: post } = await svc.from('hiring_posts').select('id, author_email').eq('id', id).maybeSingle()
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    const own = post.author_email === roles.email
    if (action === 'pin' && !roles.isAdmin) return NextResponse.json({ error: 'Only the team can pin.' }, { status: 403 })
    if (action === 'hide' && !roles.isAdmin && !own) return NextResponse.json({ error: 'You can only remove your own posts.' }, { status: 403 })
    const patch = action === 'pin' ? { pinned: !!body.value } : { hidden: true }
    const { error } = await svc.from('hiring_posts').update(patch).eq('id', id)
    if (error) return NextResponse.json({ error: 'Could not update.' }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
