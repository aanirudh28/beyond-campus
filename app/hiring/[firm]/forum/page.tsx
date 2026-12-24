'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { BrandStyles, BrandNav, Label } from '@/app/components/brand'
import { firmBySlug, firmThemeStyle, WHATSAPP_COMMUNITY_URL, type HiringPost } from '@/lib/hiring'
import { HIRING_CSS } from '../../styles'

type Data =
  | { member: false }
  | { member: true; isAdmin: boolean; posts: HiringPost[]; setupNeeded?: boolean }

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

async function post(payload: Record<string, unknown>) {
  const res = await fetch('/api/hiring', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || 'Something went wrong')
  return json
}

export default function FirmForumPage() {
  const slug = String(useParams().firm || '')
  const firm = firmBySlug(slug)
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [ask, setAsk] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [replyOpen, setReplyOpen] = useState<string | null>(null)
  const [reply, setReply] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/hiring?firm=${encodeURIComponent(slug)}`)
      if (res.status === 401) { window.location.href = `/login?next=/hiring/${slug}/forum`; return }
      if (!res.ok) throw new Error()
      setData(await res.json())
    } catch { setFailed(true) }
  }, [slug])

  useEffect(() => { load() }, [load])

  const threads = useMemo(() => {
    if (!data?.member) return []
    const qs = data.posts.filter(p => !p.parent_id)
    const replies = (id: string) => data.posts.filter(p => p.parent_id === id)
    return qs
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || +new Date(b.created_at) - +new Date(a.created_at))
      .map(q => ({ q, replies: replies(q.id) }))
  }, [data])

  if (!firm) return <div className="bc"><BrandStyles /><div className="fr-wrap">This forum does not exist. <Link href="/hiring" className="fr-link">See all guides</Link></div></div>

  const submitAsk = async () => {
    if (ask.trim().length < 2) return
    setBusy(true); setErr('')
    try { await post({ action: 'ask', firm: slug, body: ask }); setAsk(''); await load() } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  const submitReply = async (parentId: string) => {
    if (reply.trim().length < 2) return
    setBusy(true); setErr('')
    try { await post({ action: 'reply', firm: slug, parentId, body: reply }); setReply(''); setReplyOpen(null); await load() } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  const act = async (action: 'pin' | 'hide', id: string, value?: boolean) => {
    if (action === 'hide' && !window.confirm('Remove this post?')) return
    try { await post({ action, id, value }); await load() } catch (e) { setErr((e as Error).message) }
  }

  const isAdmin = data?.member ? data.isAdmin : false

  const Meta = ({ p }: { p: HiringPost }) => (
    <div className="fr-meta">
      <span className="fr-name">{p.author_name || 'Member'}</span>
      {p.author_role === 'team' && <span className="fr-badge">Beyond Campus</span>}
      {p.author_role === 'mentor' && <span className="fr-badge fr-badge-mentor">Mentor</span>}
      {p.pinned && <span className="fr-pin">Pinned</span>}
      <span>· {ago(p.created_at)}</span>
    </div>
  )
  const Actions = ({ p, isQ }: { p: HiringPost; isQ: boolean }) => (
    <div className="fr-actions">
      {isQ && <button className="fr-link" onClick={() => { setReplyOpen(replyOpen === p.id ? null : p.id); setReply('') }}>Reply</button>}
      {isQ && isAdmin && <button className="fr-link fr-link-muted" onClick={() => act('pin', p.id, !p.pinned)}>{p.pinned ? 'Unpin' : 'Pin'}</button>}
      {(isAdmin || p.mine) && <button className="fr-link fr-link-muted" onClick={() => act('hide', p.id)}>Remove</button>}
    </div>
  )

  return (
    <div className={`bc${firm.theme ? ' hg-themed' : ''}`} style={firmThemeStyle(firm)}>
      <BrandStyles />
      <style>{HIRING_CSS}</style>
      <BrandNav
        links={[{ label: `${firm.name} guide`, href: `/hiring/${firm.slug}` }, { label: 'Sessions', href: '/sessions' }]}
        cta={<Link href="/dashboard" className="bc-btn bc-btn-outline bc-btn-sm">Dashboard</Link>}
      />
      <div className="fr-wrap">
        {firm.theme?.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={firm.theme.logo} alt={`${firm.name} logo`} className="hg-firmlogo" style={{ height: 36, marginBottom: 18 }} />
        )}
        <Label>Cohort members only</Label>
        <h1 className="bc-h3" style={{ fontSize: 'clamp(30px, 4vw, 44px)', marginBottom: 10 }}>{firm.name} forum</h1>
        <p className="bc-muted" style={{ fontSize: 16, lineHeight: 1.6, marginBottom: 24 }}>
          Ask anything about your {firm.name} application. Anirudh and the mentors answer here, so everyone in the cohort benefits from each answer.
          {' '}<Link href={`/hiring/${firm.slug}`} className="fr-link">Read the full {firm.name} guide</Link>
        </p>

        {!data && !failed && <p className="bc-muted">Loading…</p>}
        {failed && <p className="fr-err">Could not load the forum. Refresh to try again.</p>}

        {data && !data.member && (
          <div className="fr-card">
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>This forum is for cohort members</h2>
            <p className="bc-muted" style={{ lineHeight: 1.6 }}>
              The full {firm.name} guide is free for everyone. To ask your own questions and get answers from Anirudh and our mentors, join the Placement Cohort. Meanwhile, our free WhatsApp community shares openings and updates.
            </p>
            <div className="bc-cta-row" style={{ marginTop: 18 }}>
              <a href={WHATSAPP_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-primary">Join the WhatsApp community</a>
              <Link href="/cohort" className="bc-btn bc-btn-outline">See the Placement Cohort</Link>
            </div>
          </div>
        )}

        {data?.member && (
          <>
            <div className="fr-card fr-faq" style={{ marginBottom: 16 }}>
              <Label>Start here · from Anirudh</Label>
              {firm.faq.map(f => (
                <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
              ))}
            </div>

            {firm.resources && firm.resources.length > 0 && (
              <div className="fr-card" style={{ marginBottom: 16 }}>
                <Label>Prep material · cohort only</Label>
                <div className="fr-files">
                  {firm.resources.map(r => (
                    <a key={r.id} className="fr-file" href={`/api/hiring/file?firm=${firm.slug}&id=${r.id}`} target="_blank" rel="noopener noreferrer">
                      <span className="fr-file-icon" aria-hidden>PDF</span>
                      <span>
                        <strong>{r.title}</strong>
                        <span className="fr-file-note">{r.note}</span>
                        {r.credit && <span className="fr-file-credit">By {r.credit}. Shared for your personal prep, please don&apos;t repost.</span>}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {data.setupNeeded ? (
              <div className="fr-card">
                {isAdmin
                  ? <p>The forum table is not set up yet. Paste <code>supabase/hiring-forum.sql</code> into the Supabase SQL editor and run it once.</p>
                  : <p className="bc-muted">Questions open here very soon.</p>}
              </div>
            ) : (
              <>
                <div className="fr-card fr-ask">
                  <textarea
                    placeholder={`Ask a question about ${firm.name}. Be specific: your background, which round, what you are unsure about.`}
                    value={ask} maxLength={4000} onChange={e => setAsk(e.target.value)}
                  />
                  <div className="fr-row">
                    <span className="bc-fine" style={{ marginTop: 0 }}>Don&apos;t share actual test or interview questions you were asked to keep private.</span>
                    <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy || ask.trim().length < 2} onClick={submitAsk}>Post question</button>
                  </div>
                  {err && <p className="fr-err" style={{ marginTop: 8 }}>{err}</p>}
                </div>

                {threads.length === 0 && (
                  <p className="bc-muted" style={{ marginTop: 18 }}>No questions yet. Ask the first one above.</p>
                )}
                {threads.map(({ q, replies }) => (
                  <div key={q.id} className="fr-card fr-thread">
                    <Meta p={q} />
                    <div className="fr-body">{q.body}</div>
                    <Actions p={q} isQ />
                    {(replies.length > 0 || replyOpen === q.id) && (
                      <div className="fr-replies">
                        {replies.map(r => (
                          <div key={r.id}>
                            <Meta p={r} />
                            <div className="fr-body">{r.body}</div>
                            <Actions p={r} isQ={false} />
                          </div>
                        ))}
                        {replyOpen === q.id && (
                          <div className="fr-reply">
                            <textarea autoFocus placeholder="Write a reply" value={reply} maxLength={4000} onChange={e => setReply(e.target.value)} />
                            <div className="fr-row" style={{ justifyContent: 'flex-end' }}>
                              <button className="fr-link fr-link-muted" onClick={() => setReplyOpen(null)}>Cancel</button>
                              <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy || reply.trim().length < 2} onClick={() => submitReply(q.id)}>Reply</button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
