'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { MOCK_MINUTES, MOCK_QUESTIONS, MOCK_SECTIONS, type MockQuestion } from '@/lib/apti-free-mock'

const KEYS = ['A', 'B', 'C', 'D']

function fmt(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function verdict(score: number, total: number) {
  const pct = score / total
  if (pct >= 0.8) return { label: 'Test-ready', note: 'You would clear most first-round cutoffs. Now practise speed: real tests give you about a minute a question.' }
  if (pct >= 0.6) return { label: 'Close', note: 'Around the typical cutoff zone. Fix the topics you missed below and you move from borderline to safe.' }
  return { label: 'Needs a plan', note: 'Normal for a first attempt. Most marks come from a handful of topics, so a focused two-week plan moves this fast.' }
}

function Table({ t }: { t: NonNullable<MockQuestion['table']> }) {
  return (
    <div style={{ overflowX: 'auto', margin: '0 0 14px' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 14, minWidth: 320 }}>
        <thead>
          <tr>{t.head.map((h) => <th key={h} style={{ textAlign: 'left', padding: '8px 14px', borderBottom: '1px solid rgba(255,255,255,0.15)', color: 'var(--muted)', fontWeight: 600 }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {t.rows.map((r) => (
            <tr key={r[0]}>{r.map((c, i) => <td key={i} style={{ padding: '8px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', fontFamily: 'var(--mono)' }}>{c}</td>)}</tr>
          ))}
        </tbody>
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
  const missedTopics = MOCK_QUESTIONS.filter((q) => answers[q.id] !== q.answer)
  const answered = Object.keys(answers).length
  const v = verdict(score, total)

  const reset = () => { setAnswers({}); setStartedAt(null); setSubmitted(false); setUsedSec(0); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <div>
      {/* sticky timer bar */}
      <div style={{ position: 'sticky', top: 78, zIndex: 5, margin: '0 0 18px', padding: '12px 16px', borderRadius: 14, background: 'rgba(16,16,24,0.92)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--muted)' }}>
          {submitted ? `Score ${score}/${total}` : startedAt ? `${answered}/${total} answered` : 'Timer starts on your first answer'}
        </span>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 15, fontWeight: 700, color: !submitted && startedAt && left < 120 ? '#F87171' : 'white' }}>
          {submitted ? `Time used ${fmt(usedSec)}` : `⏱ ${startedAt ? fmt(left) : `${MOCK_MINUTES}:00`}`}
        </span>
        {!submitted ? (
          <button onClick={submit} disabled={answered === 0} className="btn-primary" style={{ padding: '9px 18px', fontSize: 13.5, opacity: answered === 0 ? 0.5 : 1, border: 0, cursor: answered === 0 ? 'default' : 'pointer' }}>
            <span>Submit test</span>
          </button>
        ) : (
          <button onClick={reset} style={{ padding: '9px 18px', fontSize: 13.5, borderRadius: 100, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', cursor: 'pointer', fontFamily: 'inherit' }}>
            Retake
          </button>
        )}
      </div>

      {submitted && (
        <div ref={resultRef} className="bc-card apti-in" style={{ padding: '24px 22px', marginBottom: 22, scrollMarginTop: 140, background: 'linear-gradient(180deg, rgba(79,124,255,0.12), rgba(123,97,255,0.05))', border: '1px solid rgba(79,124,255,0.35)' }}>
          <p className="mono-label" style={{ fontSize: 11, color: 'var(--blue-soft)', margin: '0 0 8px' }}>Your result · {v.label}</p>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 44, lineHeight: 1, margin: '0 0 10px' }}>
            {score}<span style={{ color: 'var(--muted)', fontSize: 26 }}> / {total}</span>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 1.65, margin: '0 0 18px' }}>{v.note}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 18 }}>
            {bySection.map((b) => (
              <div key={b.s} style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 4 }}>{b.s}</div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 18, fontWeight: 700, color: b.got === b.of ? '#34D399' : b.got === 0 ? '#F87171' : 'white' }}>{b.got}/{b.of}</div>
              </div>
            ))}
          </div>
          {missedTopics.length > 0 && (
            <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.7, margin: '0 0 18px' }}>
              Work on: {missedTopics.map((q) => q.topic).join(', ')}. Each solution below shows the method and the shortcut.
            </p>
          )}
          <Link href="/login?next=/practice" className="btn-primary" style={{ padding: '13px 24px', fontSize: 14.5 }}>
            <span>Get a free daily practice set at your level →</span>
          </Link>
        </div>
      )}

      {MOCK_QUESTIONS.map((q, n) => {
        const chosen = answers[q.id]
        const showSection = n === 0 || MOCK_QUESTIONS[n - 1].section !== q.section
        return (
          <div key={q.id}>
            {showSection && (
              <h3 style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 22, margin: n === 0 ? '0 0 12px' : '28px 0 12px', letterSpacing: -0.3 }}>
                {q.section}
              </h3>
            )}
            <div className="bc-card" style={{ padding: '20px 20px 18px', marginBottom: 14, background: 'linear-gradient(180deg, rgba(255,255,255,0.035), rgba(255,255,255,0.015))' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
                <span className="mono-label" style={{ fontSize: 10.5, color: 'var(--blue-soft)' }}>Q{n + 1} · {q.topic}</span>
              </div>
              <p style={{ fontSize: 15.5, lineHeight: 1.65, color: 'rgba(255,255,255,0.92)', margin: '0 0 14px', whiteSpace: 'pre-wrap' }}>{q.stem}</p>
              {q.table && <Table t={q.table} />}
              <div style={{ display: 'grid', gap: 8 }}>
                {q.options.map((o, i) => {
                  const isAnswer = submitted && i === q.answer
                  const isMiss = submitted && chosen === i && i !== q.answer
                  const isPicked = !submitted && chosen === i
                  return (
                    <button
                      key={o}
                      onClick={() => pick(q, i)}
                      disabled={submitted}
                      className="apti-option"
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', width: '100%',
                        padding: '11px 14px', borderRadius: 12, fontSize: 14.5, fontFamily: 'inherit', color: 'white',
                        cursor: submitted ? 'default' : 'pointer',
                        background: isAnswer ? 'rgba(52,211,153,0.1)' : isMiss ? 'rgba(248,113,113,0.1)' : isPicked ? 'rgba(79,124,255,0.16)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${isAnswer ? 'rgba(52,211,153,0.5)' : isMiss ? 'rgba(248,113,113,0.5)' : isPicked ? 'rgba(79,124,255,0.6)' : 'rgba(255,255,255,0.09)'}`,
                        opacity: submitted && !isAnswer && !isMiss ? 0.5 : 1,
                      }}
                    >
                      <span style={{
                        width: 26, height: 26, minWidth: 26, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontFamily: 'var(--mono)', fontSize: 12,
                        background: isAnswer ? '#34D399' : isMiss ? '#F87171' : isPicked ? '#4F7CFF' : 'rgba(255,255,255,0.07)',
                        color: isAnswer || isMiss ? '#0B0B0F' : 'white',
                      }}>
                        {isAnswer ? '✓' : isMiss ? '✕' : KEYS[i]}
                      </span>
                      <span style={{ lineHeight: 1.5 }}>{o}</span>
                    </button>
                  )
                })}
              </div>
              {submitted && (
                <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p style={{ fontSize: 14, lineHeight: 1.7, color: 'rgba(255,255,255,0.85)', margin: 0 }}>
                    <strong style={{ color: chosen === q.answer ? '#34D399' : chosen === undefined ? 'var(--muted)' : '#F87171' }}>
                      {chosen === q.answer ? 'Correct. ' : chosen === undefined ? `Not answered. Answer: ${KEYS[q.answer]}. ` : `Answer: ${KEYS[q.answer]}. `}
                    </strong>
                    {q.solution}
                  </p>
                  {q.shortcut && <p style={{ fontSize: 13.5, lineHeight: 1.65, color: 'var(--blue-soft)', margin: '8px 0 0' }}>Shortcut: {q.shortcut}</p>}
                  {q.topicHref && <Link href={q.topicHref} style={{ display: 'inline-block', marginTop: 8, fontSize: 13.5, color: 'var(--blue-soft)', fontWeight: 600 }}>More {q.topic.toLowerCase()} practice →</Link>}
                </div>
              )}
            </div>
          </div>
        )
      })}

      {!submitted && (
        <button onClick={submit} disabled={answered === 0} className="btn-primary" style={{ marginTop: 6, padding: '14px 30px', fontSize: 15, border: 0, cursor: answered === 0 ? 'default' : 'pointer', opacity: answered === 0 ? 0.5 : 1 }}>
          <span>Submit and see your score →</span>
        </button>
      )}
    </div>
  )
}
