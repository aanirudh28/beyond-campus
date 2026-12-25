'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { MOCK_MINUTES, MOCK_QUESTIONS, MOCK_SECTIONS, type MockQuestion } from '@/lib/apti-free-mock'

// Styles live in ./styles.ts (MOCK_CSS), rendered once by the server page.

const KEYS = ['A', 'B', 'C', 'D']

function fmt(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function verdict(score: number, total: number) {
  const pct = score / total
  if (pct >= 0.8) return { label: 'Test-ready', tone: 'good', note: 'You would clear most first-round cutoffs. Now practise speed: real tests give you about a minute a question.' }
  if (pct >= 0.6) return { label: 'Close', tone: 'mid', note: 'Around the typical cutoff zone. Fix the topics you missed below and you move from borderline to safe.' }
  return { label: 'Needs a plan', tone: 'low', note: 'Normal for a first attempt. Most marks come from a handful of topics, so a focused two-week plan moves this fast.' }
}

/** Counts up from 0 to `to` once, for a small "reveal" moment on the result card. */
function useCountUp(to: number, run: boolean) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!run) return
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 900)
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, run])
  return run ? v : 0
}

function Table({ t }: { t: NonNullable<MockQuestion['table']> }) {
  return (
    <div className="mk-qtable">
      <table>
        <thead><tr>{t.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{t.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export default function MockTest() {
  const total = MOCK_QUESTIONS.length
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState<number>(0)
  const [submitted, setSubmitted] = useState(false)
  const [usedSec, setUsedSec] = useState(0)
  const resultRef = useRef<HTMLDivElement>(null)

  const limit = MOCK_MINUTES * 60
  const elapsed = startedAt ? Math.floor((now - startedAt) / 1000) : 0
  const left = Math.max(0, limit - elapsed)

  useEffect(() => {
    if (!startedAt || submitted) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [startedAt, submitted])

  const submit = () => {
    setUsedSec(startedAt ? Math.min(limit, Math.floor((Date.now() - startedAt) / 1000)) : 0)
    setSubmitted(true)
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  useEffect(() => {
    if (startedAt && !submitted && left === 0) submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  const pick = (q: MockQuestion, i: number) => {
    if (submitted) return
    if (!startedAt) { const t = Date.now(); setStartedAt(t); setNow(t) }
    setAnswers((a) => ({ ...a, [q.id]: i }))
  }

  const score = useMemo(() => MOCK_QUESTIONS.filter((q) => answers[q.id] === q.answer).length, [answers])
  const bySection = useMemo(() => MOCK_SECTIONS.map((s) => {
    const qs = MOCK_QUESTIONS.filter((q) => q.section === s)
    return { s, got: qs.filter((q) => answers[q.id] === q.answer).length, of: qs.length }
  }), [answers])
  const missedTopics = Array.from(new Set(MOCK_QUESTIONS.filter((q) => answers[q.id] !== q.answer).map((q) => q.topic)))
  const answered = Object.keys(answers).length
  const v = verdict(score, total)
  const shown = useCountUp(score, submitted)
  const ring = 2 * Math.PI * 52

  const reset = () => { setAnswers({}); setStartedAt(null); setSubmitted(false); setUsedSec(0); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const urgent = !submitted && startedAt !== null && left < 120

  return (
    <div className="mk">
      {/* sticky timer + progress */}
      <div className="mk-bar">
        <div className="mk-bar-row">
          <span className="mk-bar-l">
            {submitted ? `Score ${score}/${total}` : startedAt ? `${answered} of ${total} answered` : 'Timer starts on your first answer'}
          </span>
          <span className={`mk-clock${urgent ? ' urgent' : ''}`}>
            {submitted ? `Time used ${fmt(usedSec)}` : `${startedAt ? fmt(left) : `${MOCK_MINUTES}:00`}`}
          </span>
          {!submitted ? (
            <button onClick={submit} disabled={answered === 0} className="bc-btn bc-btn-primary bc-btn-sm">Submit test</button>
          ) : (
            <button onClick={reset} className="bc-btn bc-btn-outline bc-btn-sm">Retake</button>
          )}
        </div>
        <div className="mk-bar-meter"><span style={{ width: `${(answered / total) * 100}%` }} /></div>
      </div>

      {submitted && (
        <div ref={resultRef} className={`mk-result ${v.tone}`}>
          <div className="mk-result-top">
            <div className="mk-ring" aria-label={`Score ${score} out of ${total}`}>
              <svg width="128" height="128" viewBox="0 0 128 128" aria-hidden>
                <circle cx="64" cy="64" r="52" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="12" />
                <circle cx="64" cy="64" r="52" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round"
                  strokeDasharray={ring} strokeDashoffset={ring * (1 - shown / total)} transform="rotate(-90 64 64)" />
              </svg>
              <div className="mk-ring-n">{shown}<span>/{total}</span></div>
            </div>
            <div>
              <div className="mk-result-k">Your result</div>
              <div className="mk-result-h">{v.label}</div>
              <p>{v.note}</p>
            </div>
          </div>
          <div className="mk-secs">
            {bySection.map((b) => (
              <div key={b.s} className="mk-sec">
                <div className="mk-sec-row"><span>{b.s}</span><b>{b.got}/{b.of}</b></div>
                <div className="mk-sec-meter"><span className={b.got === b.of ? 'full' : ''} style={{ width: `${(b.got / b.of) * 100}%` }} /></div>
              </div>
            ))}
          </div>
          {missedTopics.length > 0 && (
            <p className="mk-work">Work on: {missedTopics.join(', ')}. Each solution below shows the method and the shortcut.</p>
          )}
          <div className="mk-result-cta">
            <Link href="/login?next=/practice" className="bc-btn bc-btn-white">Get a free daily practice set at your level →</Link>
            <button onClick={reset} className="bc-btn bc-btn-ghost">Retake the mock</button>
          </div>
        </div>
      )}

      {MOCK_QUESTIONS.map((q, n) => {
        const chosen = answers[q.id]
        const showSection = n === 0 || MOCK_QUESTIONS[n - 1].section !== q.section
        return (
          <div key={q.id}>
            {showSection && (
              <h3 className={`mk-sec-h${n === 0 ? ' first' : ''}`}>
                <span>{String(MOCK_SECTIONS.indexOf(q.section) + 1).padStart(2, '0')}</span>{q.section}
              </h3>
            )}
            <div className={`mk-q${chosen !== undefined && !submitted ? ' picked' : ''}`}>
              <div className="mk-q-k">Q{n + 1} · {q.topic}</div>
              <p className="mk-q-stem">{q.stem}</p>
              {q.table && <Table t={q.table} />}
              <div className="mk-opts">
                {q.options.map((o, i) => {
                  const isAnswer = submitted && i === q.answer
                  const isMiss = submitted && chosen === i && i !== q.answer
                  const isPicked = !submitted && chosen === i
                  const cls = isAnswer ? 'ok' : isMiss ? 'miss' : isPicked ? 'on' : submitted ? 'dim' : ''
                  return (
                    <button key={o} onClick={() => pick(q, i)} disabled={submitted} className={`mk-opt ${cls}`}>
                      <span className="mk-key">{isAnswer ? '✓' : isMiss ? '✕' : KEYS[i]}</span>
                      <span>{o}</span>
                    </button>
                  )
                })}
              </div>
              {submitted && (
                <div className="mk-sol">
                  <p>
                    <strong className={chosen === q.answer ? 'ok' : chosen === undefined ? '' : 'miss'}>
                      {chosen === q.answer ? 'Correct. ' : chosen === undefined ? `Not answered. Answer: ${KEYS[q.answer]}. ` : `Answer: ${KEYS[q.answer]}. `}
                    </strong>
                    {q.solution}
                  </p>
                  {q.shortcut && <p className="mk-short">Shortcut: {q.shortcut}</p>}
                  {q.topicHref && <Link href={q.topicHref} className="mk-more">More {q.topic.toLowerCase()} practice →</Link>}
                </div>
              )}
            </div>
          </div>
        )
      })}

      {!submitted && (
        <button onClick={submit} disabled={answered === 0} className="bc-btn bc-btn-primary bc-btn-lg" style={{ marginTop: 8 }}>
          Submit and see your score →
        </button>
      )}
    </div>
  )
}
