'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { COLORS, GRAD, MiniMd, Mono, AptiStyles } from './ui'
import type { ClientQuestion } from './SetPlayer'
import QuestionContext from './QuestionContext'

interface MockSection { name: string; seconds: number; questions: ClientQuestion[] }

// Answers are kept on this device until the test is submitted, so a refresh or
// a closed tab in the middle of a long paper loses nothing.
interface SavedMock { answers: Record<string, string>; seconds: Record<string, number>; marked: string[]; cursor: number }
const savedKey = (id: string) => `apti_mock_${id}`
export function readSavedMock(id: string): SavedMock {
  const empty: SavedMock = { answers: {}, seconds: {}, marked: [], cursor: 0 }
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(savedKey(id)) ?? '{}') }
  } catch {
    return empty
  }
}
export function clearSavedMock(id: string) {
  try { localStorage.removeItem(savedKey(id)) } catch { /* storage is off */ }
}

const CSS = `
.mk{max-width:640px;margin:0 auto;padding:14px 20px 60px}
.mk-top{position:sticky;top:0;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:12px;background:#FBF8F1;padding:10px 0;margin-bottom:8px}
.mk-tabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:10px}
.mk-tab{flex:none;min-height:40px;padding:0 14px;border-radius:100px;border:1px solid #E6E0D3;background:#fff;color:#57534B;font:600 13px inherit;font-family:inherit;cursor:pointer}
.mk-tab[data-on=true]{border-color:#2B50E8;color:#2B50E8;background:rgba(43,80,232,.07)}
.mk-cells{display:flex;flex-wrap:wrap;gap:6px}
.mk-cell{position:relative;width:36px;height:36px;border-radius:9px;border:1px solid #E6E0D3;background:#F4EFE4;color:#57534B;font-family:var(--mono);font-size:12.5px;cursor:pointer}
.mk-cell[data-done=true]{background:#2B50E8;border-color:#2B50E8;color:#fff}
.mk-cell[aria-current=true]{outline:2px solid #121212;outline-offset:1px}
.mk-flag{position:absolute;top:-4px;right:-4px;width:11px;height:11px;border-radius:6px;background:#D97706;border:2px solid #FBF8F1}
.mk-side{margin-bottom:20px}
.mk-side h3{display:none}
.mk-group[data-on=false]{display:none}
.mk-key{display:none}
.mk button:focus-visible{outline:3px solid rgba(43,80,232,.45);outline-offset:2px}
@media(min-width:980px){
 .mk{max-width:1080px}
 .mk-grid{display:grid;grid-template-columns:minmax(0,1fr) 288px;gap:36px;align-items:start}
 .mk-main{order:1}
 .mk-side{order:2;position:sticky;top:76px;background:#fff;border:1px solid #E6E0D3;border-radius:18px;padding:18px;max-height:calc(100vh - 96px);overflow-y:auto}
 .mk-tabs{display:none}
 .mk-side h3{display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin:0 0 8px}
 .mk-group,.mk-group[data-on=false]{display:block;margin-bottom:16px}
 .mk-key{display:block;font-size:12.5px;color:#57534B;line-height:1.7;margin:0}
}
`

// Test-mode player (docs/aptitude/07): countdown, question list, mark for
// review, answers changeable until submit, zero feedback until the end.
export default function MockPlayer({ attemptId, name, deadlineAt, sections }: {
  attemptId: string
  name: string
  deadlineAt: string
  sections: MockSection[]
}) {
  const router = useRouter()
  const flat = sections.flatMap((s) => s.questions.map((q) => ({ ...q, section: s.name })))
  // only ever rendered in the browser, after the paper has been fetched
  const [saved] = useState(() => readSavedMock(attemptId))
  const [cursor, setCursor] = useState(Math.min(Math.max(0, saved.cursor), Math.max(0, flat.length - 1)))
  const [answers, setAnswers] = useState<Record<string, string>>(saved.answers)
  const [marked, setMarked] = useState<Set<string>>(new Set(saved.marked))
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const perQSeconds = useRef<Record<string, number>>(saved.seconds)
  const lastTick = useRef(0)
  const nextAutoTry = useRef(0)
  const submittedRef = useRef(false)

  const q = flat[cursor]
  const qid = q?.id
  const remaining = Math.min(
    sections.reduce((a, s) => a + s.seconds, 0),
    Math.max(0, Math.floor((new Date(deadlineAt).getTime() - now) / 1000)))
  const answeredCount = Object.keys(answers).length

  const keep = useCallback(() => {
    if (submittedRef.current) return
    try {
      localStorage.setItem(savedKey(attemptId), JSON.stringify({
        answers, seconds: perQSeconds.current, marked: [...marked], cursor,
      } satisfies SavedMock))
    } catch { /* storage is off or full: the test still works */ }
  }, [attemptId, answers, marked, cursor])
  useEffect(() => { keep() }, [keep])

  const submit = async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    setFailed(false)
    try {
      const res = await fetch('/api/apti/mock/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId, answers, perQSeconds: perQSeconds.current }),
      })
      if (!res.ok) throw new Error('submit failed')
      clearSavedMock(attemptId)
      router.replace(`/practice/mocks/${attemptId}/report`)
    } catch {
      submittedRef.current = false
      nextAutoTry.current = Date.now() + 5000
      setSubmitting(false)
      setConfirmOpen(false)
      setFailed(true)
    }
  }

  // The timer always calls the newest version of these.
  const latest = useRef({ submit, keep })
  useEffect(() => { latest.current = { submit, keep } })

  // clock + per-question time + auto-submit
  useEffect(() => {
    lastTick.current = Date.now()
    let ticks = 0
    const count = () => {
      const nowMs = Date.now()
      if (qid) perQSeconds.current[qid] = (perQSeconds.current[qid] ?? 0) + (nowMs - lastTick.current) / 1000
      lastTick.current = nowMs
      return nowMs
    }
    const t = setInterval(() => {
      const nowMs = count()
      setNow(nowMs)
      if (++ticks % 5 === 0) latest.current.keep()
      if (nowMs >= new Date(deadlineAt).getTime() && nowMs >= nextAutoTry.current) latest.current.submit()
    }, 1000)
    return () => { clearInterval(t); count() }
  }, [qid, deadlineAt])

  const go = (i: number) => {
    setCursor(Math.max(0, Math.min(flat.length - 1, i)))
    window.scrollTo({ top: 0 })
  }
  const choose = (key: string) => {
    if (!q) return
    setAnswers((a) => {
      const next = { ...a }
      if (a[q.id] === key) delete next[q.id]   // choose it again to clear
      else next[q.id] = key
      return next
    })
  }
  const toggleMark = () => {
    if (!q) return
    setMarked((m) => {
      const next = new Set(m)
      if (next.has(q.id)) next.delete(q.id); else next.add(q.id)
      return next
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (confirmOpen) { if (e.key === 'Escape') setConfirmOpen(false); return }
      const k = e.key.toUpperCase()
      if (e.key === 'ArrowRight') go(cursor + 1)
      else if (e.key === 'ArrowLeft') go(cursor - 1)
      else if (k === 'M') toggleMark()
      else if (q?.options.some((o) => o.key === k)) choose(k)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!q) return null

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0')
  const ss = String(remaining % 60).padStart(2, '0')
  const clockColor = remaining < 30 ? COLORS.wrong : remaining < 120 ? COLORS.stretch : '#121212'
  const groups = sections.map((s, i) => {
    const start = sections.slice(0, i).reduce((a, x) => a + x.questions.length, 0)
    return { name: s.name, start, ids: s.questions.map((x) => x.id), done: s.questions.filter((x) => answers[x.id]).length }
  })
  const here = (g: { start: number; ids: string[] }) => cursor >= g.start && cursor < g.start + g.ids.length
  const blank = flat.length - answeredCount

  return (
    <div className="mk">
      <AptiStyles />
      <style>{CSS}</style>

      <div className="mk-top">
        <span style={{ fontSize: 13, color: COLORS.muted }}>{name}</span>
        <Mono style={{ fontSize: 22, fontWeight: 600, color: clockColor, letterSpacing: 1 }}>{mm}:{ss}</Mono>
        <button onClick={() => setConfirmOpen(true)} style={{
          minHeight: 40, padding: '0 18px', fontSize: 13, fontWeight: 700, fontFamily: 'inherit',
          background: '#E6E0D3', color: '#121212', border: `1px solid ${COLORS.hair}`, borderRadius: 100, cursor: 'pointer',
        }}>Submit</button>
      </div>

      {failed && (
        <p role="alert" style={{ fontSize: 14, lineHeight: 1.55, color: COLORS.wrong, background: COLORS.wrongBg, borderRadius: 12, padding: '12px 14px', marginBottom: 14 }}>
          We could not submit your test. Your answers are saved on this device. Check your internet and press Submit again.
        </p>
      )}

      <div className="mk-grid">
        <aside className="mk-side" aria-label="Questions">
          {groups.length > 1 && (
            <div className="mk-tabs">
              {groups.map((g) => (
                <button key={g.name} className="mk-tab" data-on={here(g)} onClick={() => go(g.start)}>
                  {g.name}
                </button>
              ))}
            </div>
          )}
          {groups.map((g) => (
            <div key={g.name} className="mk-group" data-on={here(g)}>
              <h3><span>{g.name}</span><span style={{ color: COLORS.muted, fontWeight: 500 }}>{g.done} of {g.ids.length}</span></h3>
              <div className="mk-cells">
                {g.ids.map((id, i) => {
                  const at = g.start + i
                  return (
                    <button key={id} className="mk-cell" data-done={!!answers[id]} aria-current={at === cursor}
                      aria-label={`Question ${at + 1}, ${answers[id] ? 'answered' : 'not answered'}${marked.has(id) ? ', marked' : ''}`}
                      onClick={() => go(at)}>
                      {at + 1}
                      {marked.has(id) && <span className="mk-flag" />}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
          <p className="mk-key">Blue: answered. Orange dot: marked.<br />Keys: A to D to answer, arrows to move, M to mark.</p>
        </aside>

        <div key={q.id} className="apti-in mk-main">
          <p className="mono-label" style={{ marginBottom: 12 }}>
            {q.section} · Q{cursor + 1} of {flat.length}
          </p>
          <QuestionContext passage={q.passage} figure={q.figure} />
          <div style={{ fontSize: 18, lineHeight: 1.6, whiteSpace: 'pre-wrap', marginBottom: 20 }}>
            <MiniMd text={q.stem_md} />
          </div>
          <div style={{ display: 'grid', gap: 9, marginBottom: 20 }}>
            {q.options.map((o) => {
              const selected = answers[q.id] === o.key
              return (
                <button key={o.key} className="apti-option" aria-pressed={selected} onClick={() => choose(o.key)} style={{
                  display: 'flex', gap: 12, alignItems: 'center', textAlign: 'left',
                  padding: '13px 15px', fontSize: 15.5, fontFamily: 'inherit', color: '#121212',
                  borderRadius: 12, cursor: 'pointer',
                  background: selected ? 'rgba(43,80,232,0.14)' : '#FFFFFF',
                  border: selected ? `1px solid ${COLORS.blue}` : `1px solid ${COLORS.hair}`,
                }}>
                  <Mono style={{ fontSize: 13, color: selected ? COLORS.blueSoft : COLORS.muted }}>{o.key}</Mono>
                  {o.text}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => go(cursor - 1)} disabled={cursor === 0} style={{
              minHeight: 44, padding: '0 18px', fontSize: 14, fontFamily: 'inherit', fontWeight: 600,
              background: '#F4EFE4', color: cursor === 0 ? COLORS.muted2 : '#121212',
              border: `1px solid ${COLORS.hair}`, borderRadius: 100, cursor: 'pointer',
            }}>← Back</button>
            <button onClick={toggleMark} aria-pressed={marked.has(q.id)} style={{
              minHeight: 44, padding: '0 18px', fontSize: 14, fontFamily: 'inherit', fontWeight: 600,
              background: marked.has(q.id) ? 'rgba(217,119,6,0.15)' : '#F4EFE4',
              color: marked.has(q.id) ? COLORS.stretch : COLORS.muted,
              border: marked.has(q.id) ? '1px solid rgba(217,119,6,0.4)' : `1px solid ${COLORS.hair}`,
              borderRadius: 100, cursor: 'pointer',
            }}>{marked.has(q.id) ? '◆ Marked' : '◇ Mark'}</button>
            <button onClick={() => (cursor === flat.length - 1 ? setConfirmOpen(true) : go(cursor + 1))} style={{
              marginLeft: 'auto', minHeight: 44, padding: '0 22px', fontSize: 14, fontFamily: 'inherit', fontWeight: 700,
              background: GRAD, color: '#fff', border: 'none', borderRadius: 100, cursor: 'pointer',
            }}>{cursor === flat.length - 1 ? 'Finish' : 'Next →'}</button>
          </div>
          <p style={{ marginTop: 14, fontSize: 13, color: COLORS.muted, textAlign: 'center' }}>
            Stuck past 90 seconds? Mark it and move on.
          </p>
        </div>
      </div>

      {confirmOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(18,18,18,0.45)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        }}>
          <div role="dialog" aria-modal="true" aria-label="Submit the test" className="apti-pop" style={{
            background: '#FFFFFF', border: `1px solid ${COLORS.hair}`, borderRadius: 18,
            padding: 26, maxWidth: 380, width: '100%',
          }}>
            <h2 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 22, marginBottom: 8 }}>Submit?</h2>
            <p style={{ fontSize: 14, color: COLORS.muted, lineHeight: 1.6, marginBottom: 20 }}>
              {answeredCount} of {flat.length} answered{blank > 0 ? `, ${blank} blank` : ''}
              {marked.size > 0 ? `, ${marked.size} marked` : ''}.
              {' '}<Mono style={{ color: clockColor }}>{mm}:{ss}</Mono> left.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => submit()} disabled={submitting} style={{
                flex: 1, padding: '13px', fontSize: 15, fontWeight: 700, fontFamily: 'inherit',
                background: GRAD, color: '#fff', border: 'none', borderRadius: 100, cursor: 'pointer',
                opacity: submitting ? 0.6 : 1,
              }}>{submitting ? 'Grading…' : 'Submit'}</button>
              <button onClick={() => setConfirmOpen(false)} disabled={submitting} style={{
                padding: '13px 18px', fontSize: 14, fontFamily: 'inherit',
                background: '#E6E0D3', color: COLORS.muted,
                border: `1px solid ${COLORS.hair}`, borderRadius: 100, cursor: 'pointer',
              }}>Keep going</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
