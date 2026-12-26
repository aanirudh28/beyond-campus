'use client'

import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { COLORS, Card, AccuracyRing, AptiStyles } from '@/app/components/apti/ui'
import AptiNav from '@/app/components/apti/Nav'
import { trackAptiEvent } from '@/app/components/apti/track'
import { startSession, type StartRequest } from '@/app/components/apti/practice'
import { minutesText, type Band, type MockAnalysis, type Status, type Tally } from '@/lib/apti-mock-core'

const MOCK_CTA_DISMISSED = 'apti_mock_cta_dismissed'

interface Report { score: number; maxScore: number; redemptionsQueued: number; overtime: boolean }
interface Try { score: number; maxScore: number; date: string }

const STATUS: Record<Status, { mark: string; word: string; color: string; bg: string }> = {
  right: { mark: '✓', word: 'right', color: COLORS.correct, bg: COLORS.correctBg },
  wrong: { mark: '✕', word: 'wrong', color: COLORS.wrong, bg: COLORS.wrongBg },
  blank: { mark: '–', word: 'blank', color: COLORS.muted, bg: '#F4EFE4' },
}
const BAND_NAME: Record<Band, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
const clock = (s: number) => (s < 60 ? `${Math.round(s)}s` : `${Math.floor(Math.round(s) / 60)}m ${Math.round(s) % 60}s`)

// Right, wrong and blank as one bar, with the counts written next to it.
function SplitRow({ name, t, note }: { name: string; t: Tally; note?: string }) {
  return (
    <div style={{ padding: '10px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14.5, marginBottom: 7 }}>
        <strong>{name}</strong>
        <span style={{ color: COLORS.muted }}>{t.right} of {t.total} right{note ? ` · ${note}` : ''}</span>
      </div>
      <div style={{ display: 'flex', gap: 2, height: 12 }} role="img" aria-label={`${name}: ${t.right} right, ${t.wrong} wrong, ${t.blank} blank`}>
        {(['right', 'wrong', 'blank'] as const).filter((k) => t[k] > 0).map((k) => (
          <span key={k} title={`${t[k]} ${k}`} style={{ flex: t[k], borderRadius: 4, background: k === 'blank' ? '#D6CFBF' : STATUS[k].color }} />
        ))}
      </div>
    </div>
  )
}

const BAND_WORD: Record<Status, string> = { right: 'Right', wrong: 'Wrong', blank: 'Blank' }
const H2: React.CSSProperties = { fontFamily: 'var(--display)', fontWeight: 800, fontSize: 20, letterSpacing: -0.3, marginBottom: 6 }
const SUB: React.CSSProperties = { fontSize: 14.5, color: COLORS.muted, lineHeight: 1.6, marginBottom: 6 }
const PRACTISE: React.CSSProperties = {
  minHeight: 36, padding: '0 14px', borderRadius: 100, border: '1px solid rgba(43,80,232,0.35)', background: 'rgba(43,80,232,0.08)',
  color: COLORS.blue, fontWeight: 600, fontSize: 13.5, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap',
}

// The post-mock report (docs/aptitude/07): never just a score — where the
// minutes went, what to fix, one tap to start fixing it.
export default function MockReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [name, setName] = useState('')
  const [report, setReport] = useState<Report | null>(null)
  const [analysis, setAnalysis] = useState<MockAnalysis | null>(null)
  const [tries, setTries] = useState<Try[]>([])
  const [kind, setKind] = useState('')
  const [ctaDismissed, setCtaDismissed] = useState(true) // resolved from localStorage after mount
  const [error, setError] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    fetch(`/api/apti/mock/${id}`)
      .then((r) => {
        if (r.status === 401) { router.push('/login?next=/practice/mocks'); return null }
        if (!r.ok) throw new Error('load failed')
        return r.json()
      })
      .then((d) => {
        if (!d || cancelled) return
        if (!d.submittedAt) { router.replace(`/practice/mocks/${id}`); return }
        setName(d.name)
        setReport(d.report)
        setAnalysis(d.analysis)
        setTries(d.tries ?? [])
        setKind(d.kind ?? '')
        // doc 10 surface 1: rung-2+ mocks only, dismiss sticks, shown-once tracked
        if (d.kind && d.kind !== 'checkpoint' && !localStorage.getItem(MOCK_CTA_DISMISSED)) {
          setCtaDismissed(false)
          if (!sessionStorage.getItem(`apti_pw_${id}`)) {
            sessionStorage.setItem(`apti_pw_${id}`, '1')
            trackAptiEvent('paywall_viewed', { surface: 'postmock', mockId: id })
          }
        }
      })
      .catch(() => { if (!cancelled) setError('Could not load the report.') })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const start = async (req: StartRequest) => {
    if (busy) return
    setBusy(true)
    setStartError(null)
    const r = await startSession(req)
    if ('setId' in r) router.push(`/practice/set/${r.setId}`)
    else { setStartError(r.error); setBusy(false) }
  }

  if (error) return <main style={{ padding: '64px 20px', textAlign: 'center' }}><p style={{ color: COLORS.muted }}>{error}</p></main>
  if (!report || !analysis) return <main style={{ padding: '64px 20px', textAlign: 'center' }}><p style={{ color: COLORS.muted2 }}>Loading report…</p></main>

  const pct = report.maxScore > 0 ? report.score / report.maxScore : 0

  const count = (k: Status) => analysis.items.filter((i) => i.status === k).length
  const used = analysis.items.reduce((a, i) => a + i.seconds, 0)
  const before = tries.slice(0, -1)
  const weakTopics = analysis.topics.filter((t) => t.right < t.total).slice(0, 5)
  const questionLink = (n: number) => `/practice/review/${id}?type=mock&q=${n}`

  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '36px 20px 120px' }}>
      <AptiStyles />

      <div className="apti-pop" style={{ textAlign: 'center', marginBottom: 26 }}>
        <p className="mono-label" style={{ marginBottom: 16 }}>{name} · Result</p>
        <AccuracyRing correct={report.score} total={report.maxScore} />
        <p style={{ color: COLORS.muted, fontSize: 14.5, marginTop: 16, lineHeight: 1.6 }}>
          {pct >= 0.8 ? 'Strong paper. Below is what is left to win.'
            : pct >= 0.6 ? 'A good base. The next marks are listed below.'
            : 'This shows you where to work next. Start with the first fix below.'}
          {report.overtime && ' This one was submitted after time ran out.'}
        </p>
      </div>

      <div className="apti-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14, textAlign: 'center' }}>
        {[['Right', count('right')], ['Wrong', count('wrong')], ['Blank', count('blank')], ['Time used', used < 60 ? `${Math.round(used)}s` : `${Math.round(used / 60)} min`]].map(([label, value]) => (
          <div key={label} style={{ background: '#fff', border: `1px solid ${COLORS.hair}`, borderRadius: 14, padding: '12px 4px' }}>
            <span style={{ display: 'block', fontSize: 18, fontWeight: 700 }}>{value}</span>
            <span style={{ fontSize: 12.5, color: COLORS.muted }}>{label}</span>
          </div>
        ))}
      </div>
      <p className="apti-in" style={{ fontSize: 14, color: COLORS.muted, lineHeight: 1.6, textAlign: 'center', marginBottom: 22 }}>
        {count('wrong') > 0 && <>If each wrong answer cost a quarter mark, this would be {analysis.withPenalty}. </>}
        {before.length > 0 && <>Your earlier {before.length === 1 ? 'try' : 'tries'}: {before.map((t) => `${t.score}/${t.maxScore}`).join(', ')}.</>}
      </p>

      <Card className="apti-in" style={{ marginBottom: 14, border: '1px solid rgba(43,80,232,0.35)' }}>
        <h2 style={H2}>{analysis.fixes.length > 1 ? 'Fix these first' : 'What to fix'}</h2>
        {analysis.fixes.length === 0 && (
          <p style={{ fontSize: 14.5, color: COLORS.muted, lineHeight: 1.6 }}>Nothing big to fix in this paper. Try a harder one next.</p>
        )}
        {analysis.fixes.map((f, i) => (
          <div key={f.kind} style={{ display: 'flex', gap: 14, padding: '14px 0', borderTop: i ? `1px solid ${COLORS.hair}` : 'none' }}>
            <span aria-hidden style={{ flex: 'none', width: 28, height: 28, borderRadius: 14, background: COLORS.blue, color: '#fff', fontWeight: 700, fontSize: 14, display: 'grid', placeItems: 'center' }}>{i + 1}</span>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.45, marginBottom: 4 }}>{f.title}</p>
              <p style={{ fontSize: 14.5, color: COLORS.muted, lineHeight: 1.6, marginBottom: 8 }}>{f.detail}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {f.questions.slice(0, 8).map((n) => (
                  <Link key={n} href={questionLink(n)} style={{ minWidth: 40, minHeight: 34, padding: '0 9px', display: 'inline-grid', placeItems: 'center', borderRadius: 9, background: '#F4EFE4', border: `1px solid ${COLORS.hair}`, fontSize: 13, fontWeight: 600 }}>Q{n}</Link>
                ))}
                {f.questions.length > 8 && <span style={{ fontSize: 13, color: COLORS.muted }}>and {f.questions.length - 8} more</span>}
                {f.topicId && <button onClick={() => start({ kind: 'level', topicId: f.topicId! })} disabled={busy} style={PRACTISE}>Practise →</button>}
              </div>
            </div>
          </div>
        ))}
        {report.redemptionsQueued > 0 && (
          <p style={{ fontSize: 14, lineHeight: 1.6, padding: '12px 14px', borderRadius: 12, background: COLORS.stretchBg, marginTop: 6 }}>
            {report.redemptionsQueued === 1 ? 'One wrong answer was' : `${report.redemptionsQueued} wrong answers were`} added to your mistakes. They come back from tomorrow.
          </p>
        )}
      </Card>
      {startError && <p role="alert" style={{ color: COLORS.wrong, fontSize: 14, marginBottom: 14 }}>{startError}</p>}

      <Card className="apti-in" style={{ marginBottom: 14 }}>
        <h2 style={H2}>Easy, medium and hard</h2>
        <p style={SUB}>
          {analysis.easyMissed > 0
            ? `You missed ${analysis.easyMissed} easy ${analysis.easyMissed === 1 ? 'question' : 'questions'}. Win those back before you work on hard ones.`
            : 'You got every easy question. The next marks are in the medium and hard ones.'}
        </p>
        {(['easy', 'medium', 'hard'] as const).filter((b) => analysis.bands[b].total > 0).map((b) => (
          <SplitRow key={b} name={BAND_NAME[b]} t={analysis.bands[b]} note={clock(analysis.bands[b].seconds)} />
        ))}
        <p style={{ display: 'flex', gap: 16, fontSize: 13, color: COLORS.muted, marginTop: 8 }}>
          {(['right', 'wrong', 'blank'] as const).map((k) => (
            <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: k === 'blank' ? '#D6CFBF' : STATUS[k].color }} />{BAND_WORD[k]}
            </span>
          ))}
        </p>
      </Card>

      {analysis.sections.length > 1 && (
        <Card className="apti-in" style={{ marginBottom: 14 }}>
          <h2 style={H2}>Sections</h2>
          {analysis.sections.map((s) => <SplitRow key={s.name} name={s.name} t={s} note={clock(s.seconds)} />)}
        </Card>
      )}

      <Card className="apti-in" style={{ marginBottom: 14 }}>
        <h2 style={H2}>Every question</h2>
        <p style={SUB}>
          {analysis.lostSeconds >= 60
            ? `${minutesText(analysis.lostSeconds)} went on slow questions that you did not get. `
            : ''}
          Orange times ran well past the usual time. Tap a question to see its solution.
        </p>
        {analysis.sections.map((s) => (
          <div key={s.name} style={{ marginTop: 14 }}>
            {analysis.sections.length > 1 && <p style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>{s.name}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(58px, 1fr))', gap: 6 }}>
              {analysis.items.filter((i) => i.section === s.name).map((i) => {
                const st = STATUS[i.status], slow = i.seconds > i.target * 1.5
                return (
                  <Link key={i.n} href={questionLink(i.n)}
                    title={`${i.skill}. ${BAND_NAME[i.band]}. Usual time ${clock(i.target)}`}
                    aria-label={`Question ${i.n}, ${st.word}, ${BAND_NAME[i.band]}, ${clock(i.seconds)}${slow ? ', slow' : ''}`}
                    style={{ borderRadius: 10, padding: '8px 4px', textAlign: 'center', background: st.bg, border: `1px solid ${COLORS.hair}` }}>
                    <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: st.color }}>{i.n} {st.mark}</span>
                    <span style={{ fontSize: 12, whiteSpace: 'nowrap', color: slow ? COLORS.stretch : COLORS.muted, fontWeight: slow ? 700 : 400 }}>{clock(i.seconds)}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </Card>

      {weakTopics.length > 0 && (
        <Card className="apti-in" style={{ marginBottom: 14 }}>
          <h2 style={H2}>Topics to practise</h2>
          {weakTopics.map((t) => (
            <div key={t.topicId} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', fontSize: 14.5 }}>
              <span style={{ flex: 1, minWidth: 0 }}>{t.name}</span>
              <span style={{ color: COLORS.muted, whiteSpace: 'nowrap' }}>{t.right} of {t.total}</span>
              <button onClick={() => start({ kind: 'level', topicId: t.topicId })} disabled={busy} aria-label={`Practise ${t.name}`} style={PRACTISE}>Practise</button>
            </div>
          ))}
        </Card>
      )}

      <div className="apti-in" style={{ animationDelay: '0.24s' }}>
        <Link href={`/practice/review/${id}?type=mock`} style={{
          display: 'block', textAlign: 'center', padding: '14px', borderRadius: 100,
          background: 'rgba(43,80,232,0.08)', border: '1px solid rgba(43,80,232,0.35)',
          fontSize: 14.5, fontWeight: 600, marginBottom: 10,
        }}>
          See all solutions →
        </Link>
        <Link href="/practice/mocks" style={{ display: 'block', textAlign: 'center', padding: '10px', fontSize: 13.5, color: COLORS.muted2 }}>
          Back to mocks
        </Link>
        {/* doc 10 surface 1: contextual, dismissible, rung-2+ only — no popups */}
        {kind && kind !== 'checkpoint' && !ctaDismissed ? (
          <div style={{
            position: 'relative', marginTop: 18, padding: '16px 40px 16px 18px', borderRadius: 14,
            background: 'rgba(43,80,232,0.06)', border: '1px solid rgba(43,80,232,0.25)',
          }}>
            <button
              aria-label="Dismiss"
              onClick={() => { localStorage.setItem(MOCK_CTA_DISMISSED, '1'); setCtaDismissed(true) }}
              style={{
                position: 'absolute', top: 10, right: 12, background: 'none', border: 'none',
                color: COLORS.muted2, cursor: 'pointer', fontSize: 15, padding: 2,
              }}
            >✕</button>
            <p style={{ fontSize: 13.5, color: COLORS.muted, lineHeight: 1.6, margin: 0 }}>
              Want a human to walk this report with you? The <strong style={{ color: '#121212' }}>₹549 strategy call</strong> is
              credited toward any cohort within 30 days.{' '}
              <Link
                href="/book?utm_source=apti&utm_content=postmock"
                onClick={() => trackAptiEvent('cohort_cta_clicked', { surface: 'postmock', mockId: id })}
                style={{ color: COLORS.blueSoft, fontWeight: 600 }}
              >
                Book the call →
              </Link>
            </p>
          </div>
        ) : (
          <p style={{ textAlign: 'center', fontSize: 12, color: COLORS.muted2, marginTop: 18, lineHeight: 1.6 }}>
            Apti clears the test. Humans clear the interview.{' '}
            <Link href="/program" style={{ color: COLORS.blueSoft }}>Mentorship</Link>
          </p>
        )}
      </div>

      <AptiNav active="mocks" />
    </main>
  )
}
