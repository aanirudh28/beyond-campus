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
import RoughPad from './RoughPad'
import { startSession, type StartRequest } from './practice'
import { shareResultCard, shareChallengeCard } from './share'
import { passed, PASS_MARK, TEST_SIZE } from '@/lib/apti-levels'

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
  benchmarkSec: number
}

export interface TestInfo {
  mode: 'level' | 'revision' | 'set' | 'saved'
  title: string
  topicId?: string
  level?: number
  levels?: number
  group?: string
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

const REPORT_REASONS = [
  ['wrong-answer', 'The answer looks wrong'], ['confusing', 'It is confusing'], ['typo', 'There is a typo'], ['other', 'Something else'],
] as const

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// Counts up on each question. Turns amber once the target time has passed.
function Timer({ since, target, stoppedAt }: { since: number; target: number; stoppedAt: number | null }) {
  const [now, setNow] = useState(since)
  useEffect(() => {
    if (stoppedAt !== null) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [since, stoppedAt])
  const secs = stoppedAt !== null ? Math.round(stoppedAt / 1000) : Math.max(0, Math.floor((now - since) / 1000))
  const over = secs > target
  return (
    <span role="timer" title={`Target: ${clock(target)}`} style={{
      display: 'inline-flex', alignItems: 'baseline', gap: 5, padding: '6px 12px', borderRadius: 100, whiteSpace: 'nowrap',
      background: over ? '#FFF4E5' : '#F4EFE4', color: over ? '#8A4B0A' : '#121212', fontVariantNumeric: 'tabular-nums',
    }}>
      <strong style={{ fontSize: 16 }}>{clock(secs)}</strong>
      <span style={{ fontSize: 13 }}>/ {clock(target)}</span>
    </span>
  )
}

const PLAYER_CSS = `
  .sp-top { position:sticky; top:0; z-index:40; background:rgba(251,248,241,.96); backdrop-filter:blur(10px); border-bottom:1px solid #E6E0D3; }
  .sp-top-in { max-width:1320px; margin:0 auto; padding:10px 20px; display:flex; align-items:center; gap:12px; }
  .sp-title { font-weight:700; font-size:15.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
  .sp-body { max-width:660px; margin:0 auto; padding:16px 20px 260px; }
  .sp-rail { display:none; }
  .sp-tools { display:flex; gap:4px; margin-bottom:14px; }
  .sp-tool { background:none; border:none; font:inherit; font-size:14.5px; font-weight:600; color:#57534B !important; cursor:pointer; padding:9px 10px; border-radius:10px; min-height:42px; }
  .sp-tool:hover { background:#F1ECE1; }
  .sp-tool[aria-pressed=true] { background:#DCE4FF; color:#1D3AB5 !important; }
  .sp-cell { aspect-ratio:1; border-radius:10px; border:1.5px solid #E6E0D3; background:#FFFFFF; font:inherit; font-weight:700; font-size:15px; }
  .sp-pad { flex-direction:column; position:fixed; z-index:75; bottom:calc(10px + env(safe-area-inset-bottom)); left:10px; right:10px; height:min(48vh, 420px); background:#FFFFFF; border:1px solid #D6CFBF; border-radius:16px; overflow:hidden; box-shadow:0 18px 50px rgba(18,18,18,.18); }
  .sp-modal { position:fixed; inset:0; z-index:90; background:rgba(18,18,18,.45); display:flex; align-items:center; justify-content:center; padding:20px; }
  .sp-modal > div { background:#FBF8F1; border-radius:20px; padding:24px; width:100%; max-width:620px; max-height:86vh; overflow-y:auto; }
  @media (min-width:1024px) {
    .sp-body { max-width:1320px; display:grid; grid-template-columns:minmax(0,1fr) 264px; gap:40px; padding:32px 24px 220px; align-items:start; }
    .sp-main { max-width:720px; width:100%; margin:0 auto; }
    .sp-split .sp-main { max-width:none; display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,1fr); gap:32px; align-items:start; }
    .sp-split .sp-context { position:sticky; top:90px; max-height:calc(100vh - 270px); overflow-y:auto; }
    .sp-rail { display:block; position:sticky; top:90px; }
    .sp-tools, .sp-dots { display:none !important; }
    .sp-pad { left:auto; right:24px; bottom:24px; width:360px; height:430px; }
  }
  @media (max-width:480px) { .sp-combo { display:none !important; } }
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

export default function SetPlayer({
  setId, kind = 'daily', questions, startCursor, reviewCount, initialSummary, test = null, initialSaved = [], answered = {},
}: {
  setId: string
  kind?: string
  questions: ClientQuestion[]
  startCursor: number
  reviewCount: number
  initialSummary: SetSummary | null
  test?: TestInfo | null
  initialSaved?: string[]
  answered?: Record<string, boolean>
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
  const [marks, setMarks] = useState<Mark[]>(() => questions.map((x, i) => (
    i >= startCursor ? null : answered[x.id] === undefined ? 'prior' : answered[x.id] ? 'ok' : 'miss')))
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [burstKey, setBurstKey] = useState(0)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const [nextUp, setNextUp] = useState<NextUp | null>(null)
  const [moreBusy, setMoreBusy] = useState(false)
  const [shownAt, setShownAt] = useState(() => Date.now())
  const [saved, setSaved] = useState(() => new Set(initialSaved))
  const [padOpen, setPadOpen] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [peek, setPeek] = useState<number | null>(null)
  const [history, setHistory] = useState<Record<number, { chosen: string | null; reveal: Reveal }>>({})
  const [moreError, setMoreError] = useState<string | null>(null)
  const sessionStart = useRef(Date.now())

  const q = questions[cursor]
  const isNumeric = q?.type === 'numeric'
  const isReviewSlot = cursor < reviewCount
  const isStretchSlot = !test && cursor === questions.length - 1 && questions.length >= 6 && !isReviewSlot
  const answeredHere = marks.filter((m) => m === 'ok' || m === 'miss').length
  const hasAnswer = isNumeric ? numericInput.trim() !== '' : !!selected

  const flash = (text: string) => setToast({ id: Date.now(), text })

  const submit = async (confidence: string) => {
    if (submitting || !q || !hasAnswer) return
    const timeMs = Date.now() - shownAt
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
      setHistory((h) => ({ ...h, [cursor]: { chosen: isNumeric ? numericInput : selected, reveal: data } }))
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

  const flag = async (action: 'save' | 'unsave' | 'report', reason?: string) => {
    const id = q.id
    const res = await fetch('/api/apti/flag', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: id, action, reason }),
    }).catch(() => null)
    return !!res?.ok
  }
  const toggleSave = async () => {
    const id = q.id, was = saved.has(id)
    const set = (on: boolean) => setSaved((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n })
    set(!was)
    if (!(await flag(was ? 'unsave' : 'save'))) { set(was); flash('Could not save. Try again.') }
  }
  const report = async (reason: string) => {
    setReporting(false)
    flash((await flag('report', reason)) ? 'Thank you. We will check this question.' : 'Could not send that. Try again.')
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
    setShownAt(Date.now())
    setReporting(false)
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

  const startMore = async (payload: StartRequest) => {
    if (moreBusy) return
    setMoreBusy(true)
    setMoreError(null)
    const r = await startSession(payload)
    if ('setId' in r) { window.location.href = `/practice/set/${r.setId}`; return }
    setMoreError(r.error)
    setMoreBusy(false)
  }

  // keyboard: A–D select, 1–3 answer with confidence, Enter = "think so" / next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el?.tagName === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') { setPeek(null); setReporting(false); setPadOpen(false); return }
      if (peek !== null || phase === 'done') return
      // Enter on a focused control should press that control, not move on
      if (e.key === 'Enter' && el?.closest('button, a') && !el.closest('.sp-opt')) return
      if (el?.tagName !== 'INPUT' && (e.key === 's' || e.key === 'S')) { toggleSave(); return }
      if (el?.tagName !== 'INPUT' && (e.key === 'r' || e.key === 'R')) { setPadOpen((v) => !v); return }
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
  }, [phase, selected, numericInput, isNumeric, reveal, q, combo, peek, saved])

  // look back at a question already answered in this session
  const back = peek !== null ? history[peek] : undefined
  const peekPanel = back && peek !== null && (
    <div className="sp-modal" role="dialog" aria-modal="true" aria-label={`Question ${peek + 1}`} onClick={(e) => { if (e.target === e.currentTarget) setPeek(null) }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
          <strong style={{ flex: 1, fontSize: 17 }}>Question {peek + 1}</strong>
          <button autoFocus onClick={() => setPeek(null)} className="sp-tool" style={{ color: COLORS.blue }}>Close</button>
        </div>
        <QuestionContext passage={questions[peek].passage} figure={questions[peek].figure} />
        <p style={{ fontSize: 17, lineHeight: 1.55, whiteSpace: 'pre-wrap', marginBottom: 14 }}><MiniMd text={questions[peek].stem_md} /></p>
        {questions[peek].options.map((o) => {
          const right = back.reveal.answerKeys?.includes(o.key), mine = back.chosen === o.key
          return (
            <p key={o.key} style={{
              padding: '11px 14px', borderRadius: 12, marginBottom: 8, fontSize: 15.5,
              background: right ? '#DDF3E6' : mine ? '#FDE8E8' : '#FFFFFF', border: `1.5px solid ${right ? COLORS.correct : mine ? COLORS.wrong : COLORS.hair}`,
            }}>
              <strong>{o.key}.</strong> {o.text}{right ? ' ✓' : mine ? ' (your answer)' : ''}
            </p>
          )
        })}
        {back.reveal.trapExplanation && <p style={{ fontSize: 15.5, lineHeight: 1.6, margin: '14px 0' }}><MiniMd text={back.reveal.trapExplanation} /></p>}
        <p style={{ fontSize: 15.5, lineHeight: 1.65, whiteSpace: 'pre-wrap', marginTop: 14 }}><MiniMd text={back.reveal.solutionMd} /></p>
        {back.reveal.shortcutMd && <p style={{ fontSize: 15.5, lineHeight: 1.6, marginTop: 12 }}><strong>Faster way: </strong><MiniMd text={back.reveal.shortcutMd} /></p>}
      </div>
    </div>
  )

  // ================= completion =================
  if (phase === 'done') {
    const s = summary
    const isDaily = kind === 'daily'
    const isChallenge = kind === 'challenge'
    // a single-topic session only lists the subject it moved
    const ratingRows = Object.entries(s?.ratingDeltas ?? {}).filter(([, d]) => !test || d !== 0)
    const streak = s?.streak ?? 0
    const milestone = isDaily && s ? MILESTONES[streak] : undefined
    const nextMilestone = MILESTONE_DAYS.find((d) => d > streak)
    const prevMilestone = [...MILESTONE_DAYS].reverse().find((d) => d <= streak) ?? 0
    const pct = s && s.total > 0 ? s.correct / s.total : 0
    const minutes = s?.totalTimeMs ? Math.max(1, Math.round(s.totalTimeMs / 60000))
      : answeredHere > 0 ? Math.max(1, Math.round((Date.now() - sessionStart.current) / 60000)) : null
    const isLevel = test?.mode === 'level' && !!s
    const clearedLevel = isLevel && passed(s)
    const lastLevel = isLevel && test.level === test.levels
    const headline = isLevel
      ? clearedLevel ? (lastLevel ? `Level ${test.level} cleared!` : `Level ${test.level} cleared!`) : `${s.correct} of ${s.total} right`
      : pct >= 0.9 ? 'Outstanding!' : pct >= 0.7 ? 'Great work!' : pct >= 0.5 ? 'Solid effort!' : 'Every miss is a lesson.'
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px 80px' }}>
        <AptiStyles />
        <style>{PLAYER_CSS}</style>
        {answeredHere > 0 && <Burst key={burstKey} big />}

        <div className="apti-pop" style={{ textAlign: 'center' }}>
          <div className="sp-flame" style={{ fontSize: 64, lineHeight: 1 }}>
            {isDaily ? '🔥' : isChallenge ? '⚡' : kind === 'review' ? '↺' : '🎯'}
          </div>
          <p className="mono-label" style={{ marginTop: 14 }}>
            {isDaily ? `Day ${streak || 1} complete` : isChallenge ? 'Challenge complete' : test ? (test.level ? `${test.title}, level ${test.level}` : test.title) : 'Session complete'}
          </p>
          <h1 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 40, lineHeight: 1.02, margin: '6px 0 8px' }}>
            {headline}
          </h1>
          <p style={{ color: milestone ? COLORS.blue : COLORS.muted, fontSize: 16, fontWeight: milestone ? 700 : 400, marginBottom: 26 }}>
            {milestone ?? (isDaily
              ? 'Today’s set is done and your streak is safe.'
              : isChallenge
                ? 'Same 3 questions for every student today. Your rank is on the Today page.'
                : isLevel
                  ? clearedLevel
                    ? lastLevel ? 'That was the hardest level. Revision brings back the questions you missed.' : 'The next one is a little harder. You are ready for it.'
                    : `You need ${PASS_MARK} of ${TEST_SIZE} to clear this level. Read what went wrong, then try fresh questions.`
                  : 'Extra practice done. It all counts toward your level.')}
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

            {ratingRows.length > 0 && (
              <Card style={{ marginTop: 12, padding: 0, overflow: 'hidden' }}>
                {ratingRows.map(([domain, delta], i) => (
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

        {/* question by question: right or wrong, and time against the target */}
        {Object.keys(history).length > 0 && (
          <div className="apti-in" style={{ animationDelay: '0.18s', marginTop: 22 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6, letterSpacing: -0.3 }}>Question by question</h2>
            {questions.map((x, i) => {
              const h = history[i]
              if (!h) return null
              const secs = Math.round(h.reveal.timeMs / 1000), slow = secs > h.reveal.benchmarkSec
              return (
                <button key={x.id} onClick={() => setPeek(i)} className="sp-tool" style={{
                  display: 'grid', gridTemplateColumns: '26px minmax(0,1fr) auto', gap: 10, alignItems: 'center', width: '100%', textAlign: 'left',
                  borderBottom: `1px solid ${COLORS.hair}`, borderRadius: 0, padding: '12px 2px', fontWeight: 500,
                }}>
                  <strong aria-label={h.reveal.correct ? 'Right' : 'Wrong'} style={{ color: h.reveal.correct ? COLORS.correct : COLORS.wrong, fontSize: 17 }}>{h.reveal.correct ? '✓' : '✕'}</strong>
                  <span style={{ color: '#121212', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.skill_name}</span>
                  <span style={{ color: slow ? '#8A4B0A' : COLORS.muted, fontVariantNumeric: 'tabular-nums' }}>{clock(secs)} / {clock(h.reveal.benchmarkSec)}</span>
                </button>
              )
            })}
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
        {!isLevel && nextUp && (nextUp.dueReviews > 0 || nextUp.weakestSkill) && (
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
          {moreError && <p role="alert" style={{ color: COLORS.wrong, fontSize: 14.5, marginBottom: 10 }}>{moreError}</p>}
          {isLevel && test.topicId && (
            <PrimaryBtn disabled={moreBusy} style={{ marginBottom: 10 }} onClick={() => startMore(
              clearedLevel && lastLevel ? { kind: 'revision', topicId: test.topicId! }
                : { kind: 'level', topicId: test.topicId!, level: test.level! + (clearedLevel ? 1 : 0) })}>
              {clearedLevel ? (lastLevel ? 'Revise this topic →' : `Start level ${test.level! + 1} →`) : `Try level ${test.level} again →`}
            </PrimaryBtn>
          )}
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
          {isLevel ? (
            <button onClick={() => router.push('/practice/map')} className="sp-tool" style={{ width: '100%' }}>Back to topics</button>
          ) : (
            <PrimaryBtn onClick={() => router.push(test?.mode === 'set' ? '/practice/sets' : test?.mode === 'saved' ? '/practice/saved' : test ? '/practice/map' : '/practice')}>
              {test?.mode === 'set' ? 'Pick another set' : test?.mode === 'saved' ? 'Back to saved questions' : test ? 'Back to topics' : 'Back to Today'}
            </PrimaryBtn>
          )}
          {isDaily && (
            <p style={{ color: COLORS.muted, fontSize: 13.5, marginTop: 16, textAlign: 'center', lineHeight: 1.6 }}>
              Tomorrow: a fresh set of 10, plus today&rsquo;s misses for another try.
            </p>
          )}
        </div>
        {peekPanel}
      </div>
    )
  }

  if (!q) return null

  const overBenchmark = reveal ? Math.round(reveal.timeMs / 1000) - reveal.benchmarkSec : 0
  const praise = PRAISE[(cursor + combo) % PRAISE.length]
  const comboLine = COMBO_LINES[combo]

  const hasContext = !!(q.passage || q.figure)
  const isLevelTest = test?.mode === 'level'
  const sessionTitle = test ? (test.level ? `${test.title}, level ${test.level}` : test.title)
    : kind === 'daily' ? 'Today\u2019s set' : kind === 'challenge' ? 'Daily challenge' : kind === 'review' ? 'Past mistakes' : q.skill_name || 'Practice'
  const isSaved = saved.has(q.id)
  const tools = (
    <>
      <button className="sp-tool" aria-pressed={isSaved} onClick={toggleSave}>{isSaved ? '★ Saved' : '☆ Save'}</button>
      <button className="sp-tool" aria-pressed={padOpen} onClick={() => setPadOpen((v) => !v)}>✎ Rough work</button>
      <button className="sp-tool" aria-pressed={reporting} onClick={() => setReporting((v) => !v)}>⚑ Report</button>
    </>
  )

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
    <div>
      <AptiStyles />
      <style>{PLAYER_CSS}</style>
      {phase === 'reveal' && reveal?.correct && <Burst key={burstKey} />}

      <header className="sp-top">
        <div className="sp-top-in">
          <Link href={test?.mode === 'set' ? '/practice/sets' : test ? '/practice/map' : '/practice'} aria-label="Save and exit" title="Save and exit"
            style={{ color: COLORS.muted, fontSize: 20, lineHeight: 1, padding: 10, margin: '-4px -4px -4px -10px' }}>✕</Link>
          <span className="sp-title" style={{ flex: 1 }}>{sessionTitle}</span>
          <span key={`run-${combo}`} className={`sp-combo${combo > 0 ? ' sp-pulse' : ''}`} style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 100,
            background: combo >= 3 ? '#FFF4E5' : 'transparent', fontSize: 14.5, fontWeight: 700,
          }} title="Right answers in a row">
            <span className={combo >= 3 ? 'sp-flame' : ''} style={{ filter: combo > 0 ? 'none' : 'grayscale(1) opacity(.5)' }}>🔥</span>{combo}
          </span>
          <Timer key={`time-${cursor}`} since={shownAt} target={reveal?.benchmarkSec ?? q.benchmarkSec} stoppedAt={reveal?.timeMs ?? null} />
          <button onClick={fb.toggle} aria-label={fb.soundOn ? 'Mute sounds' : 'Turn sounds on'} style={{
            background: 'none', border: 'none', cursor: 'pointer', fontSize: 17, padding: 8,
          }}>{fb.soundOn ? '🔊' : '🔇'}</button>
        </div>
        <div className="sp-dots" style={{ display: 'flex', gap: 4, padding: '0 20px 10px' }} role="img" aria-label={`Question ${cursor + 1} of ${questions.length}`}>
          {marks.map((m, i) => (
            <span key={i} style={{
              flex: 1, height: 7, borderRadius: 100, transition: 'background .3s',
              background: m === 'ok' ? COLORS.correct : m === 'miss' ? COLORS.wrong : m === 'prior' ? '#B9C4E8' : i === cursor ? '#8FA6F5' : '#E6E0D3',
            }} />
          ))}
        </div>
      </header>

      {toast && (
        <div style={{ position: 'fixed', top: 70, left: 0, right: 0, zIndex: 70, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div key={toast.id} className="sp-toast" style={{
            background: '#121212', color: '#fff', padding: '10px 18px', borderRadius: 100, fontSize: 14.5, fontWeight: 700,
            whiteSpace: 'nowrap', boxShadow: '0 10px 30px rgba(0,0,0,.18)',
          }}>{toast.text}</div>
        </div>
      )}

      <RoughPad open={padOpen} onClose={() => setPadOpen(false)} />
      {peekPanel}

      <div className={`sp-body${hasContext ? ' sp-split' : ''}`}>
      <div className="sp-main">
      {hasContext && <div className="sp-context"><QuestionContext passage={q.passage} figure={q.figure} /></div>}
      <div>
      {/* ---- question ---- */}
      <div key={q.id} className="apti-in">
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <strong style={{ fontSize: 15 }}>Question {cursor + 1} of {questions.length}</strong>
          <span style={{ fontSize: 15, color: COLORS.muted }}>{q.skill_name || DOMAIN_LABELS[q.domain] || 'Practice'}</span>
          {isReviewSlot && <Chip color={COLORS.stretch} bg={COLORS.stretchBg}>↺ Second try</Chip>}
          {isStretchSlot && <Chip color={COLORS.purple} bg="rgba(106,75,224,0.12)">◆ Bonus challenge</Chip>}
        </div>

        <div className="sp-tools">{tools}</div>
        {reporting && (
          <div role="group" aria-label="What is wrong with this question?" style={{ background: '#FFFFFF', border: `1px solid ${COLORS.hair}`, borderRadius: 14, padding: 14, marginBottom: 16 }}>
            <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>What is wrong with this question?</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {REPORT_REASONS.map(([k, label]) => (
                <button key={k} onClick={() => report(k)} className="sp-tool" style={{ border: `1px solid ${COLORS.hair}` }}>{label}</button>
              ))}
            </div>
          </div>
        )}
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

      </div>
      </div>

      {/* ---- laptop side panel ---- */}
      <aside className="sp-rail" aria-label="Question list and tools">
        <strong style={{ fontSize: 16 }}>Questions</strong>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, margin: '12px 0 12px' }}>
          {marks.map((m, i) => (
            <button key={i} className="sp-cell" disabled={!history[i] || i === cursor} onClick={() => setPeek(i)}
              aria-label={`Question ${i + 1}${m === 'ok' ? ', right' : m === 'miss' ? ', wrong' : i === cursor ? ', now' : ''}`}
              style={{
                cursor: history[i] && i !== cursor ? 'pointer' : 'default',
                background: m === 'ok' ? '#DDF3E6' : m === 'miss' ? '#FDE8E8' : m === 'prior' ? '#EEF2FF' : '#FFFFFF',
                borderColor: i === cursor ? COLORS.blue : m === 'ok' ? '#9FD8BE' : m === 'miss' ? '#F3B9B9' : COLORS.hair,
                boxShadow: i === cursor ? `0 0 0 1.5px ${COLORS.blue}` : 'none',
                color: m === 'ok' ? '#0B4A35' : m === 'miss' ? '#8E1F1F' : i === cursor ? COLORS.blue : COLORS.muted,
              }}>{i + 1}</button>
          ))}
        </div>
        <p style={{ fontSize: 14, color: COLORS.muted, lineHeight: 1.5, marginBottom: 18 }}>
          {Object.keys(history).length > 0 ? 'Click a number to look back at it.'
            : isLevelTest ? `Get ${PASS_MARK} of ${questions.length} right to clear the level.` : 'Your answers show up here.'}
        </p>
        <div style={{ display: 'grid', justifyItems: 'start', borderTop: `1px solid ${COLORS.hair}`, padding: '12px 0', marginLeft: -10 }}>{tools}</div>
        <p style={{ fontSize: 13.5, color: COLORS.muted, lineHeight: 1.7, borderTop: `1px solid ${COLORS.hair}`, paddingTop: 14 }}>
          Keys: A to D to pick, 1 to 3 for how sure you are, Enter for next, S to save, R for rough work.
        </p>
      </aside>
      </div>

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
