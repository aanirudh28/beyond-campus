'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  GRAD, COLORS, Card, PrimaryBtn, Mono, DOMAIN_LABELS, AptiStyles,
} from '@/app/components/apti/ui'
import AptiNav from '@/app/components/apti/Nav'
import { trackAptiEvent } from '@/app/components/apti/track'
import { shareChallengeCard } from '@/app/components/apti/share'
import { startSession as begin, type Overview, type StartRequest } from '@/app/components/apti/practice'

// First-class doorways to the rest of the platform — the tab bar is for
// switching, these are for discovering.
function ExploreCard({ href, glyph, title, line, accent, style, onClick }: {
  href: string; glyph: string; title: string; line: string; accent: string
  style?: React.CSSProperties; onClick?: () => void
}) {
  return (
    <Link href={href} onClick={onClick} className="apti-option" style={{
      display: 'flex', flexDirection: 'column', gap: 8,
      padding: '18px 16px', borderRadius: 18,
      background: accent, border: '1px solid transparent',
      position: 'relative', overflow: 'hidden', ...style,
    }}>
      <span style={{
        width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,0.7)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, lineHeight: 1,
      }}>{glyph}</span>
      <span style={{ fontSize: 15.5, fontWeight: 700 }}>{title}</span>
      <span style={{ fontSize: 12.5, color: COLORS.muted, lineHeight: 1.5 }}>{line}</span>
      <span style={{ fontSize: 13.5, color: COLORS.blue, fontWeight: 700, marginTop: 'auto' }}>Open →</span>
    </Link>
  )
}
import type { SetSummary } from '@/app/components/apti/SetPlayer'

interface TodayData {
  set: {
    id: string
    date: string
    cursor: number
    total: number
    completedAt: string | null
    summary: SetSummary | null
    reviewCount: number
  }
  profile: {
    streak: number
    longestStreak: number
    lastSetDate: string | null
    ratings: Record<string, number>
  }
  nextUp: {
    dueReviews: number
    weakestSkill: { id: string; slug: string; name: string; accuracy: number } | null
  }
  community?: { completedToday: number }
}

interface ChallengeData {
  available: boolean
  total?: number
  participants?: number
  my?: null | { setId: string; done: boolean; correct?: number; totalTimeMs?: number; topPct?: number }
}

// ambient presence reads as an empty room below this (doc 09)
const PRESENCE_MIN = 25

function fmtDuration(ms: number): string {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function PracticePage() {
  const [data, setData] = useState<TodayData | null>(null)
  const [challenge, setChallenge] = useState<ChallengeData | null>(null)
  const [overview, setOverview] = useState<Overview | null>(null)
  const [challengeBusy, setChallengeBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sessionBusy, setSessionBusy] = useState(false)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const router = useRouter()

  const startChallenge = async () => {
    if (challengeBusy) return
    if (challenge?.my && !challenge.my.done) { router.push(`/practice/set/${challenge.my.setId}`); return }
    setChallengeBusy(true)
    try {
      const res = await fetch('/api/apti/challenge', { method: 'POST' })
      const d = await res.json()
      if (res.ok) router.push(`/practice/set/${d.setId}`)
    } catch { /* the card simply stays; retry on next tap */ } finally {
      setChallengeBusy(false)
    }
  }

  const startSession = async (payload: StartRequest) => {
    if (sessionBusy) return
    setSessionBusy(true)
    setSessionError(null)
    const r = await begin(payload)
    if ('setId' in r) { router.push(`/practice/set/${r.setId}`); return }
    setSessionError(r.error)
    setSessionBusy(false)
  }

  useEffect(() => {
    let cancelled = false
    fetch('/api/apti/daily-set')
      .then((r) => {
        if (r.status === 401) { router.push('/login?next=/practice'); return null }
        if (!r.ok) throw new Error('load failed')
        return r.json()
      })
      .then((d: TodayData | null) => {
        if (!d || cancelled) return
        // brand-new account → the diagnostic IS the onboarding
        const isFresh = Object.keys(d.profile.ratings ?? {}).length === 0 &&
          d.set.cursor === 0 && !d.set.completedAt && !d.profile.lastSetDate
        if (isFresh && !sessionStorage.getItem('apti_skip_onboarding')) {
          router.replace('/practice/start')
          return
        }
        setData(d)
      })
      .catch(() => { if (!cancelled) setError('Could not load today’s set. Refresh to retry.') })
    // challenge is additive — its failure must never block the Today page
    fetch('/api/apti/challenge')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ChallengeData | null) => { if (d && !cancelled) setChallenge(d) })
      .catch(() => {})
    fetch('/api/apti/topics')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Overview | null) => { if (d && !cancelled) setOverview(d) })
      .catch(() => {})
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata',
  })

  return (
    <main style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden' }}>
      <AptiStyles />
      <style>{`
        .td-wrap { max-width:520px; margin:0 auto; padding:28px 20px 110px; }
        .td-pick { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:14px; align-items:center; width:100%; text-align:left; background:none; border:none; border-top:1px solid #E6E0D3; padding:15px 0; font:inherit; cursor:pointer; }
        .td-pick:hover strong { color:#2B50E8; }
        @media (min-width:1024px) {
          .td-wrap { max-width:1080px; padding:44px 32px 80px; }
          .td-brand { visibility:hidden; }
          .td-top { margin-bottom:0 !important; }
          .td-cols { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:48px; align-items:start; }
        }
      `}</style>

      {/* ambient aurora */}
      <div aria-hidden style={{
        position: 'absolute', top: -180, left: '50%', transform: 'translateX(-50%)',
        width: 640, height: 420, borderRadius: '50%', pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center, rgba(43,80,232,0.16), rgba(106,75,224,0.06) 55%, transparent 75%)',
        filter: 'blur(40px)', animation: 'aurora-drift 14s ease-in-out infinite alternate',
      }} />

      <div className="td-wrap" style={{ position: 'relative' }}>
        {/* header */}
        <header className="td-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 44 }}>
          <Link href="/" className="td-brand" style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 19, letterSpacing: -0.4 }}>
            Beyond Campus <span style={{ color: COLORS.blue }}>Apti</span>
          </Link>
          {data && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 7, padding: '7px 14px',
              borderRadius: 100, background: '#F4EFE4', border: `1px solid ${COLORS.hair}`,
            }}>
              <span style={{
                fontSize: 15,
                animation: data.profile.streak > 0 ? 'apti-flame 1.8s ease-in-out infinite' : 'none',
                display: 'inline-block',
                filter: data.profile.streak > 0 ? 'none' : 'grayscale(1) opacity(0.5)',
              }}>🔥</span>
              <Mono style={{ fontSize: 14, fontWeight: 600 }}>{data.profile.streak}</Mono>
            </div>
          )}
        </header>

        {error && <p style={{ color: COLORS.muted, textAlign: 'center', padding: '60px 0' }}>{error}</p>}

        {!data && !error && (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <div style={{
              width: 36, height: 36, margin: '0 auto 18px', borderRadius: '50%',
              border: '3px solid rgba(43,80,232,0.2)', borderTopColor: COLORS.blue,
              animation: 'spin 0.8s linear infinite',
            }} />
            <p style={{ color: COLORS.muted2, fontSize: 14 }}>Building today&rsquo;s set…</p>
          </div>
        )}

        {data && (() => {
          const { set, profile } = data
          const done = !!set.completedAt
          const started = set.cursor > 0 && !done
          const remaining = set.total - set.cursor

          return (
            <div className="td-cols">
              <div>
              {/* hero */}
              <div className="apti-in" style={{ marginBottom: 22 }}>
                <p className="mono-label" style={{ marginBottom: 10 }}>{today}</p>
                <h1 style={{
                  fontFamily: 'var(--display)', fontWeight: 800, fontSize: 'clamp(36px, 9vw, 46px)',
                  lineHeight: 1.02, marginBottom: 10,
                }}>
                  {done ? <>Done for <em>today.</em></>
                    : started ? <>Pick up where you <em>left off.</em></>
                    : <>Your {set.total} questions for <em>today.</em></>}
                </h1>
                <p style={{ color: COLORS.muted, fontSize: 16, lineHeight: 1.55 }}>
                  {done
                    ? 'Nice work. Your streak is safe. Come back tomorrow for a fresh set.'
                    : started
                      ? `Only ${remaining} question${remaining === 1 ? '' : 's'} to go.`
                      : `About ${Math.ceil(set.total * 1.2)} minutes. They get harder or easier based on how you answer.`}
                </p>
              </div>

              {/* this week: the chain you don't want to break */}
              <WeekStrip streak={profile.streak} lastSetDate={profile.lastSetDate} doneToday={done} />

              {/* set card */}
              <Card style={{ padding: 24, marginBottom: 18, borderRadius: 24, boxShadow: '0 10px 30px rgba(18,18,18,0.06)' }}>
                {!done && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 18 }}>
                      {[
                        { n: String(set.total), l: 'questions' },
                        { n: `~${Math.ceil(set.total * 1.2)}`, l: 'minutes' },
                        { n: String(set.reviewCount), l: set.reviewCount === 1 ? 'retry' : 'retries' },
                      ].map((s) => (
                        <div key={s.l} style={{ background: '#F4EFE4', borderRadius: 14, padding: '12px 10px', textAlign: 'center' }}>
                          <Mono style={{ display: 'block', fontSize: 22, fontWeight: 700 }}>{s.n}</Mono>
                          <span style={{ fontSize: 12.5, color: COLORS.muted }}>{s.l}</span>
                        </div>
                      ))}
                    </div>
                    {started && (
                      <div style={{ marginBottom: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: COLORS.muted, marginBottom: 6 }}>
                          <span>Progress</span><Mono>{set.cursor}/{set.total}</Mono>
                        </div>
                        <div style={{ height: 8, background: '#EEE8DC', borderRadius: 100, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${(set.cursor / set.total) * 100}%`, background: GRAD, borderRadius: 100 }} />
                        </div>
                      </div>
                    )}
                    <PrimaryBtn className="apti-cta" onClick={() => router.push(`/practice/set/${set.id}`)}>
                      {started ? `Continue (${remaining} left) →` : 'Start →'}
                    </PrimaryBtn>
                    {!started && set.reviewCount > 0 && (
                      <p style={{ textAlign: 'center', fontSize: 13, color: COLORS.muted, marginTop: 12 }}>
                        Includes {set.reviewCount} question{set.reviewCount === 1 ? '' : 's'} you got wrong before, so you can get {set.reviewCount === 1 ? 'it' : 'them'} right this time.
                      </p>
                    )}
                  </>
                )}

                {done && set.summary && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
                      <span style={{
                        width: 52, height: 52, borderRadius: '50%', background: COLORS.correctBg, color: COLORS.correct,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800,
                      }}>✓</span>
                      <div>
                        <Mono style={{ fontSize: 30, fontWeight: 700 }}>
                          {set.summary.correct}<span style={{ color: COLORS.muted2, fontSize: 18 }}>/{set.total}</span>
                        </Mono>
                        <span style={{ display: 'block', color: COLORS.muted, fontSize: 14 }}>correct today</span>
                      </div>
                    </div>
                    {Object.entries(set.summary.ratingDeltas ?? {}).map(([domain, delta]) => (
                      <div key={domain} style={{
                        display: 'flex', justifyContent: 'space-between', padding: '11px 0',
                        borderTop: `1px solid ${COLORS.hair}`, fontSize: 14,
                      }}>
                        <span style={{ color: COLORS.muted }}>{DOMAIN_LABELS[domain] ?? domain} level</span>
                        <Mono style={{ color: (delta as number) > 0 ? COLORS.correct : (delta as number) < 0 ? COLORS.wrong : COLORS.muted2, fontWeight: 700 }}>
                          {(delta as number) > 0 ? `▲ +${delta}` : (delta as number) < 0 ? `▼ ${delta}` : '· 0'}
                        </Mono>
                      </div>
                    ))}
                    <Link href={`/practice/review/${set.id}`} style={{
                      display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: 10,
                      padding: '13px', borderRadius: 100, border: `1.5px solid ${COLORS.hair}`,
                      fontSize: 15, fontWeight: 700, color: COLORS.blue,
                    }}>
                      See answers and explanations →
                    </Link>
                  </div>
                )}
              </Card>
              {/* ambient presence — real count, shown only once the room is full enough */}
              {(data.community?.completedToday ?? 0) >= PRESENCE_MIN && (
                <p style={{ textAlign: 'center', fontSize: 13, color: COLORS.muted2, margin: '-6px 0 18px' }}>
                  <span style={{ color: COLORS.correct }}>●</span>{' '}
                  <Mono style={{ color: COLORS.muted }}>{data.community!.completedToday}</Mono> students did today&rsquo;s set
                </p>
              )}

              {/* keep going — extra practice with real reasons */}
              {done && (data.nextUp.dueReviews > 0 || data.nextUp.weakestSkill) && (
                <div className="apti-in" style={{ marginBottom: 18 }}>
                  <p className="mono-label" style={{ marginBottom: 12 }}>Keep going?</p>
                  {sessionError && <p style={{ color: COLORS.wrong, fontSize: 13, marginBottom: 10 }}>{sessionError}</p>}
                  <div style={{ display: 'grid', gap: 10 }}>
                    {data.nextUp.dueReviews > 0 && (
                      <button
                        onClick={() => startSession({ kind: 'review' })}
                        disabled={sessionBusy}
                        className="apti-option"
                        style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          padding: '16px 18px', borderRadius: 14, fontFamily: 'inherit', fontSize: 15,
                          background: COLORS.stretchBg, border: '1px solid rgba(217,119,6,0.3)',
                          color: '#121212', cursor: 'pointer', textAlign: 'left',
                        }}
                      >
                        <span>
                          <strong>↺ Clear your backlog</strong>
                          <span style={{ display: 'block', fontSize: 12.5, color: COLORS.muted, marginTop: 3 }}>
                            {data.nextUp.dueReviews} question{data.nextUp.dueReviews === 1 ? '' : 's'} that beat you, due for redemption
                          </span>
                        </span>
                        <span style={{ color: COLORS.stretch }}>→</span>
                      </button>
                    )}
                    {data.nextUp.weakestSkill && (
                      <button
                        onClick={() => startSession({ kind: 'topic', skillId: data.nextUp.weakestSkill!.id })}
                        disabled={sessionBusy}
                        className="apti-option"
                        style={{
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          padding: '16px 18px', borderRadius: 14, fontFamily: 'inherit', fontSize: 15,
                          background: 'rgba(43,80,232,0.07)', border: '1px solid rgba(43,80,232,0.3)',
                          color: '#121212', cursor: 'pointer', textAlign: 'left',
                        }}
                      >
                        <span>
                          <strong>◎ Drill {data.nextUp.weakestSkill.name}</strong>
                          <span style={{ display: 'block', fontSize: 12.5, color: COLORS.muted, marginTop: 3 }}>
                            Your weakest skill right now, {data.nextUp.weakestSkill.accuracy}% accuracy
                          </span>
                        </span>
                        <span style={{ color: COLORS.blueSoft }}>→</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              </div>
              <div>
              {/* carry on with a topic, and today's shared sets */}
              {overview && (() => {
                const going = [...overview.topics].filter((t) => t.next !== null && t.done > 0).sort((a, b) => b.done - a.done)[0]
                const picks = overview.today.flatMap((g) => overview.sets.filter((x) => x.group === g))
                if (!going && picks.length === 0) return null
                return (
                  <div className="apti-in" style={{ marginBottom: 26 }}>
                    <h2 style={{ fontSize: 20, fontWeight: 800, fontFamily: 'var(--display)', marginBottom: 10 }}>Also for today</h2>
                    {sessionError && !done && <p role="alert" style={{ color: COLORS.wrong, fontSize: 14, marginBottom: 10 }}>{sessionError}</p>}
                    {going && (
                      <button className="td-pick" disabled={sessionBusy} onClick={() => startSession({ kind: 'level', topicId: going.id, level: going.next! })}>
                        <span>
                          <strong style={{ fontSize: 16 }}>{going.name}, level {going.next}</strong>
                          <span style={{ display: 'block', fontSize: 14, color: COLORS.muted, marginTop: 2 }}>Carry on with your topic, 5 questions</span>
                        </span>
                        <span style={{ color: COLORS.blue, fontWeight: 700 }}>→</span>
                      </button>
                    )}
                    {picks.map((x) => (
                      <button key={x.group} className="td-pick" disabled={sessionBusy} onClick={() => startSession({ kind: 'set', group: x.group })}>
                        <span>
                          <strong style={{ fontSize: 16 }}>{x.title}</strong>
                          <span style={{ display: 'block', fontSize: 14, color: COLORS.muted, marginTop: 2 }}>
                            {x.kind === 'data' ? 'Data set of the day' : 'Passage of the day'}, about {x.minutes} minutes
                          </span>
                        </span>
                        <span style={{ fontWeight: 700, color: x.best !== null ? COLORS.correct : COLORS.blue }}>{x.best !== null ? `${x.best}/${x.count}` : '→'}</span>
                      </button>
                    ))}
                  </div>
                )
              })()}

              {/* what next: four plain doorways */}
              <div className="apti-in" style={{ marginBottom: 18 }}>
                <p className="mono-label" style={{ marginBottom: 12 }}>More practice</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <ExploreCard
                    href="/practice/map"
                    glyph="📚" title="Practise a topic"
                    line="Percentages, seating, case maths and more."
                    accent="#DCE4FF"
                  />
                  <ExploreCard
                    href="/practice/mocks"
                    glyph="⏱" title="Timed mock test"
                    line="From 15 minutes to a full 50 question paper."
                    accent="#E8E2FF"
                  />
                  <ExploreCard
                    href="/practice/panic"
                    glyph="🎯" title="Test coming up?"
                    line="Get a day-by-day plan up to your test date."
                    accent="#FFE2D1"
                  />
                  <ExploreCard
                    href="/practice/stats"
                    glyph="📈" title="My progress"
                    line="What you get right, what to fix next."
                    accent="#DDF3E6"
                  />
                </div>
              </div>
              {/* daily challenge — same 3 questions for everyone (doc 09/11) */}
              {challenge?.available && (
                <Card style={{ padding: 20, marginBottom: 18, position: 'relative', overflow: 'hidden' }}>
                  <div aria-hidden style={{
                    position: 'absolute', inset: 0, pointerEvents: 'none',
                    background: 'linear-gradient(135deg, rgba(106,75,224,0.08), transparent 55%)',
                  }} />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <p className="mono-label" style={{ color: COLORS.purple }}>⚡ Daily Challenge</p>
                    {(challenge.participants ?? 0) >= PRESENCE_MIN && (
                      <Mono style={{ fontSize: 12, color: COLORS.muted2 }}>{challenge.participants} in today</Mono>
                    )}
                  </div>
                  {challenge.my?.done ? (
                    <div>
                      <p style={{ fontSize: 15, lineHeight: 1.6 }}>
                        <Mono style={{ fontWeight: 700 }}>{challenge.my.correct}/{challenge.total}</Mono>
                        {typeof challenge.my.totalTimeMs === 'number' && challenge.my.totalTimeMs > 0 && (
                          <> in <Mono style={{ fontWeight: 700 }}>{fmtDuration(challenge.my.totalTimeMs)}</Mono></>
                        )}
                        {typeof challenge.my.topPct === 'number' && (
                          <span style={{ color: COLORS.blueSoft }}> , top {challenge.my.topPct}% today</span>
                        )}
                      </p>
                      <p style={{ fontSize: 12.5, color: COLORS.muted2, margin: '6px 0 12px' }}>
                        Same 3 questions for every student. New ones at midnight.
                      </p>
                      <button
                        onClick={() => shareChallengeCard({
                          correct: challenge.my!.correct ?? 0,
                          total: challenge.total ?? 3,
                          totalTimeMs: challenge.my!.totalTimeMs,
                          topPct: challenge.my!.topPct,
                        })}
                        className="apti-option"
                        style={{
                          padding: '10px 18px', borderRadius: 100, fontFamily: 'inherit', fontSize: 13.5,
                          background: '#F4EFE4', border: `1px solid ${COLORS.hair}`,
                          color: '#121212', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        Challenge a friend ↗
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={startChallenge}
                      disabled={challengeBusy}
                      className="apti-option"
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%',
                        padding: '14px 16px', borderRadius: 14, fontFamily: 'inherit', fontSize: 15,
                        background: 'rgba(106,75,224,0.08)', border: '1px solid rgba(106,75,224,0.35)',
                        color: '#121212', cursor: 'pointer', textAlign: 'left',
                      }}
                    >
                      <span>
                        <strong>{challenge.my ? 'Resume the challenge' : `Same ${challenge.total} questions, every student`}</strong>
                        <span style={{ display: 'block', fontSize: 12.5, color: COLORS.muted, marginTop: 3 }}>
                          {challenge.my ? 'Finish what you started' : 'Everyone gets the same 3 today. See how you rank.'}
                        </span>
                      </span>
                      <span style={{ color: COLORS.purple }}>→</span>
                    </button>
                  )}
                </Card>
              )}

              {/* level */}
              {Object.keys(profile.ratings).length > 0 && (
                <Card style={{ padding: 22, marginBottom: 18 }}>
                  <p className="mono-label" style={{ marginBottom: 14 }}>Your level</p>
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(3, Object.keys(profile.ratings).length)}, 1fr)`, gap: 14 }}>
                    {Object.entries(profile.ratings).map(([domain, rating]) => (
                      <div key={domain}>
                        <Mono style={{ fontSize: 26, fontWeight: 700, display: 'block', lineHeight: 1.1 }}>
                          {rating as number}
                        </Mono>
                        <span style={{ fontSize: 13, color: COLORS.muted }}>{DOMAIN_LABELS[domain] ?? domain}</span>
                      </div>
                    ))}
                  </div>
                  <p style={{ margin: '14px 0 0', fontSize: 13, color: COLORS.muted, lineHeight: 1.55 }}>
                    Everyone starts near 1200. A right answer moves it up, a miss moves it down. Harder questions move it more.
                  </p>
                </Card>
              )}

              {/* small links */}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, margin: '8px 0 18px' }}>
                {[
                  { href: '/practice/history', label: '📓 Past sessions' },
                  { href: '/practice/circles', label: '👥 Study with friends' },
                  { href: '/program', label: '🧭 Talk to a mentor' },
                ].map((l) => (
                  <Link key={l.href} href={l.href}
                    onClick={l.href === '/program' ? () => trackAptiEvent('cohort_cta_clicked', { surface: 'nav' }) : undefined}
                    style={{
                      padding: '9px 14px', borderRadius: 100, fontSize: 13.5, fontWeight: 600,
                      background: '#FFFFFF', border: `1px solid ${COLORS.hair}`,
                    }}>
                    {l.label}
                  </Link>
                ))}
              </div>
              {/* longest streak footnote */}
              {profile.longestStreak > 1 && (
                <p style={{ textAlign: 'center', fontSize: 12.5, color: COLORS.muted2 }}>
                  Longest streak: <Mono style={{ color: COLORS.muted }}>{profile.longestStreak} days</Mono>
                </p>
              )}
              </div>
            </div>
          )
        })()}
      </div>
      <AptiNav active="today" />
    </main>
  )
}

// Last 7 days as ticks, derived from the streak: the run covers the days
// ending at lastSetDate. Today stays open until the set is done.
function WeekStrip({ streak, lastSetDate, doneToday }: { streak: number; lastSetDate: string | null; doneToday: boolean }) {
  const ist = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const now = new Date()
  const todayKey = ist(now)
  const last = lastSetDate ? new Date(lastSetDate + 'T12:00:00+05:30') : null
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 86400000)
    const key = ist(d)
    let ticked = false
    if (last && streak > 0) {
      const diff = Math.round((last.getTime() - new Date(key + 'T12:00:00+05:30').getTime()) / 86400000)
      ticked = diff >= 0 && diff < streak
    }
    if (key === todayKey && doneToday) ticked = true
    return { key, label: d.toLocaleDateString('en-IN', { weekday: 'narrow', timeZone: 'Asia/Kolkata' }), ticked, today: key === todayKey }
  })
  return (
    <div className="apti-in" style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6,
      background: '#FFFFFF', border: `1px solid ${COLORS.hair}`, borderRadius: 18, padding: '12px 14px', marginBottom: 14,
    }}>
      {days.map((d) => (
        <div key={d.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: d.today ? COLORS.blue : COLORS.muted2 }}>{d.today ? 'Today' : d.label}</span>
          <span style={{
            width: 30, height: 30, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: d.ticked ? 15 : 12, fontWeight: 800,
            background: d.ticked ? '#FFF4E5' : d.today ? '#EEF2FF' : '#F4EFE4',
            border: d.ticked ? '1.5px solid #F59E0B' : d.today ? `1.5px dashed ${COLORS.blue}` : `1px solid ${COLORS.hair}`,
          }}>{d.ticked ? '🔥' : ''}</span>
        </div>
      ))}
    </div>
  )
}
