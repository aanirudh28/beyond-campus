'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { COLORS, AptiStyles } from '@/app/components/apti/ui'
import AptiNav from '@/app/components/apti/Nav'
import {
  startSession, DOMAIN_ORDER, DOMAIN_NAMES, type Overview, type StartRequest, type TopicOverview,
} from '@/app/components/apti/practice'
import { LEVEL_NAMES, PASS_MARK, TEST_SIZE } from '@/lib/apti-levels'

const CSS = `
  .tp-wrap { max-width:1040px; margin:0 auto; padding:32px 20px 130px; }
  .tp-tabs { display:flex; gap:4px; overflow-x:auto; border-bottom:1px solid #E6E0D3; margin-bottom:8px; scrollbar-width:none; }
  .tp-tab { background:none; border:none; border-bottom:3px solid transparent; padding:12px 14px; font:inherit; font-size:15.5px; font-weight:600; color:#57534B !important; cursor:pointer; white-space:nowrap; }
  .tp-tab[aria-selected=true] { color:#121212 !important; border-bottom-color:#2B50E8; }
  .tp-row { border-bottom:1px solid #E6E0D3; }
  .tp-head { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:12px 20px; align-items:center; padding:18px 0; }
  .tp-name { background:none; border:none; padding:0; font:inherit; text-align:left; cursor:pointer; min-width:0; }
  .tp-name strong { font-size:17px; }
  .tp-name:hover strong { color:#2B50E8; }
  .tp-meter { grid-column:1 / -1; display:flex; align-items:center; gap:12px; }
  .tp-go { background:#2B50E8; color:#fff !important; border:none; border-radius:100px; padding:11px 20px; font:inherit; font-weight:700; font-size:15px; cursor:pointer; white-space:nowrap; min-height:44px; }
  .tp-go:hover:not(:disabled) { background:#1D3AB5; }
  .tp-go.quiet { background:#FFFFFF; color:#121212 !important; box-shadow:inset 0 0 0 1.5px #D6CFBF; }
  .tp-go.quiet:hover:not(:disabled) { background:#F4EFE4; }
  .tp-go:disabled { opacity:.55; cursor:default; }
  .tp-levels { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; }
  .tp-level { text-align:left; font:inherit; background:#FFFFFF; border:1.5px solid #E6E0D3; border-radius:14px; padding:14px; cursor:pointer; }
  .tp-level:hover:not(:disabled) { border-color:#2B50E8; }
  .tp-skill { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 12px; align-items:center; padding:11px 0; border-top:1px solid #EEE8DC; }
  .tp-link { background:none; border:none; font:inherit; font-size:14.5px; font-weight:700; color:#2B50E8 !important; cursor:pointer; padding:8px 0; }
  @media (min-width:760px) {
    .tp-head { grid-template-columns:minmax(0,1fr) 220px 158px; }
    .tp-meter { grid-column:auto; }
    .tp-go { width:158px; order:1; }
    .tp-levels { grid-template-columns:repeat(4, minmax(0,1fr)); }
  }
`

const MASTERY: Record<string, string> = {
  unseen: 'Not started', learning: 'Learning', familiar: 'Getting there', proficient: 'Strong', mastered: 'Mastered', rusty: 'Needs a refresh',
}

function Meter({ topic }: { topic: TopicOverview }) {
  const cleared = topic.levels.filter((l) => l.cleared).length
  return (
    <div className="tp-meter">
      <span role="img" aria-label={`${cleared} of ${topic.levels.length} levels cleared`} style={{ display: 'flex', gap: 4, flex: 1, maxWidth: 130 }}>
        {topic.levels.map((l, i) => (
          <span key={i} style={{
            flex: 1, height: 9, borderRadius: 3,
            background: l.cleared ? COLORS.correct : topic.next === i + 1 && l.done > 0 ? '#9DB2F8' : '#E6E0D3',
          }} />
        ))}
      </span>
      <span style={{ fontSize: 14, color: COLORS.muted, whiteSpace: 'nowrap' }}>{cleared}/{topic.levels.length} levels</span>
    </div>
  )
}

export default function TopicsPage() {
  const [data, setData] = useState<Overview | null>(null)
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ topic: string; text: string } | null>(null)
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    fetch('/api/apti/topics')
      .then((r) => {
        if (r.status === 401) { router.push('/login?next=/practice/map'); return null }
        if (!r.ok) throw new Error('load failed')
        return r.json()
      })
      .then((d: Overview | null) => { if (d && !cancelled) setData(d) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const domains = useMemo(() => DOMAIN_ORDER.filter((d) => data?.topics.some((t) => t.domain === d)), [data])
  const domain = picked ?? domains[0]
  const rows = (data?.topics ?? []).filter((t) => t.domain === domain).sort((a, b) => a.ord - b.ord)

  const go = async (topic: string, req: StartRequest) => {
    if (busy) return
    setBusy(true)
    setError(null)
    const r = await startSession(req)
    if ('setId' in r) { router.push(`/practice/set/${r.setId}`); return }
    setError({ topic, text: r.error })
    setBusy(false)
  }

  return (
    <main style={{ minHeight: '100vh' }}>
      <AptiStyles />
      <style>{CSS}</style>
      <div className="tp-wrap">
        <header style={{ marginBottom: 26 }}>
          <h1 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 'clamp(34px, 6vw, 46px)', lineHeight: 1.05, marginBottom: 10 }}>Topics</h1>
          <p style={{ color: COLORS.muted, fontSize: 16.5, lineHeight: 1.55, maxWidth: 620 }}>
            Each test has {TEST_SIZE} questions. Get {PASS_MARK} right to clear a level. Every level is open, so start where you like.
          </p>
        </header>

        {data && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 24px', marginBottom: 22, fontSize: 15.5, fontWeight: 700 }}>
            <Link href="/practice/sets" style={{ color: COLORS.blue, padding: '6px 0' }}>Data sets and passages ({data.sets.length}) →</Link>
            <Link href="/practice/saved" style={{ color: COLORS.blue, padding: '6px 0' }}>Saved questions ({data.saved}) →</Link>
          </div>
        )}

        {failed && <p style={{ color: COLORS.muted, padding: '40px 0' }}>We could not load your topics. Refresh the page to try again.</p>}
        {!data && !failed && <p role="status" style={{ color: COLORS.muted, padding: '40px 0' }}>Loading topics…</p>}

        {data && (
          <>
            <div className="tp-tabs" role="tablist" aria-label="Subjects">
              {domains.map((d) => (
                <button key={d} role="tab" aria-selected={d === domain} className="tp-tab" onClick={() => { setPicked(d); setOpen(null) }}>
                  {DOMAIN_NAMES[d] ?? d}
                </button>
              ))}
            </div>

            {rows.map((t) => {
              const isOpen = open === t.id
              return (
                <section key={t.id} className="tp-row">
                  <div className="tp-head">
                    <button className="tp-name" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : t.id)}>
                      <strong>{t.name}</strong>
                      <span aria-hidden style={{ color: COLORS.muted2, marginLeft: 8 }}>{isOpen ? '▴' : '▾'}</span>
                      <span style={{ display: 'block', fontSize: 14, color: COLORS.muted, marginTop: 3, lineHeight: 1.45 }}>
                        {t.done > 0 ? `${t.done} of ${t.total} questions tried` : `${t.total} questions`}
                        {t.mistakes > 0 && `, ${t.mistakes} to fix`}
                      </span>
                    </button>
                    <button className={`tp-go${t.next === null ? ' quiet' : ''}`} disabled={busy}
                      onClick={() => go(t.id, t.next === null ? { kind: 'revision', topicId: t.id } : { kind: 'level', topicId: t.id, level: t.next })}>
                      {t.next === null ? 'Revise' : `Level ${t.next}`} →
                    </button>
                    <Meter topic={t} />
                  </div>

                  {error?.topic === t.id && <p role="alert" style={{ color: COLORS.wrong, fontSize: 14.5, paddingBottom: 14 }}>{error.text}</p>}

                  {isOpen && (
                    <div className="apti-in" style={{ paddingBottom: 24 }}>
                      {t.line && <p style={{ fontSize: 15, color: COLORS.muted, marginBottom: 14 }}>{t.line}</p>}
                      <div className="tp-levels">
                        {t.levels.map((l, i) => (
                          <button key={i} className="tp-level" disabled={busy} onClick={() => go(t.id, { kind: 'level', topicId: t.id, level: i + 1 })}>
                            <strong style={{ display: 'block', fontSize: 15.5 }}>
                              {l.cleared && <span style={{ color: COLORS.correct }}>✓ </span>}Level {i + 1}
                            </strong>
                            <span style={{ display: 'block', fontSize: 14, color: COLORS.muted, marginTop: 2 }}>
                              {LEVEL_NAMES[t.levels.length === 4 ? i : Math.min(3, i + 1)]}, {l.total} questions
                            </span>
                            <span style={{ display: 'block', fontSize: 14, marginTop: 8, color: l.cleared ? COLORS.correct : COLORS.muted, fontWeight: 600 }}>
                              {l.best === null ? 'Not tried yet' : `Best: ${l.best} of ${TEST_SIZE}`}
                            </span>
                          </button>
                        ))}
                      </div>
                      {t.mistakes > 0 && (
                        <button className="tp-link" disabled={busy} style={{ marginTop: 10 }} onClick={() => go(t.id, { kind: 'revision', topicId: t.id })}>
                          Fix your {t.mistakes} mistake{t.mistakes === 1 ? '' : 's'} in this topic →
                        </button>
                      )}
                      <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '18px 0 8px', letterSpacing: 0 }}>Practise one skill</h3>
                      {t.skills.map((s) => (
                        <div key={s.id} className="tp-skill">
                          <span style={{ fontSize: 15 }}>
                            {s.name}
                            <span style={{ display: 'block', fontSize: 13.5, color: COLORS.muted }}>
                              {MASTERY[s.mastery] ?? s.mastery}{s.attempts > 0 && `, ${Math.round((s.correct / s.attempts) * 100)}% right`}
                            </span>
                          </span>
                          <button className="tp-link" disabled={busy} aria-label={`Practise ${s.name}`} onClick={() => go(t.id, { kind: 'topic', skillId: s.id })}>
                            Practise →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )
            })}
          </>
        )}
      </div>
      <AptiNav active="map" />
    </main>
  )
}
