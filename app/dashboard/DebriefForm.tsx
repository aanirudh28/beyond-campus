'use client'

import { useEffect, useState } from 'react'

export type Debrief = {
  id: string
  company: string
  role: string | null
  round: string | null
  interview_date: string | null
  questions: string[]
  difficulty: number | null
  outcome: 'awaiting' | 'next_round' | 'offer' | 'rejected'
  tips: string | null
  share: boolean
  created_at: string
}

export const ROUNDS = ['Screening / HR', 'Aptitude / Test', 'Case / Guesstimate', 'Technical / Role', 'Final / Partner', 'Other']
export const OUTCOMES: { id: Debrief['outcome']; label: string; color: string }[] = [
  { id: 'awaiting', label: '⏳ Waiting to hear', color: 'rgba(255,255,255,0.6)' },
  { id: 'next_round', label: '➡️ Next round', color: '#93BBFF' },
  { id: 'offer', label: '🎉 Got the offer', color: '#4ade80' },
  { id: 'rejected', label: '✗ Didn’t make it', color: '#fca5a5' },
]

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

/** "What did they ask?" → /api/debriefs. */
export default function DebriefForm({ initial, initialCompany, initialRole, onClose, onSaved }: {
  initial?: Debrief | null; initialCompany?: string; initialRole?: string | null
  onClose: () => void; onSaved: (d: Debrief) => void
}) {
  const [company, setCompany] = useState(initial?.company || initialCompany || '')
  const [role, setRole] = useState(initial?.role || initialRole || '')
  const [round, setRound] = useState(initial?.round || '')
  const [date, setDate] = useState(initial?.interview_date || today())
  const [questions, setQuestions] = useState((initial?.questions || []).join('\n'))
  const [difficulty, setDifficulty] = useState<number | null>(initial?.difficulty ?? null)
  const [outcome, setOutcome] = useState<Debrief['outcome']>(initial?.outcome || 'awaiting')
  const [tips, setTips] = useState(initial?.tips || '')
  const [share, setShare] = useState(initial?.share ?? true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const r = await fetch('/api/debriefs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: initial?.id, company, role, round, date, questions, difficulty, outcome, tips, share }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Could not save')
      onSaved(j.debrief)
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not save')
    } finally { setBusy(false) }
  }

  const qCount = questions.split('\n').filter(q => q.trim().length > 3).length

  return (
    <div className="pk-bg" onClick={onClose}>
      <style>{DF_CSS}</style>
      <div className="df" onClick={e => e.stopPropagation()} role="dialog" aria-label="Log an interview">
        <button className="pk-x" onClick={onClose} aria-label="Close">×</button>
        <form onSubmit={submit}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#A5B8FF' }}>Interview debrief</div>
          <h2 className="db-serif" style={{ fontSize: 30, margin: '6px 0 6px', lineHeight: 1.1 }}>What did they ask? 📝</h2>
          <p className="db-muted" style={{ fontSize: 14, margin: '0 0 16px', lineHeight: 1.6 }}>
            Write it down while it&apos;s fresh. It helps you prepare for the next round, and (anonymously) helps the next student who interviews there.
          </p>

          <div className="df-two">
            <div>
              <label className="ro-l" htmlFor="df-co">Company *</label>
              <input id="df-co" className="db-in df-in" value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. EY-Parthenon" maxLength={120} />
            </div>
            <div>
              <label className="ro-l" htmlFor="df-role">Role</label>
              <input id="df-role" className="db-in df-in" value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Associate" maxLength={120} />
            </div>
          </div>
          <div className="df-two">
            <div>
              <label className="ro-l" htmlFor="df-round">Round</label>
              <select id="df-round" className="db-in df-in" value={round} onChange={e => setRound(e.target.value)} style={{ colorScheme: 'dark' }}>
                <option value="">Select…</option>
                {ROUNDS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="ro-l" htmlFor="df-date">Date</label>
              <input id="df-date" type="date" className="db-in df-in" value={date} onChange={e => setDate(e.target.value)} style={{ colorScheme: 'dark' }} />
            </div>
          </div>

          <label className="ro-l" htmlFor="df-q">Questions they asked * <span className="db-muted" style={{ fontWeight: 500 }}>(one per line{qCount ? ` · ${qCount} added` : ''})</span></label>
          <textarea id="df-q" className="pk-ta df-in" rows={6} value={questions} onChange={e => setQuestions(e.target.value)} maxLength={6000}
            placeholder={'Walk me through your resume\nWhy consulting?\nEstimate the number of cars sold in Delhi in a year\nTell me about a time you led a team'} />

          <label className="ro-l">How tough was it?</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" className={`db-chip${difficulty === n ? ' on' : ''}`} onClick={() => setDifficulty(difficulty === n ? null : n)}>
                {['', '😌 Easy', '🙂 Fair', '😐 Medium', '😬 Tough', '🥵 Brutal'][n]}
              </button>
            ))}
          </div>

          <label className="ro-l">Outcome</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {OUTCOMES.map(o => (
              <button key={o.id} type="button" className={`db-chip${outcome === o.id ? ' on' : ''}`} onClick={() => setOutcome(o.id)}>{o.label}</button>
            ))}
          </div>

          <label className="ro-l" htmlFor="df-tips">Tips for the next person <span className="db-muted" style={{ fontWeight: 500 }}>(optional)</span></label>
          <textarea id="df-tips" className="pk-ta df-in" rows={2} value={tips} onChange={e => setTips(e.target.value)} maxLength={1000}
            placeholder="e.g. They care a lot about structure; think aloud. Interviewer was friendly." />

          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, cursor: 'pointer', fontSize: 13.5, lineHeight: 1.55, color: 'rgba(255,255,255,0.8)' }}>
            <input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} style={{ marginTop: 3, accentColor: '#4F7CFF' }} />
            <span>Add the questions to the Beyond Campus question bank, anonymously (your name is never shown).</span>
          </label>

          {err && <div style={{ color: '#fca5a5', fontSize: 13, marginTop: 12 }}>{err}</div>}
          <button type="submit" className="db-btn db-btn-primary" disabled={busy || !company.trim() || !qCount} style={{ marginTop: 18, width: '100%', padding: '13px 18px', fontSize: 15, opacity: busy || !company.trim() || !qCount ? 0.6 : 1 }}>
            {busy ? 'Saving…' : initial ? 'Save changes' : 'Save my debrief'}
          </button>
        </form>
      </div>
    </div>
  )
}

const DF_CSS = `
  .pk-bg { position:fixed; inset:0; z-index:100; background:rgba(5,5,10,0.72); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
    display:flex; justify-content:center; align-items:flex-start; padding:40px 16px; overflow-y:auto; }
  .pk-x { position:absolute; top:14px; right:16px; width:34px; height:34px; border-radius:50%; border:1px solid rgba(255,255,255,0.1);
    background:rgba(255,255,255,0.04); color:rgba(255,255,255,0.7); font-size:20px; line-height:1; cursor:pointer; }
  .df { position:relative; width:100%; max-width:600px; background:#12131c; border:1px solid rgba(123,140,255,0.3); border-radius:24px; padding:28px;
    box-shadow:0 30px 80px -20px rgba(79,124,255,0.35); color:white; font-family:var(--font-dm-sans), 'DM Sans', sans-serif; }
  .ro-l { display:block; font-size:13px; font-weight:700; margin:14px 0 6px; color:rgba(255,255,255,0.85); }
  .df-in { width:100%; box-sizing:border-box; }
  .df-two { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .pk-ta { width:100%; padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12);
    color:white; font:inherit; font-size:14px; line-height:1.55; resize:vertical; outline:none; }
  .pk-ta::placeholder { color:rgba(255,255,255,0.3); }
  @media (max-width:560px) { .df { padding:22px 18px; } .pk-bg { padding:16px 10px; } .df-two { grid-template-columns:1fr; gap:0; } }
`
