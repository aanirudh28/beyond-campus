'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { BrandStyles, BrandNav } from '@/app/components/brand'
import { firmBySlug, firmThemeStyle, parsePost, composePost, FLAIRS, WHATSAPP_COMMUNITY_URL, type HiringPost, type RoomKit } from '@/lib/hiring'
import { HIRING_CSS } from '../../styles'

type Data =
  | { member: false }
  | { member: true; isAdmin: boolean; posts: HiringPost[]; kit: RoomKit | null; setupNeeded?: boolean }
type Tab = 'discuss' | 'kit' | 'material'

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

async function send(payload: Record<string, unknown>) {
  const res = await fetch('/api/hiring', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || 'Something went wrong')
  return json
}

const IconChat = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /></svg>
)

export default function FirmRoomPage() {
  const slug = String(useParams().firm || '')
  const firm = firmBySlug(slug)
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState<Tab>('discuss')
  const [filter, setFilter] = useState<string>('All')
  const [open, setOpen] = useState<string | null>(null)
  const [composing, setComposing] = useState(false)
  const [flair, setFlair] = useState<string>(FLAIRS[0])
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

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
    const byParent = new Map<string, HiringPost[]>()
    for (const p of data.posts) if (p.parent_id) byParent.set(p.parent_id, [...(byParent.get(p.parent_id) || []), p])
    return data.posts
      .filter(p => !p.parent_id)
      .map(q => {
        const replies = byParent.get(q.id) || []
        return { q, parsed: parsePost(q.body), replies, answered: replies.some(r => r.author_role !== 'member') }
      })
      .sort((a, b) => Number(b.q.pinned) - Number(a.q.pinned) || +new Date(b.q.created_at) - +new Date(a.q.created_at))
  }, [data])

  const shown = threads.filter(t =>
    filter === 'All' ? true : filter === 'Unanswered' ? !t.answered : t.parsed.flair === filter)

  const nextDate = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    return firm?.keyDates?.find(d => new Date(d.iso + 'T00:00:00') >= today) || null
  }, [firm])
  const daysTo = (iso: string) => {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    return Math.round((+new Date(iso + 'T00:00:00') - +today) / 86400000)
  }

  if (!firm) return <div className="bc"><BrandStyles /><div className="rm-wrap">This room does not exist. <Link href="/hiring" className="fr-link">See all guides</Link></div></div>

  const isAdmin = data?.member ? data.isAdmin : false
  const kit = data?.member ? data.kit : null

  const submitAsk = async () => {
    if (title.trim().length < 5) { setErr('Give your question a title of a few words.'); return }
    setBusy(true); setErr('')
    try {
      await send({ action: 'ask', firm: slug, body: composePost(flair, title, details) })
      setTitle(''); setDetails(''); setComposing(false); setFilter('All'); await load()
    } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  const submitReply = async (parentId: string) => {
    if (reply.trim().length < 2) return
    setBusy(true); setErr('')
    try { await send({ action: 'reply', firm: slug, parentId, body: reply }); setReply(''); await load() } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }
  const act = async (action: 'pin' | 'hide', id: string, value?: boolean) => {
    if (action === 'hide' && !window.confirm('Remove this post?')) return
    try { await send({ action, id, value }); await load() } catch (e) { setErr((e as Error).message) }
  }

  const Avatar = ({ p }: { p: HiringPost }) => (
    <span className={`rm-av rm-av-${p.author_role}`} aria-hidden>{(p.author_name || 'M').trim().charAt(0).toUpperCase()}</span>
  )
  const Meta = ({ p }: { p: HiringPost }) => (
    <div className="rm-meta">
      <Avatar p={p} />
      <span className="rm-name">{p.author_name || 'Member'}</span>
      {p.author_role === 'team' && p.author_name !== 'Beyond Campus' && <span className="rm-badge">Beyond Campus</span>}
      {p.author_role === 'mentor' && <span className="rm-badge rm-badge-mentor">Mentor</span>}
      <span className="rm-dim">· {ago(p.created_at)}</span>
    </div>
  )

  const sidebar = (
    <aside className="rm-side">
      {nextDate && (
        <div className="rm-card rm-next">
          <div className="rm-side-k">Next up</div>
          <div className="rm-next-n">{daysTo(nextDate.iso) === 0 ? 'Today' : `${daysTo(nextDate.iso)} days`}</div>
          <div className="rm-next-l">{nextDate.label}</div>
        </div>
      )}
      {firm.keyDates && (
        <div className="rm-card">
          <div className="rm-side-k">Key dates</div>
          <ul className="rm-dates">
            {firm.keyDates.map(d => {
              const past = daysTo(d.iso) < 0
              return (
                <li key={d.iso} className={past ? 'past' : nextDate?.iso === d.iso ? 'next' : ''}>
                  <span>{new Date(d.iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  {d.label}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <div className="rm-card">
        <div className="rm-side-k">Room rules</div>
        <ol className="rm-rules">
          <li>Search before you ask. Your question may already be answered.</li>
          <li>Give context: your experience, the round, what you tried.</li>
          <li>Never post actual case questions you were asked to keep private.</li>
        </ol>
        <Link href={`/hiring/${firm.slug}`} className="fr-link" style={{ fontSize: 14 }}>Read the public guide</Link>
      </div>
    </aside>
  )

  return (
    <div className={`bc${firm.theme ? ' hg-themed' : ''}`} style={firmThemeStyle(firm)}>
      <BrandStyles />
      <style>{HIRING_CSS}</style>
      <BrandNav
        links={[{ label: `${firm.name} guide`, href: `/hiring/${firm.slug}` }, { label: 'Sessions', href: '/sessions' }]}
        cta={<Link href="/dashboard" className="bc-btn bc-btn-outline bc-btn-sm">Dashboard</Link>}
      />

      <div className="rm-banner">
        <div className="rm-wrap rm-banner-in">
          {firm.theme?.logo && (
            <span className="rm-logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={firm.theme.logo} alt={`${firm.name} logo`} />
            </span>
          )}
          <div>
            <h1 className="rm-title">{firm.name} room</h1>
            <p className="rm-sub">Ask anything about your {firm.name} application. Our mentors answer here.</p>
          </div>
        </div>
      </div>

      <div className="rm-wrap">
        {!data && !failed && <p className="bc-muted" style={{ padding: '32px 0' }}>Loading…</p>}
        {failed && <p className="fr-err" style={{ padding: '32px 0' }}>Could not load the room. Refresh to try again.</p>}

        {data && !data.member && (
          <div className="rm-card rm-gate">
            <h2>This room is for Placement Cohort members</h2>
            <p className="bc-muted">The {firm.name} guide stays free for everyone. Inside the room: {firm.resources?.length ? 'case booklets, ' : ''}a day-by-day prep plan, the case round broken down, and mentors answering your own questions.</p>
            <div className="bc-cta-row" style={{ marginTop: 18 }}>
              <Link href="/cohort" className="bc-btn bc-btn-primary">See the Placement Cohort</Link>
              <a href={WHATSAPP_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-outline">Join the WhatsApp community</a>
            </div>
          </div>
        )}

        {data?.member && (
          <>
            <nav className="rm-tabs" role="tablist">
              {([['discuss', 'Discussions'], ['kit', 'Prep kit'], ['material', 'Material']] as [Tab, string][])
                .filter(([t]) => t !== 'kit' || kit)
                .filter(([t]) => t !== 'material' || firm.resources?.length)
                .map(([t, label]) => (
                  <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{label}</button>
                ))}
            </nav>

            <div className="rm-grid">
              <main>
                {tab === 'discuss' && (data.setupNeeded ? (
                  <div className="rm-card">
                    {isAdmin
                      ? <p>The forum table is not set up yet. Paste <code>supabase/hiring-forum.sql</code> into the Supabase SQL editor and run it once.</p>
                      : <p className="bc-muted">Discussions open here very soon.</p>}
                  </div>
                ) : (
                  <>
                    {!composing ? (
                      <button className="rm-card rm-ask-btn" onClick={() => setComposing(true)}>
                        <span className="rm-ask-fake">Ask a question about {firm.name}…</span>
                        <span className="bc-btn bc-btn-primary bc-btn-sm">Ask</span>
                      </button>
                    ) : (
                      <div className="rm-card rm-compose">
                        <div className="rm-flairs">
                          {FLAIRS.map(f => (
                            <button key={f} className={`rm-flair rm-flair-btn${flair === f ? ' on' : ''}`} onClick={() => setFlair(f)}>{f}</button>
                          ))}
                        </div>
                        <input className="rm-input" autoFocus maxLength={160} placeholder="Title: your question in one line" value={title} onChange={e => setTitle(e.target.value)} />
                        <textarea className="rm-input" maxLength={3600} placeholder="Details (optional): your experience, which round, what you have tried" value={details} onChange={e => setDetails(e.target.value)} />
                        <div className="rm-row">
                          <span className="rm-dim" style={{ fontSize: 13 }}>The team is notified when you post.</span>
                          <span style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                            <button className="fr-link fr-link-muted" onClick={() => { setComposing(false); setErr('') }}>Cancel</button>
                            <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy || title.trim().length < 5} onClick={submitAsk}>Post</button>
                          </span>
                        </div>
                        {err && <p className="fr-err">{err}</p>}
                      </div>
                    )}

                    <div className="rm-filters">
                      {['All', 'Unanswered', ...FLAIRS].map(f => (
                        <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>
                      ))}
                    </div>

                    {shown.length === 0 && <p className="bc-muted" style={{ padding: '20px 4px' }}>{filter === 'Unanswered' ? 'Every question has an answer. Nice.' : 'Nothing here yet. Ask the first one.'}</p>}

                    {shown.map(({ q, parsed, replies, answered }) => {
                      const isOpen = open === q.id
                      return (
                        <article key={q.id} className={`rm-card rm-post${q.pinned ? ' pinned' : ''}${isOpen ? ' open' : ''}`}>
                          <div className="rm-post-head">
                            <Meta p={q} />
                            {q.pinned && <span className="rm-pin">Pinned</span>}
                          </div>
                          <button className="rm-post-main" onClick={() => { setOpen(isOpen ? null : q.id); setReply('') }} aria-expanded={isOpen}>
                            <div className="rm-tags">
                              {parsed.flair && <span className="rm-flair">{parsed.flair}</span>}
                              {answered && <span className="rm-answered">Answered</span>}
                            </div>
                            <h3 className="rm-post-t">{parsed.title || parsed.text.slice(0, 140)}</h3>
                            {parsed.title && parsed.text && <p className={`rm-post-x${isOpen ? '' : ' clamp'}`}>{parsed.text}</p>}
                            {!parsed.title && parsed.text.length > 140 && isOpen && <p className="rm-post-x">{parsed.text}</p>}
                          </button>
                          <div className="rm-post-foot">
                            <button className="rm-foot-btn" onClick={() => { setOpen(isOpen ? null : q.id); setReply('') }}>
                              <IconChat /> {replies.length === 0 ? 'Reply' : `${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
                            </button>
                            {isAdmin && <button className="rm-foot-btn" onClick={() => act('pin', q.id, !q.pinned)}>{q.pinned ? 'Unpin' : 'Pin'}</button>}
                            {(isAdmin || q.mine) && <button className="rm-foot-btn" onClick={() => act('hide', q.id)}>Remove</button>}
                          </div>

                          {isOpen && (
                            <div className="rm-thread">
                              {replies.map(r => (
                                <div key={r.id} className={`rm-reply${r.author_role !== 'member' ? ' staff' : ''}`}>
                                  <Meta p={r} />
                                  <div className="rm-reply-b">{r.body}</div>
                                  {(isAdmin || r.mine) && <button className="rm-foot-btn" style={{ marginTop: 6 }} onClick={() => act('hide', r.id)}>Remove</button>}
                                </div>
                              ))}
                              <div className="rm-reply-box">
                                <textarea className="rm-input" placeholder="Add a reply" value={reply} maxLength={4000} onChange={e => setReply(e.target.value)} />
                                <div className="rm-row" style={{ justifyContent: 'flex-end' }}>
                                  <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy || reply.trim().length < 2} onClick={() => submitReply(q.id)}>Reply</button>
                                </div>
                                {err && <p className="fr-err">{err}</p>}
                              </div>
                            </div>
                          )}
                        </article>
                      )
                    })}
                  </>
                ))}

                {tab === 'kit' && kit && (
                  <div className="rm-kit">
                    <section className="rm-card">
                      <h2 className="rm-h">Your plan to Round 2</h2>
                      <ol className="rm-plan">
                        {kit.plan.map(p => (
                          <li key={p.when}>
                            <div className="rm-plan-when">{p.when}</div>
                            <div>
                              <h3>{p.title}</h3>
                              <ul>{p.tasks.map(t => <li key={t}>{t}</li>)}</ul>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>

                    <section className="rm-card">
                      <h2 className="rm-h">How the case round works</h2>
                      <p className="rm-lede">From {firm.name}&apos;s own case booklet. Three skills are tested:</p>
                      <div className="rm-tests">
                        {kit.tests.map(t => <div key={t.title}><strong>{t.title}</strong><span>{t.detail}</span></div>)}
                      </div>
                      <p className="rm-lede" style={{ marginTop: 22 }}>Every case moves through four parts:</p>
                      <ol className="rm-parts">
                        {kit.parts.map((p, i) => (
                          <li key={p.title}>
                            <span className="rm-part-n">{i + 1}</span>
                            <div>
                              <h3>{p.title}</h3>
                              <p>{p.detail}</p>
                              <p className="rm-eg">{p.example}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>

                    <section className="rm-card">
                      <h2 className="rm-h">Practice cases</h2>
                      <p className="rm-lede">All nine are in {firm.name}&apos;s booklet (Material tab). Do the worked ones first, then the rest without notes.</p>
                      <ul className="rm-cases">
                        {kit.practice.map(c => (
                          <li key={c.title}>
                            <span>{c.title}</span>
                            <span className="rm-case-tags"><span className="rm-sector">{c.sector}</span><span className={c.worked ? 'rm-worked' : 'rm-solo'}>{c.worked ? 'Worked' : 'Solo'}</span></span>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="rm-card">
                      <h2 className="rm-h">The 90-second video</h2>
                      <div className="rm-video">
                        {kit.video.map(v => (
                          <div key={v.time}>
                            <div className="rm-video-t">{v.time}</div>
                            <h3>{v.title}</h3>
                            <p>{v.detail}</p>
                          </div>
                        ))}
                      </div>
                      <ul className="rm-checks">{kit.videoChecks.map(c => <li key={c}>{c}</li>)}</ul>
                    </section>

                    <section className="rm-card">
                      <h2 className="rm-h">Read before your case rounds</h2>
                      <p className="rm-lede">{kit.readingNote}</p>
                      <div className="rm-reading">
                        {kit.reading.map(r => (
                          <div key={r.sector}>
                            <div className="rm-side-k">{r.sector}</div>
                            <ul>{r.items.map(i => <li key={i}>{i}</li>)}</ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                )}

                {tab === 'material' && firm.resources && (
                  <div className="rm-card">
                    <h2 className="rm-h">Material</h2>
                    <div className="fr-files">
                      {firm.resources.map(r => (
                        <a key={r.id} className="fr-file" href={`/api/hiring/file?firm=${firm.slug}&id=${r.id}`} target="_blank" rel="noopener noreferrer">
                          <span className="fr-file-icon" aria-hidden>PDF</span>
                          <span>
                            <strong>{r.title}</strong>
                            <span className="fr-file-note">{r.note}</span>
                            {r.credit && <span className="fr-file-credit">By {r.credit}. For your own prep, please don&apos;t repost.</span>}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </main>
              {sidebar}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
