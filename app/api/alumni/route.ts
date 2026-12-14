export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { cleanUrl, emailSimple, escHtml as esc, getRoles } from '@/lib/sessions'

// Alumni network: placed students who opted in to help (placements.referrals_open).
// Cohort members can request an intro; the alum's email is only shared once they accept.

const DASH = 'https://www.beyond-campus.in/dashboard#alumni'
const MAX_PENDING = 3
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  const svc = serviceClient()

  const [{ data: alumni }, { data: incoming }, { data: outgoing }] = await Promise.all([
    svc.from('placements').select('id, email, name, company, role, help_note, linkedin, created_at')
      .eq('referrals_open', true).order('created_at', { ascending: false }).limit(500),
    svc.from('intro_requests').select('id, requester_name, requester_email, message, resume_link, status, created_at, placements(company)')
      .eq('alum_email', roles.email).order('created_at', { ascending: false }).limit(100),
    svc.from('intro_requests').select('placement_id, status').eq('requester_email', roles.email),
  ])
  const mine = new Map((outgoing || []).map(o => [o.placement_id, o.status]))
  const list = (alumni || []).filter(a => a.email !== roles.email)

  return NextResponse.json({
    member: roles.isMember,
    // non-members only get a teaser (companies), never names
    alumni: roles.isMember
      ? list.map(a => ({ id: a.id, name: a.name || 'Beyond Campus alum', company: a.company, role: a.role, note: a.help_note, linkedin: a.linkedin, since: a.created_at, myRequest: mine.get(a.id) || null }))
      : [],
    companies: [...new Set(list.map(a => a.company))].slice(0, 40),
    count: list.length,
    incoming: (incoming || []).map(r => ({
      ...r,
      company: (r.placements as unknown as { company: string } | null)?.company || null,
      placements: undefined,
      requester_email: r.status === 'accepted' ? r.requester_email : null,
    })),
  })
}

export async function POST(req: NextRequest) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const roles = await getRoles(user)
  const body = await req.json().catch(() => ({}))
  const svc = serviceClient()

  if (body.action === 'request') {
    if (!roles.isMember) return NextResponse.json({ error: 'The alumni network is for cohort members.' }, { status: 403 })
    const message = str(body.message, 1200)
    if (message.length < 30) return NextResponse.json({ error: 'Write a short note (2-3 lines): who you are, the role you want and how they can help.' }, { status: 400 })
    const { data: alum } = await svc.from('placements').select('id, email, name, company, referrals_open').eq('id', body.placementId).maybeSingle()
    if (!alum || !alum.referrals_open || alum.email === roles.email) return NextResponse.json({ error: 'This alum is not taking requests right now.' }, { status: 404 })
    const { count } = await svc.from('intro_requests').select('id', { count: 'exact', head: true }).eq('requester_email', roles.email).eq('status', 'pending')
    if ((count || 0) >= MAX_PENDING) {
      return NextResponse.json({ error: `You have ${MAX_PENDING} requests waiting for a reply. Once one is answered, you can send another.` }, { status: 429 })
    }
    const { data: member } = await svc.from('cohort_members').select('name').eq('email', roles.email).maybeSingle()
    const requesterName = member?.name || user.user_metadata?.full_name || user.user_metadata?.name || roles.email.split('@')[0]
    const resume = cleanUrl(body.resumeLink)
    const { error } = await svc.from('intro_requests').insert({
      placement_id: alum.id, alum_email: alum.email, requester_email: roles.email, requester_name: requesterName, message, resume_link: resume,
    })
    if (error) {
      const dup = error.message.includes('duplicate')
      return NextResponse.json({ error: dup ? 'You have already sent this alum a request.' : 'Could not send. Try again.' }, { status: dup ? 409 : 500 })
    }
    await emailSimple(alum.email, `${requesterName} from Beyond Campus would love your help`, `A junior would like an intro`,
      `<p style="margin:0 0 12px;"><b style="color:#fff;">${esc(requesterName)}</b>, a current Beyond Campus cohort student, is asking for your help${alum.company ? ` with roles at <b style="color:#fff;">${esc(alum.company)}</b>` : ''}:</p>
       <p style="margin:0 0 12px;padding:12px 14px;border-left:3px solid #4F7CFF;background:rgba(255,255,255,0.04);font-style:italic;">${esc(message).replace(/\n/g, '<br>')}</p>
       ${resume ? `<p style="margin:0 0 12px;">Resume: <a href="${esc(resume)}" style="color:#93BBFF;">open</a></p>` : ''}
       <p style="margin:0;color:rgba(255,255,255,0.55);font-size:13.5px;">Your email stays private unless you accept. If you accept, we'll introduce you both by email.</p>`,
      { href: DASH, label: 'Accept or decline →' })
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'respond') {
    const { data: r } = await svc.from('intro_requests').select('*, placements(name, company, linkedin)')
      .eq('id', body.requestId).eq('alum_email', roles.email).maybeSingle()
    if (!r || r.status !== 'pending') return NextResponse.json({ error: 'Request not found.' }, { status: 404 })
    const accept = !!body.accept
    await svc.from('intro_requests').update({ status: accept ? 'accepted' : 'declined', responded_at: new Date().toISOString() }).eq('id', r.id)
    const p = r.placements as { name: string | null; company: string; linkedin: string | null } | null
    const alumName = p?.name || 'A Beyond Campus alum'
    if (accept) {
      await emailSimple(r.requester_email, `${alumName} accepted your intro request 🎉`, `You're connected with ${alumName}`,
        `<p style="margin:0 0 12px;"><b style="color:#fff;">${esc(alumName)}</b>${p?.company ? ` (${esc(p.company)})` : ''} is happy to help. Reach out directly:</p>
         <p style="margin:0 0 12px;">Email: <a href="mailto:${esc(roles.email)}" style="color:#93BBFF;">${esc(roles.email)}</a>${p?.linkedin ? `<br>LinkedIn: <a href="${esc(p.linkedin)}" style="color:#93BBFF;">profile</a>` : ''}</p>
         <p style="margin:0;color:rgba(255,255,255,0.55);font-size:13.5px;">Tip: keep it short, attach your resume, name the exact role, and thank them either way.</p>`)
      await emailSimple(roles.email, `You're connected with ${r.requester_name || 'a Beyond Campus student'}`, 'Thanks for paying it forward 🙌',
        `<p style="margin:0 0 12px;">We've shared your email with <b style="color:#fff;">${esc(r.requester_name || 'the student')}</b>. Their details:</p>
         <p style="margin:0 0 12px;">Email: <a href="mailto:${esc(r.requester_email)}" style="color:#93BBFF;">${esc(r.requester_email)}</a>${r.resume_link ? `<br>Resume: <a href="${esc(r.resume_link)}" style="color:#93BBFF;">open</a>` : ''}</p>`)
    } else {
      await emailSimple(r.requester_email, 'An update on your intro request', 'Not this time',
        `<p style="margin:0 0 12px;">${esc(alumName)} isn't able to help right now. That's usually about timing, not you.</p>
         <p style="margin:0;">There are other alumni in the network. Try someone else, or ask your mentor who to reach out to.</p>`,
        { href: DASH, label: 'Browse the alumni network →' })
    }
    return NextResponse.json({ ok: true, requesterEmail: accept ? r.requester_email : null })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
