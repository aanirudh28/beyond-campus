'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  COLORS, MiniMd, Mono, Chip, Card, PrimaryBtn,
  CountUpNumber, AccuracyRing, AptiStyles, DOMAIN_LABELS,
} from './ui'
import TutorPanel from './TutorPanel'
import QuestionContext from './QuestionContext'
import type { Figure } from '@/lib/apti-figure'
import { shareResultCard, shareChallengeCard } from './share'

export interface ClientQuestion {
  id: string
  type: string
  stem_md: string
  passage?: string
  figure?: Figure
  options: { key: string; text: string }[]
  hints: string[]
  skill_name: string
  domain: string
}

interface Reveal {
  attemptId: number | null
  correct: boolean
  answerKeys: string[] | null
  answerValue: number | null
  trap: string | null
  trapExplanation: string | null
  solutionMd: string
  shortcutMd: string | null
  benchmarkSec: number
  timeMs: number
  skill: { name: string; ratingBefore: number; ratingAfter: number; masteryBefore: string; mastery: string }
  domain: { name: string; before: number | null; after: number | null }
  redemption: { isReview: boolean; redeemed: boolean } | null
  qStats: { attempts: number; correctPct: number } | null
  set: { cursor: number; total: number; done: boolean; summary: SetSummary | null }
}

export interface SetSummary {
  correct: number
  total: number
  totalTimeMs?: number
  ratingDeltas: Record<string, number>
  streak: number
  kind?: string
}

interface NextUp {
  dueReviews: number
  weakestSkill: { id: string; slug: string; name: string; accuracy: number } | null
}

const MILESTONES: Record<number, string> = {
  3: 'Three days in a row. A habit is forming.',
  7: 'A full week. Most people never get here.',
  21: 'Twenty-one days. This is who you are now.',
  50: 'Fifty days. Placement season should be nervous.',
  100: 'One hundred days. Legendary.',
}
const MILESTONE_DAYS = [3, 7, 21, 50, 100]

type Phase = 'answer' | 'reveal' | 'done'
type Mark = 'ok' | 'miss' | 'prior' | null

const CONFIDENCE_OPTIONS = [
  { value: 'sure', label: 'Sure', emoji: '💪' },
  { value: 'thinkso', label: 'Think so', emoji: '🤔' },
  { value: 'guessing', label: 'Guessing', emoji: '🎲' },
]

const ERROR_OPTIONS = [
  { value: 'concept', label: 'Didn’t know the method' },
  { value: 'calc', label: 'Calculation slip' },
  { value: 'misread', label: 'Misread it' },
  { value: 'trap', label: 'Fell for the trap' },
  { value: 'time', label: 'Rushed it' },
]

const PRAISE = ['Nice!', 'Correct!', 'Spot on!', 'Sharp!', 'Nailed it!', 'Clean!']
const COMBO_LINES: Record<number, string> = { 3: '3 in a row!', 5: '5 in a row! On fire', 7: '7 in a row! Unstoppable', 10: 'Perfect run!' }

// ---------- feedback: sound + haptics (tiny, no assets) ----------
function useFeedback() {
  // SetPlayer only mounts after the set loads client-side, so reading storage here is safe
  const [soundOn, setSoundOn] = useState(() => typeof window === 'undefined' || localStorage.getItem('apti_sound') !== 'off')
  const ctx = useRef<AudioContext | null>(null)
  const toggle = () => setSoundOn((v) => { localStorage.setItem('apti_sound', v ? 'off' : 'on'); return !v })
  const play = (notes: number[], step = 0.09, type: OscillatorType = 'sine') => {
    if (!soundOn) return
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx.current = ctx.current ?? new AC()
      const c = ctx.current
      notes.forEach((f, i) => {
        const o = c.createOscillator(); const g = c.createGain()
        o.type = type; o.frequency.value = f
        const t = c.currentTime + i * step
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.015)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.25)
      })
    } catch { /* audio is a bonus, never a blocker */ }
  }
  const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms) } catch { /* unsupported */ } }
  return {
    soundOn, toggle,
    correct: (combo: number) => { play(combo >= 3 ? [660, 880, 1175] : [660, 880]); buzz(18) },
    wrong: () => { play([260, 196], 0.12, 'triangle'); buzz([30, 40, 30]) },
    finish: () => { play([523, 659, 784, 1047], 0.11); buzz([20, 30, 20, 30, 60]) },
  }
}

// ---------- confetti burst (CSS only) ----------
const CONFETTI_COLORS = ['#2B50E8', '#0F7A55', '#F59E0B', '#E8457A', '#6A4BE0', '#BFD0FF']
function Burst({ big = false }: { big?: boolean }) {
  const n = big ? 42 : 16
  return (
    <div aria-hidden style={{ position: 'fixed', left: '50%', top: big ? '28%' : '62%', width: 0, height: 0, zIndex: 80, pointerEvents: 'none' }}>
      {Array.from({ length: n }, (_, i) => {
        const angle = (i / n) * Math.PI * 2 + (i % 3) * 0.3
        const dist = (big ? 160 : 90) + ((i * 37) % (big ? 140 : 60))
        return (
          <span key={i} className="sp-confetti" style={{
            ['--dx' as string]: `${Math.cos(angle) * dist}px`,
            ['--dy' as string]: `${Math.sin(angle) * dist - (big ? 60 : 30)}px`,
            ['--rot' as string]: `${(i * 67) % 360}deg`,
            background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            width: i % 2 ? 8 : 6, height: i % 2 ? 12 : 6, borderRadius: i % 3 === 0 ? '50%' : 2,
            animationDelay: `${(i % 5) * 0.02}s`,
          }} />
        )
      })}
    </div>
  )
}

const PLAYER_CSS = `
  @keyframes sp-burst { 0% { transform:translate(0,0) rotate(0); opacity:1 } 100% { transform:translate(var(--dx), calc(var(--dy) + 120px)) rotate(var(--rot)); opacity:0 } }
  .sp-confetti { position:absolute; left:0; top:0; animation:sp-burst .95s cubic-bezier(.15,.6,.35,1) forwards; }
  @keyframes sp-shake { 0%,100% { transform:translateX(0) } 20% { transform:translateX(-7px) } 40% { transform:translateX(6px) } 60% { transform:translateX(-4px) } 80% { transform:translateX(3px) } }
  .sp-shake { animation:sp-shake .42s ease both; }
  @keyframes sp-pulse { 0% { transform:scale(1) } 40% { transform:scale(1.04) } 100% { transform:scale(1) } }
  .sp-pulse { animation:sp-pulse .35s ease both; }
  @keyframes sp-up { from { transform:translateY(100%); } to { transform:translateY(0); } }
  .sp-sheet { animation:sp-up .28s cubic-bezier(.2,.7,.2,1) both; }
  @keyframes sp-float { 0% { opacity:0; transform:translateY(6px) } 20% { opacity:1; transform:translateY(0) } 80% { opacity:1 } 100% { opacity:0; transform:translateY(-10px) } }
  .sp-toast { animation:sp-float 1.9s ease forwards; }
  @keyframes sp-flame { 0%,100% { transform:scale(1) rotate(-3deg) } 50% { transform:scale(1.18) rotate(3deg) } }
  .sp-flame { display:inline-block; animation:sp-flame 1.1s ease-in-out infinite; }
  .sp-opt { transition:transform .12s, border-color .15s, background .15s, opacity .3s; }
  .sp-opt:active:not(:disabled) { transform:scale(.985); }
  .sp-conf:active:not(:disabled) { transform:scale(.96); }
  .sp-conf { transition:transform .1s, background .15s; }
  .sp-conf:hover:not(:disabled) { background:#1D3AB5 !important; }
  @media (prefers-reduced-motion:reduce) { .sp-confetti, .sp-shake, .sp-pulse, .sp-flame { animation:none !important; } }
`

export default function SetPlayer({ setId, kind = 'daily', questions, startCursor, reviewCount, initialSummary }: {
  setId: string
  kind?: string
  questions: ClientQuestion[]
  startCursor: number
  reviewCount: number
  initialSummary: SetSummary | null
}) {
  const router = useRouter()
  const fb = useFeedback()
  const [cursor, setCursor] = useState(startCursor)
  const [phase, setPhase] = useState<Phase>(initialSummary ? 'done' : 'answer')
  const [selected, setSelected] = useState<string | null>(null)
  const [numericInput, setNumericInput] = useState('')
  const [hintsShown, setHintsShown] = useState(0)
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [summary, setSummary] = useState<SetSummary | null>(initialSummary)
  const [errorTagged, setErrorTagged] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [showSolution, setShowSolution] = useState(false)
  const [marks, setMarks] = useState<Mark[]>(() => questions.map((_, i) => (i < startCursor ? 'prior' : null)))
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [burstKey, setBurstKey] = useState(0)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const [nextUp, setNextUp] = useState<NextUp | null>(null)
  const [moreBusy, setMoreBusy] = useState(false)
  const shownAt = useRef(Date.now())
  const sessionStart = useRef(Date.now())

  const q = questions[cursor]
  const isNumeric = q?.type === 'numeric'
  const isReviewSlot = cursor < reviewCount
  const isStretchSlot = cursor === questions.length - 1 && questions.length >= 6 && !isReviewSlot
  const answeredHere = marks.filter((m) => m === 'ok' || m === 'miss').length
  const hasAnswer = isNumeric ? numericInput.trim() !== '' : !!selected

  const flash = (text: string) => setToast({ id: Date.now(), text })

  const submit = async (confidence: string) => {
    if (submitting || !q || !hasAnswer) return
    const timeMs = Date.now() - shownAt.current
    setSubmitting(true)
    setApiError(null)
    try {
      const res = await fetch('/api/apti/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          setId,
          questionId: q.id,
          chosenKey: isNumeric ? undefined : selected,
          chosenValue: isNumeric ? Number(numericInput) : undefined,
          timeMs,
          confidence,
          assisted: hintsShown > 0,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setApiError(err.error || 'Something went wrong, try again.')
        return
      }
      const data: Reveal = await res.json()
      setReveal(data)
      setMarks((m) => m.map((v, i) => (i === cursor ? (data.correct ? 'ok' : 'miss') : v)))
      if (data.correct) {
        const c = combo + 1
        setCombo(c)
        setBestCombo((b) => Math.max(b, c))
        setBurstKey((k) => k + 1)
        fb.correct(c)
        setShowSolution(false)
      } else {
        setCombo(0)
        fb.wrong()
        setShowSolution(true)
      }
      if (data.set.done) setSummary(data.set.summary)
      setPhase('reveal')
    } catch {
      setApiError('Network hiccup, check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const tagError = (errorType: string) => {
    setErrorTagged(errorType)
    if (reveal?.attemptId) {
      fetch('/api/apti/error-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId: reveal.attemptId, errorType }),
      }).catch(() => {})
    }
  }

  const next = () => {
    if (!reveal) return
    if (reveal.set.done) {
      setPhase('done')
      fb.finish()
      setBurstKey((k) => k + 1)
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    const nextCursor = reveal.set.cursor
    setCursor(nextCursor)
    setSelected(null)
    setNumericInput('')
    setHintsShown(0)
    setReveal(null)
    setErrorTagged(null)
    setShowSolution(false)
    shownAt.current = Date.now()
    setPhase('answer')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    const left = questions.length - nextCursor
    if (left === 1) flash('Last one. Finish strong!')
    else if (nextCursor === Math.floor(questions.length / 2)) flash('Halfway there. Keep going!')
  }

  // after the set: fetch what to do next so the end screen never dead-ends
  useEffect(() => {
    if (phase !== 'done') return
    fetch('/api/apti/daily-set')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.nextUp) setNextUp(d.nextUp) })
      .catch(() => {})
  }, [phase])

  const startMore = async (payload: { kind: string; skillId?: string }) => {
    if (moreBusy) return
    setMoreBusy(true)
    try {
      const res = await fetch('/api/apti/session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      })
      const d = await res.json()
      if (res.ok && d.setId) { window.location.href = `/practice/set/${d.setId}`; return }
    } catch { /* fall through */ }
    setMoreBusy(false)
  }

  // keyboard: A–D select, 1–3 answer with confidence, Enter = "think so" / next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA') return
      if (phase === 'answer') {
        const k = e.key.toUpperCase()
        if (!isNumeric && q?.options.some((o) => o.key === k)) { setSelected(k); return }
        if (['1', '2', '3'].includes(e.key) && hasAnswer) { submit(CONFIDENCE_OPTIONS[Number(e.key) - 1].value); return }
        if (e.key === 'Enter' && hasAnswer) submit('thinkso')
      } else if (phase === 'reveal' && e.key === 'Enter') {
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, selected, numericInput, isNumeric, reveal, q, combo])

  // ================= completion =================
  if (phase === 'done') {
    const s = summary
    const isDaily = kind === 'daily'
    const isChallenge = kind === 'challenge'
    const streak = s?.streak ?? 0
    const milestone = isDaily && s ? MILESTONES[streak] : undefined
    const nextMilestone = MILESTONE_DAYS.find((d) => d > streak)
    const prevMilestone = [...MILESTONE_DAYS].reverse().find((d) => d <= streak) ?? 0
    const pct = s && s.total > 0 ? s.correct / s.total : 0
    const minutes = s?.totalTimeMs ? Math.max(1, Math.round(s.totalTimeMs / 60000))
      : answeredHere > 0 ? Math.max(1, Math.round((Date.now() - sessionStart.current) / 60000)) : null
    const headline = pct >= 0.9 ? 'Outstanding!' : pct >= 0.7 ? 'Great work!' : pct >= 0.5 ? 'Solid effort!' : 'Every miss is a lesson.'
    return (
      <div style={{ maxWidth: 520, margin: '0 auto', padding: '40px 20px 80px' }}>
        <AptiStyles />
        <style>{PLAYER_CSS}</style>
        {answeredHere > 0 && <Burst key={burstKey} big />}

        <div className="apti-pop" style={{ textAlign: 'center' }}>
          <div className="sp-flame" style={{ fontSize: 64, lineHeight: 1 }}>
            {isDaily ? '🔥' : isChallenge ? '⚡' : kind === 'review' ? '↺' : '🎯'}
          </div>
          <p className="mono-label" style={{ marginTop: 14 }}>
            {isDaily ? `Day ${streak || 1} complete` : isChallenge ? 'Challenge complete' : 'Session complete'}
          </p>
          <h1 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 40, lineHeight: 1.02, margin: '6px 0 8px' }}>
            {headline}
          </h1>
          <p style={{ color: milestone ? COLORS.blue : COLORS.muted, fontSize: 16, fontWeight: milestone ? 700 : 400, marginBottom: 26 }}>
            {milestone ?? (isDaily
              ? 'Today’s set is done and your streak is safe.'
              : isChallenge
                ? 'Same 3 questions for every student today. Your rank is on the Today page.'
                : 'Extra practice banked. It all counts toward your level.')}
          </p>
        </div>

        {s && (
          <div className="apti-in" style={{ animationDelay: '0.12s' }}>
            <AccuracyRing correct={s.correct} total={s.total} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 22 }}>
              {[
                { v: `${Math.round(pct * 100)}%`, l: 'accuracy' },
                { v: bestCombo > 0 ? `${bestCombo}🔥` : '–', l: 'best run' },
                { v: minutes ? `${minutes} min` : '–', l: 'time' },
              ].map((x) => (
                <div key={x.l} style={{ background: '#FFFFFF', border: `1px solid ${COLORS.hair}`, borderRadius: 16, padding: '14px 8px', textAlign: 'center' }}>
                  <Mono style={{ display: 'block', fontSize: 20, fontWeight: 700 }}>{x.v}</Mono>
                  <span style={{ fontSize: 12.5, color: COLORS.muted }}>{x.l}</span>
                </div>
              ))}
            </div>

            {Object.keys(s.ratingDeltas ?? {}).length > 0 && (
              <Card style={{ marginTop: 12, padding: 0, overflow: 'hidden' }}>
                {Object.entries(s.ratingDeltas).map(([domain, delta], i) => (
                  <div key={domain} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '14px 20px', borderTop: i > 0 ? `1px solid ${COLORS.hair}` : 'none',
                  }}>
                    <span style={{ color: COLORS.muted, fontSize: 14.5 }}>{DOMAIN_LABELS[domain] ?? domain} level</span>
                    <Mono style={{ fontSize: 16, fontWeight: 700, color: delta > 0 ? COLORS.correct : delta < 0 ? COLORS.wrong : COLORS.muted2 }}>
                      {delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '· '}{Math.abs(delta)}
                    </Mono>
                  </div>
                ))}
              </Card>
            )}
          </div>
        )}

        {/* streak ladder: the reason to come back tomorrow */}
        {isDaily && streak > 0 && nextMilestone && (
          <div className="apti-in" style={{
            animationDelay: '0.22s', marginTop: 12, padding: '18px 20px', borderRadius: 20,
            background: '#FFF4E5', border: '1px solid #F7D9A8',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
              <strong style={{ fontSize: 16 }}>🔥 {streak}-day streak</strong>
              <span style={{ fontSize: 13, color: '#8A4B0A' }}>Next: {nextMilestone} days</span>
            </div>
            <div style={{ height: 10, background: '#F7E2BF', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 100, background: '#F59E0B',
                width: `${((streak - prevMilestone) / (nextMilestone - prevMilestone)) * 100}%`,
              }} />
            </div>
            <p style={{ fontSize: 13.5, color: '#6B3A06', marginTop: 10, lineHeight: 1.5 }}>
              {nextMilestone - streak === 1
                ? 'Come back tomorrow to hit your next milestone.'
                : `${nextMilestone - streak} more days to your next milestone. Don’t break the chain tomorrow.`}
            </p>
          </div>
        )}

        {/* keep going: never a dead end */}
        {nextUp && (nextUp.dueReviews > 0 || nextUp.weakestSkill) && (
          <div className="apti-in" style={{ animationDelay: '0.3s', marginTop: 18 }}>
            <p className="mono-label" style={{ marginBottom: 10 }}>On a roll? Keep going</p>
            <div style={{ display: 'grid', gap: 10 }}>
              {nextUp.dueReviews > 0 && (
                <button onClick={() => startMore({ kind: 'review' })} disabled={moreBusy} className="apti-option" style={moreBtn('#FFE2D1')}>
                  <span style={{ fontSize: 22 }}>↺</span>
                  <span style={{ flex: 1 }}>
                    <strong style={{ display: 'block' }}>Fix {nextUp.dueReviews} past mistake{nextUp.dueReviews === 1 ? '' : 's'}</strong>
                    <span style={{ fontSize: 13, color: COLORS.muted }}>Questions you missed before, ready for another try</span>
                  </span>
                  <span style={{ color: COLORS.blue, fontWeight: 700 }}>→</span>
                </button>
              )}
              {nextUp.weakestSkill && (
                <button onClick={() => startMore({ kind: 'topic', skillId: nextUp.weakestSkill!.id })} disabled={moreBusy} className="apti-option" style={moreBtn('#DCE4FF')}>
                  <span style={{ fontSize: 22 }}>🎯</span>
                  <span style={{ flex: 1 }}>
                    <strong style={{ display: 'block' }}>8 quick ones on {nextUp.weakestSkill.name}</strong>
                    <span style={{ fontSize: 13, color: COLORS.muted }}>Your weakest topic right now, at {nextUp.weakestSkill.accuracy}%</span>
                  </span>
                  <span style={{ color: COLORS.blue, fontWeight: 700 }}>→</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="apti-in" style={{ animationDelay: '0.38s', marginTop: 22 }}>
          <button
            onClick={() => router.push(`/practice/review/${setId}`)}
            className="apti-option"
            style={{
              width: '100%', padding: '14px 22px', marginBottom: 10,
              background: '#FFFFFF', color: '#121212', border: `1.5px solid ${COLORS.hair}`, borderRadius: 100,
              fontWeight: 700, fontSize: 15, fontFamily: 'inherit', cursor: 'pointer',
            }}
          >
            See all answers and solutions
          </button>
          {(isDaily || isChallenge) && s && (
            <button
              onClick={() => (isChallenge
                ? shareChallengeCard({ correct: s.correct, total: s.total, totalTimeMs: s.totalTimeMs })
                : shareResultCard(s))}
              className="apti-option"
              style={{
                width: '100%', padding: '14px 22px', marginBottom: 10,
                background: '#FFFFFF', color: '#121212', border: `1.5px solid ${COLORS.hair}`, borderRadius: 100,
                fontWeight: 700, fontSize: 15, fontFamily: 'inherit', cursor: 'pointer',
              }}
            >
              {isChallenge ? 'Challenge a friend ↗' : 'Share my streak ↗'}
            </button>
          )}
          <PrimaryBtn onClick={() => router.push('/practice')}>Back to Today</PrimaryBtn>
          {isDaily && (
            <p style={{ color: COLORS.muted, fontSize: 13.5, marginTop: 16, textAlign: 'center', lineHeight: 1.6 }}>
              Tomorrow: a fresh set of 10, plus today&rsquo;s misses for another try.
            </p>
          )}
        </div>
      </div>
    )
  }

  if (!q) return null

  const overBenchmark = reveal ? Math.round(reveal.timeMs / 1000) - reveal.benchmarkSec : 0
  const praise = PRAISE[(cursor + combo) % PRAISE.length]
  const comboLine = COMBO_LINES[combo]

  const optionState = (key: string): 'idle' | 'selected' | 'correct' | 'wrong' | 'dim' => {
    if (phase !== 'reveal' || !reveal) return selected === key ? 'selected' : 'idle'
    if (reveal.answerKeys?.includes(key)) return 'correct'
    if (selected === key) return 'wrong'
    return 'dim'
  }

  const optionStyles: Record<string, React.CSSProperties> = {
    idle: { background: '#FFFFFF', border: `2px solid ${COLORS.hair}`, boxShadow: '0 2px 0 #E6E0D3' },
    selected: { background: '#EEF2FF', border: `2px solid ${COLORS.blue}`, boxShadow: '0 2px 0 #1D3AB5' },
    correct: { background: '#DDF3E6', border: `2px solid ${COLORS.correct}` },
    wrong: { background: '#FDE8E8', border: `2px solid ${COLORS.wrong}` },
    dim: { background: '#FFFFFF', border: `2px solid ${COLORS.hair}`, opacity: 0.45 },
  }

  return (
    <div style={{ maxWidth: 620, margin: '0 auto', padding: '16px 20px 240px' }}>
      <AptiStyles />
      <style>{PLAYER_CSS}</style>
      {phase === 'reveal' && reveal?.correct && <Burst key={burstKey} />}

      {/* ---- top bar: exit · per-question dots · combo · sound ---- */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
        <Link href="/practice" aria-label="Save and exit" style={{ color: COLORS.muted2, fontSize: 20, lineHeight: 1, padding: 4 }}>✕</Link>
        <div style={{ flex: 1, display: 'flex', gap: 4 }} aria-label={`Question ${cursor + 1} of ${questions.length}`}>
          {marks.map((m, i) => (
            <span key={i} style={{
              flex: 1, height: 10, borderRadius: 100, transition: 'background .3s',
              background: m === 'ok' ? COLORS.correct : m === 'miss' ? COLORS.wrong : m === 'prior' ? '#B9C4E8'
                : i === cursor ? COLORS.blue : '#E6E0D3',
              opacity: i === cursor && !m ? 0.55 : 1,
            }} />
          ))}
        </div>
        <span key={combo} className={combo > 0 ? 'sp-pulse' : ''} style={{
          display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 100,
          background: combo >= 3 ? '#FFF4E5' : '#F4EFE4', border: `1px solid ${combo >= 3 ? '#F7D9A8' : COLORS.hair}`,
          fontSize: 14, fontWeight: 700, minWidth: 52, justifyContent: 'center',
        }} title="Correct answers in a row">
          <span className={combo >= 3 ? 'sp-flame' : ''} style={{ filter: combo > 0 ? 'none' : 'grayscale(1) opacity(.5)' }}>🔥</span>
          <Mono>{combo}</Mono>
        </span>
        <button onClick={fb.toggle} aria-label={fb.soundOn ? 'Mute sounds' : 'Turn sounds on'} style={{
          background: 'none', border: 'none', cursor: 'pointer', fontSize: 17, padding: 4, opacity: 0.7,
        }}>{fb.soundOn ? '🔊' : '🔇'}</button>
      </div>

      {toast && (
        <div style={{ position: 'fixed', top: 70, left: 0, right: 0, zIndex: 70, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div key={toast.id} className="sp-toast" style={{
            background: '#121212', color: '#fff', padding: '10px 18px', borderRadius: 100, fontSize: 14.5, fontWeight: 700,
            whiteSpace: 'nowrap', boxShadow: '0 10px 30px rgba(0,0,0,.18)',
          }}>{toast.text}</div>
        </div>
      )}

      {/* ---- question ---- */}
      <div key={q.id} className="apti-in">
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <Mono style={{ fontSize: 13, color: COLORS.muted }}>Q{cursor + 1} of {questions.length}</Mono>
          <Chip>{q.skill_name || DOMAIN_LABELS[q.domain] || 'Practice'}</Chip>
          {isReviewSlot && <Chip color={COLORS.stretch} bg={COLORS.stretchBg}>↺ Second try</Chip>}
          {isStretchSlot && <Chip color={COLORS.purple} bg="rgba(106,75,224,0.12)">◆ Bonus challenge</Chip>}
        </div>

        <QuestionContext passage={q.passage} figure={q.figure} />
        <div style={{ fontSize: 19.5, lineHeight: 1.55, marginBottom: 22, whiteSpace: 'pre-wrap', fontWeight: 500 }}>
          <MiniMd text={q.stem_md} />
        </div>

        {apiError && <div style={{ color: COLORS.wrong, fontSize: 14, marginBottom: 14 }}>{apiError}</div>}

        {isNumeric ? (
          <input
            value={numericInput}
            onChange={(e) => setNumericInput(e.target.value)}
            inputMode="decimal"
            placeholder="Type your answer"
            disabled={phase !== 'answer'}
            style={{
              width: '100%', padding: '16px 18px', fontSize: 18, fontFamily: 'var(--mono)',
              background: '#FFFFFF', color: '#121212', border: `2px solid ${COLORS.hair}`, borderRadius: 14, marginBottom: 18,
            }}
          />
        ) : (
          <div className={phase === 'reveal' && reveal && !reveal.correct ? 'sp-shake' : ''} style={{ display: 'grid', gap: 10, marginBottom: 18 }}>
            {q.options.map((o) => {
              const st = optionState(o.key)
              return (
                <button
                  key={o.key}
                  className="sp-opt"
                  disabled={phase !== 'answer' || submitting}
                  onClick={() => setSelected(o.key)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', padding: '14px 16px',
                    fontSize: 16.5, fontFamily: 'inherit', color: '#121212', borderRadius: 16,
                    cursor: phase === 'answer' ? 'pointer' : 'default', ...optionStyles[st],
                  }}
                >
                  <span style={{
                    width: 32, height: 32, minWidth: 32, borderRadius: 10,
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'var(--mono)', fontSize: 13.5, fontWeight: 700,
                    background: st === 'correct' ? COLORS.correct : st === 'wrong' ? COLORS.wrong : st === 'selected' ? COLORS.blue : '#F1ECE1',
                    color: st === 'idle' || st === 'dim' ? COLORS.muted : '#fff',
                  }}>
                    {st === 'correct' ? '✓' : st === 'wrong' ? '✕' : o.key}
                  </span>
                  <span style={{ flex: 1 }}>{o.text}</span>
                  {st === 'wrong' && <span style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.wrong }}>Your answer</span>}
                </button>
              )
            })}
          </div>
        )}

        {/* hints */}
        {phase === 'answer' && q.hints.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            {q.hints.slice(0, hintsShown).map((h, i) => (
              <div key={i} className="apti-in" style={{
                padding: '12px 16px', marginBottom: 8, borderRadius: 12,
                background: '#FFF4E5', border: '1px solid #F7D9A8', fontSize: 15, lineHeight: 1.55,
              }}>
                <span style={{ marginRight: 8 }}>💡</span>{h}
              </div>
            ))}
            {hintsShown < q.hints.length && (
              <button onClick={() => setHintsShown((n) => n + 1)} style={{
                background: 'none', border: 'none', color: COLORS.blue, fontSize: 14, fontWeight: 600,
                fontFamily: 'inherit', cursor: 'pointer', padding: '6px 2px',
              }}>
                💡 {hintsShown === 0 ? 'Show a hint' : 'One more hint'}
                {hintsShown === 0 && <span style={{ color: COLORS.muted2, fontWeight: 400 }}> · won&rsquo;t change your level</span>}
              </button>
            )}
          </div>
        )}
      </div>

      {/* ---- explanation (above the sheet, scrollable) ---- */}
      {phase === 'reveal' && reveal && (
        <div className="apti-in" style={{ animationDelay: '0.1s' }}>
          {reveal.redemption?.redeemed && (
            <div className="apti-pop" style={{
              padding: '14px 18px', borderRadius: 14, marginBottom: 12, textAlign: 'center',
              background: '#E8E2FF', border: '1px solid #C9BDF5', fontSize: 15, fontWeight: 600, color: '#2E1F6B',
            }}>
              ★ Fixed! You beat a question that beat you before.
            </div>
          )}
          {reveal.skill.mastery !== reveal.skill.masteryBefore && (
            <div className="apti-pop" style={{
              padding: '14px 18px', borderRadius: 14, marginBottom: 12, textAlign: 'center',
              background: '#DCE4FF', border: '1px solid #B9C8FF', fontSize: 15,
            }}>
              {reveal.skill.name}: <span style={{ textTransform: 'capitalize' }}>{reveal.skill.masteryBefore}</span>
              {' '}→ <strong style={{ color: COLORS.blue, textTransform: 'capitalize' }}>{reveal.skill.mastery}</strong>
            </div>
          )}

          {reveal.qStats && (reveal.correct ? reveal.qStats.correctPct < 50 : reveal.qStats.correctPct < 80) && (
            <p style={{ fontSize: 13.5, color: COLORS.muted, textAlign: 'center', margin: '0 0 12px' }}>
              {reveal.correct
                ? <>Only <Mono style={{ color: COLORS.correct }}>{reveal.qStats.correctPct}%</Mono> of students get this right. You&rsquo;re one of them.</>
                : <><Mono style={{ color: COLORS.stretch }}>{100 - reveal.qStats.correctPct}%</Mono> of students miss this one too.</>}
            </p>
          )}

          {reveal.trapExplanation && (
            <Card style={{ marginBottom: 12, borderLeft: `4px solid ${COLORS.stretch}` }}>
              <p className="mono-label" style={{ color: COLORS.stretch, marginBottom: 8 }}>Why that answer is tempting</p>
              <p style={{ fontSize: 15.5, lineHeight: 1.6 }}><MiniMd text={reveal.trapExplanation} /></p>
            </Card>
          )}

          {showSolution ? (
            <Card style={{ marginBottom: 12 }}>
              <p className="mono-label" style={{ marginBottom: 8 }}>How to solve it</p>
              <p style={{ fontSize: 15.5, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}><MiniMd text={reveal.solutionMd} /></p>
              {reveal.shortcutMd && (
                <div style={{ marginTop: 14, padding: '13px 16px', borderRadius: 12, background: '#EFEBFF', border: '1px solid #D8CFFB' }}>
                  <p className="mono-label" style={{ color: COLORS.purple, marginBottom: 6 }}>⚡ Faster way</p>
                  <p style={{ fontSize: 15, lineHeight: 1.6 }}><MiniMd text={reveal.shortcutMd} /></p>
                </div>
              )}
            </Card>
          ) : (
            <button onClick={() => setShowSolution(true)} className="apti-option" style={{
              width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 18px', marginBottom: 12, borderRadius: 14, background: '#FFFFFF',
              border: `1px solid ${COLORS.hair}`, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer',
            }}>
              <span>{reveal.shortcutMd ? '⚡ See the faster way to solve it' : 'See the full solution'}</span>
              <span style={{ color: COLORS.blue }}>↓</span>
            </button>
          )}

          {!reveal.correct && (
            <Card style={{ marginBottom: 12 }}>
              <p style={{ fontSize: 14.5, marginBottom: 10, fontWeight: 600 }}>
                What went wrong? <span style={{ color: COLORS.muted2, fontWeight: 400 }}>(optional, helps plan your retry)</span>
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {ERROR_OPTIONS.map((e) => (
                  <button key={e.value} onClick={() => tagError(e.value)} className="apti-option" style={{
                    padding: '9px 14px', fontSize: 14, fontFamily: 'inherit', borderRadius: 100, cursor: 'pointer',
                    background: errorTagged === e.value ? '#DCE4FF' : '#F4EFE4',
                    border: errorTagged === e.value ? `1.5px solid ${COLORS.blue}` : `1px solid ${COLORS.hair}`,
                    fontWeight: errorTagged === e.value ? 700 : 500,
                  }}>
                    {errorTagged === e.value ? '✓ ' : ''}{e.label}
                  </button>
                ))}
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 13, color: COLORS.muted }}>
                ↺ This question comes back {errorTagged === 'concept' ? 'tomorrow' : 'in a few days'} so you can get it right.
              </p>
            </Card>
          )}

          <TutorPanel key={reveal.attemptId ?? 'tutor'} scope="set" attemptId={reveal.attemptId} correct={reveal.correct} />
        </div>
      )}

      {/* ---- bottom action sheet ---- */}
      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {phase === 'answer' && (
          <div style={{ background: 'rgba(251,248,241,0.96)', backdropFilter: 'blur(10px)', borderTop: `1px solid ${COLORS.hair}` }}>
            <div style={{ maxWidth: 620, margin: '0 auto', padding: '14px 20px 16px' }}>
              {hasAnswer ? (
                <>
                  <p style={{ textAlign: 'center', fontSize: 13.5, color: COLORS.muted, marginBottom: 10, fontWeight: 600 }}>
                    {submitting ? 'Checking…' : 'How sure are you? Tap to check'}
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                    {CONFIDENCE_OPTIONS.map((c) => (
                      <button key={c.value} onClick={() => submit(c.value)} disabled={submitting} className="sp-conf" style={{
                        padding: '14px 6px', borderRadius: 16, border: 'none', cursor: submitting ? 'default' : 'pointer',
                        background: COLORS.blue, color: '#fff', fontFamily: 'inherit', fontWeight: 700, fontSize: 15.5,
                        boxShadow: '0 3px 0 #1D3AB5', opacity: submitting ? 0.6 : 1,
                      }}>
                        <span style={{ display: 'block', fontSize: 19, marginBottom: 2 }}>{c.emoji}</span>{c.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <PrimaryBtn disabled>{isNumeric ? 'Type an answer' : 'Pick an answer'}</PrimaryBtn>
              )}
            </div>
          </div>
        )}

        {phase === 'reveal' && reveal && (
          <div className="sp-sheet" style={{
            background: reveal.correct ? '#DDF3E6' : '#FDE8E8',
            borderTop: `2px solid ${reveal.correct ? '#9FD8BE' : '#F3B9B9'}`,
          }}>
            <div style={{ maxWidth: 620, margin: '0 auto', padding: '16px 20px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <span className="apti-pop" style={{
                  width: 44, height: 44, minWidth: 44, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  background: reveal.correct ? COLORS.correct : COLORS.wrong, color: '#fff', fontSize: 22, fontWeight: 800,
                }}>{reveal.correct ? '✓' : '✕'}</span>
                <div style={{ flex: 1 }}>
                  <strong style={{ display: 'block', fontSize: 20, fontFamily: 'var(--display)', color: reveal.correct ? '#0B4A35' : '#8E1F1F' }}>
                    {reveal.correct ? (comboLine ?? praise) : 'Not quite'}
                  </strong>
                  <span style={{ fontSize: 13.5, color: reveal.correct ? '#0B4A35' : '#8E1F1F', opacity: 0.85 }}>
                    {reveal.correct
                      ? overBenchmark <= 0 ? `⚡ ${Math.round(reveal.timeMs / 1000)}s, faster than target` : `${Math.round(reveal.timeMs / 1000)}s · aim for ${reveal.benchmarkSec}s`
                      : 'Read why below. It comes back later for another try.'}
                  </span>
                </div>
                {reveal.skill.ratingAfter !== reveal.skill.ratingBefore && (
                  <span style={{
                    padding: '6px 10px', borderRadius: 100, fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 14,
                    background: '#FFFFFF', color: reveal.skill.ratingAfter > reveal.skill.ratingBefore ? COLORS.correct : COLORS.wrong,
                  }} title={`${reveal.skill.name} level`}>
                    {reveal.skill.ratingAfter > reveal.skill.ratingBefore ? '+' : ''}
                    <CountUpNumber to={reveal.skill.ratingAfter - reveal.skill.ratingBefore} from={0} />
                  </span>
                )}
              </div>
              <PrimaryBtn onClick={next} style={{
                background: reveal.correct ? COLORS.correct : COLORS.wrong,
                boxShadow: `0 3px 0 ${reveal.correct ? '#0B4A35' : '#8E1F1F'}`,
              }}>
                {reveal.set.done ? 'See my results →' : 'Continue →'}
              </PrimaryBtn>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function moreBtn(bg: string): React.CSSProperties {
  return {
    display: 'flex', alignItems: 'center', gap: 14, width: '100%', textAlign: 'left',
    padding: '16px 18px', borderRadius: 18, background: bg, border: '1px solid transparent',
    fontFamily: 'inherit', fontSize: 15, cursor: 'pointer', color: '#121212',
  }
}
