'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export type PrepCall = {
  company: string
  role: string | null
  date: string | null
  offer: boolean
  interviewer?: string | null
  recruiter?: string | null
  interviewerLinkedin?: string | null
  jdLink?: string | null
  jobUrl?: string | null
}

type Kit = {
  used_jd?: boolean
  company_brief?: string
  questions: { category: string; q: string; tip: string }[]
  research?: string[]
  ask_them?: string[]
}

const CHECKLIST = [
  'Research the company: business, recent news, competitors',
  'Re-read the JD and match each requirement to something you did',
  'Practise your 60-second "Tell me about yourself" out loud',
  'Prepare 2 stories in STAR format (a challenge, a leadership moment)',
  'Write down 2-3 questions to ask them',
  'Test your call link, mic and camera 15 minutes before',
]

const CAT_COLORS: Record<string, string> = {
  Role: '#7B9BFF', Company: '#22d3ee', Behavioural: '#f472b6', 'Case / Guesstimate': '#fbbf24',
}

function matchedResources(role: string) {
  const r = role.toLowerCase()
  const out: { href: string; label: string }[] = []
  if (/consult|strateg|analyst|associate|research/.test(r)) {
    out.push({ href: '/resources/consulting', label: '🧩 Consulting casebooks & guesstimates' })
    out.push({ href: '/guides/consulting-internship-without-an-iim', label: '🏛️ Consulting without an IIM' })
  }
  if (/financ|account|fp&a|invest|bank|credit|audit|tax|analyst/.test(r)) {
    out.push({ href: '/resources/excel-interview-prep', label: '📊 Excel interview questions' })
  }
  if (/founder|chief of staff|\bfo\b|strategy|bizops|operations|ops/.test(r)) {
    out.push({ href: '/guides/founders-office-roles-for-freshers', label: "🚀 Founder's Office roles guide" })
  }
  out.push({ href: '/practice/companies', label: '🏢 Company aptitude tests' })
  out.push({ href: '/practice', label: '🧮 Daily aptitude (12 min)' })
  return [...new Map(out.map(o => [o.href, o])).values()]
}

const storeKey = (c: string) => `bc-prep:${c.trim().toLowerCase()}`

type BankItem = { id: string; role: string | null; round: string | null; interview_date: string | null; questions: string[]; difficulty: number | null; outcome: string; tips: string | null } | null

export default function PrepKit({ call, member, locked, onClose, onLog }: {
  call: PrepCall; member: boolean; locked: boolean; onClose: () => void; onLog: (c: PrepCall) => void
}) {
  const [bank, setBank] = useState<BankItem[] | null>(null)
  const [kit, setKit] = useState<Kit | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [err, setErr] = useState('')
  const [ticked, setTicked] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem(storeKey(call.company)) || '[]') } catch { return [] }
  })
  const [openQ, setOpenQ] = useState<number | null>(null)
  const [jdOpen, setJdOpen] = useState(false)
  const [jdText, setJdText] = useState('')
  const [jdFile, setJdFile] = useState<{ name: string; mediaType: string; data: string } | null>(null)
  const [fileErr, setFileErr] = useState('')

  const pickFile = (file: File | undefined) => {
    setFileErr('')
    if (!file) return
    if (file.type === 'text/plain') {
      file.text().then(t => setJdText(t.slice(0, 12000))).catch(() => setFileErr('Could not read that file.'))
      return
    }
    if (!['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFileErr('Upload a PDF, a screenshot (PNG/JPG) or a .txt file.')
      return
    }
    if (file.size > 3 * 1024 * 1024) { setFileErr('That file is over 3 MB. Paste the JD text instead.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      const data = String(reader.result).split(',')[1] || ''
      setJdFile({ name: file.name, mediaType: file.type, data })
    }
    reader.onerror = () => setFileErr('Could not read that file.')
    reader.readAsDataURL(file)
  }

  const load = async (opts: { refresh?: boolean } = {}) => {
    setState('loading')
    try {
      const r = await fetch('/api/dashboard/prep', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: call.company, role: call.role || '', ...opts,
          jdText: jdText.trim() || undefined,
          jdFile: jdFile ? { mediaType: jdFile.mediaType, data: jdFile.data } : undefined,
        }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Something went wrong')
      if (j.questions) { setKit(j); setJdOpen(false); setOpenQ(null) }
      setState('idle')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong')
      setState('error')
    }
  }

  const hasJd = !!(jdText.trim() || jdFile)
  const jdPanel = (
    <div className="pk-jd">
      <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>📄 Job description <span className="db-muted" style={{ fontWeight: 500 }}>(optional, makes the questions much sharper)</span></div>
      <textarea className="pk-ta" rows={4} value={jdText} onChange={e => setJdText(e.target.value)} maxLength={12000}
        placeholder="Paste the JD here: responsibilities, requirements, anything from the job post…" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
        <label className="db-btn db-btn-ghost" style={{ padding: '7px 13px', fontSize: 13, cursor: 'pointer' }}>
          ⬆ Upload PDF or screenshot
          <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp,text/plain" style={{ display: 'none' }}
            onChange={e => { pickFile(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {jdFile && (
          <span style={{ fontSize: 13, color: '#86efac', display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            ✓ <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{jdFile.name}</span>
            <button type="button" onClick={() => setJdFile(null)} aria-label="Remove file"
              style={{ font: 'inherit', background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: 15, padding: 0 }}>×</button>
          </span>
        )}
      </div>
      {fileErr && <div style={{ color: '#fca5a5', fontSize: 12.5, marginTop: 6 }}>{fileErr}</div>}
    </div>
  )

  useEffect(() => {
    let alive = true
    if (!locked) fetch('/api/dashboard/prep', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company: call.company, role: call.role || '', cachedOnly: true }),
    }).then(r => (r.ok ? r.json() : null)).then(j => { if (alive && j?.questions) setKit(j) }).catch(() => {})
    fetch(`/api/debriefs?company=${encodeURIComponent(call.company)}`).then(r => (r.ok ? r.json() : null))
      .then(j => { if (alive && j) setBank(j.bank || []) }).catch(() => {})
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { alive = false; window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [call.company, call.role, onClose, locked])

  const tick = (i: number) => {
    const next = ticked.includes(i) ? ticked.filter(x => x !== i) : [...ticked, i]
    setTicked(next)
    try { localStorage.setItem(storeKey(call.company), JSON.stringify(next)) } catch { /* private mode */ }
  }

  const links = [
    call.jdLink && { href: call.jdLink, label: '📄 Job description' },
    call.jobUrl && { href: call.jobUrl, label: '🔗 Job post' },
    call.interviewerLinkedin && { href: call.interviewerLinkedin, label: "👤 Interviewer's LinkedIn" },
  ].filter(Boolean) as { href: string; label: string }[]

  return (
    <div className="pk-bg" onClick={onClose}>
      <style>{PK_CSS}</style>
      <div className="pk" onClick={e => e.stopPropagation()} role="dialog" aria-label={`Prep kit for ${call.company}`}>
        <button className="pk-x" onClick={onClose} aria-label="Close">×</button>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#A5B8FF' }}>Interview prep kit</div>
        <h2 className="db-serif" style={{ fontSize: 32, margin: '6px 0 4px', lineHeight: 1.1 }}>{call.company}</h2>
        <div className="db-muted" style={{ fontSize: 14 }}>
          {[call.role, call.date && new Date(call.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })].filter(Boolean).join(' · ')}
          {call.offer && <span style={{ color: '#86efac', fontWeight: 700 }}> · Offer 🎉</span>}
        </div>
        {(call.interviewer || call.recruiter) && (
          <div style={{ fontSize: 13.5, marginTop: 8, color: 'rgba(255,255,255,0.75)' }}>
            {call.interviewer && <>Interviewer: <b>{call.interviewer}</b></>}{call.interviewer && call.recruiter && ' · '}
            {call.recruiter && <>Recruiter: <b>{call.recruiter}</b></>}
          </div>
        )}
        {links.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {links.map(l => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="db-btn db-btn-ghost" style={{ padding: '7px 13px', fontSize: 13 }}>{l.label}</a>)}
          </div>
        )}

        {/* AI questions */}
        <div className="pk-block">
          <div className="pk-h">✨ Likely questions for this interview</div>
          {locked ? (
            <div className="pk-lock">
              <div style={{ fontSize: 26 }}>🔒</div>
              <div style={{ fontSize: 15, fontWeight: 800, margin: '6px 0 4px' }}>Unlock AI prep kits</div>
              <div className="db-muted" style={{ fontSize: 13.5, lineHeight: 1.6, maxWidth: 420, margin: '0 auto' }}>
                8 likely questions for {call.company} with hints, built from the JD you paste or upload, plus what to research and what to ask them.
                Included in the ₹299 Career Toolkit and the cohort.
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 14 }}>
                <Link href="/resources/career-toolkit" className="db-btn db-btn-primary">Get the Career Toolkit, ₹299 →</Link>
                <Link href="/cohort" className="db-btn db-btn-ghost">See the cohort</Link>
              </div>
              <div className="db-muted" style={{ fontSize: 12, marginTop: 10 }}>The checklist and prep material below are free.</div>
            </div>
          ) : kit ? (
            <>
              {kit.company_brief && <p style={{ fontSize: 14, lineHeight: 1.65, color: 'rgba(255,255,255,0.8)', margin: '0 0 14px' }}>{kit.company_brief}</p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {kit.questions.map((q, i) => (
                  <button key={i} type="button" className="pk-q" onClick={() => setOpenQ(openQ === i ? null : i)}>
                    <span className="db-tag" style={{ background: 'rgba(255,255,255,0.05)', color: CAT_COLORS[q.category] || '#C7D2FE', flexShrink: 0 }}>{q.category}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 14, fontWeight: 600, lineHeight: 1.5 }}>{q.q}</span>
                      {openQ === i
                        ? <span style={{ display: 'block', fontSize: 13, color: '#A7F3D0', marginTop: 6, lineHeight: 1.55 }}>💡 {q.tip}</span>
                        : <span style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 3 }}>Tap for a hint</span>}
                    </span>
                  </button>
                ))}
              </div>
              {kit.research?.length ? (
                <>
                  <div className="pk-sub">Look these up before the call</div>
                  <ul className="pk-ul">{kit.research.map(r => <li key={r}>{r}</li>)}</ul>
                </>
              ) : null}
              {kit.ask_them?.length ? (
                <>
                  <div className="pk-sub">Questions you can ask them</div>
                  <ul className="pk-ul">{kit.ask_them.map(r => <li key={r}>{r}</li>)}</ul>
                </>
              ) : null}
              {jdOpen ? (
                <div style={{ marginTop: 16 }}>
                  {jdPanel}
                  <button className="db-btn db-btn-primary" style={{ marginTop: 12 }} onClick={() => load({ refresh: true })} disabled={state === 'loading'}>
                    {state === 'loading' ? '⏳ Regenerating (10 sec)…' : hasJd ? '✨ Regenerate with this JD' : '✨ Generate a fresh set'}
                  </button>
                  {state === 'error' && <div style={{ color: '#fca5a5', fontSize: 13, marginTop: 10 }}>{err}</div>}
                </div>
              ) : (
                <button type="button" onClick={() => setJdOpen(true)}
                  style={{ font: 'inherit', background: 'none', border: 'none', color: '#93BBFF', fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: '12px 0 0' }}>
                  {kit.used_jd ? '📄 Used your JD · ↻ Regenerate or change the JD' : '📄 Add the job description and regenerate →'}
                </button>
              )}
            </>
          ) : (
            <div>
              <p className="db-muted" style={{ fontSize: 14, lineHeight: 1.6, margin: '0 0 12px' }}>
                Get 8 likely questions for {call.role ? `a ${call.role} role at ` : ''}{call.company}, with hints on how to answer, what to research and what to ask them.
              </p>
              {jdPanel}
              <button className="db-btn db-btn-primary" style={{ marginTop: 12 }} onClick={() => load()} disabled={state === 'loading'}>
                {state === 'loading' ? '⏳ Preparing your kit (10 sec)…' : '✨ Generate my prep kit'}
              </button>
              {state === 'error' && <div style={{ color: '#fca5a5', fontSize: 13, marginTop: 10 }}>{err}</div>}
            </div>
          )}
        </div>

        {/* Question bank from real debriefs */}
        <div className="pk-block">
          <div className="pk-h">🗂 Asked at {call.company} <span className="db-muted" style={{ fontWeight: 600 }}>· from Beyond Campus students</span></div>
          {bank === null ? (
            <div className="db-muted" style={{ fontSize: 13 }}>Loading…</div>
          ) : bank.length === 0 ? (
            <div className="db-muted" style={{ fontSize: 13.5, lineHeight: 1.6 }}>No one has logged an interview at {call.company} yet. Be the first after yours: it helps everyone who comes next.</div>
          ) : locked ? (
            <div className="db-muted" style={{ fontSize: 13.5, lineHeight: 1.6 }}>
              🔒 {bank.length} real interview{bank.length === 1 ? '' : 's'} at {call.company} logged by students. Unlock them with the Career Toolkit or the cohort.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto' }}>
              {bank.map(d => d && (
                <div key={d.id} className="db-qb">
                  <div className="db-muted" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6 }}>
                    {[d.round, d.role, d.interview_date && new Date(`${d.interview_date}T12:00:00+05:30`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
                      d.difficulty && ['', 'Easy', 'Fair', 'Medium', 'Tough', 'Brutal'][d.difficulty]].filter(Boolean).join(' · ')}
                  </div>
                  <ul className="pk-ul" style={{ fontSize: 13.5 }}>{d.questions.map(q => <li key={q}>{q}</li>)}</ul>
                  {d.tips && <div style={{ fontSize: 13, color: '#A7F3D0', marginTop: 6, lineHeight: 1.55 }}>💡 {d.tips}</div>}
                </div>
              ))}
            </div>
          )}
          <button type="button" className="db-btn db-btn-ghost" style={{ marginTop: 12, padding: '8px 14px', fontSize: 13 }} onClick={() => onLog(call)}>
            📝 Had this interview? Log what they asked
          </button>
        </div>

        {/* Checklist */}
        <div className="pk-block">
          <div className="pk-h">✅ Prep checklist <span className="db-muted" style={{ fontWeight: 600 }}>· {ticked.length}/{CHECKLIST.length}</span></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {CHECKLIST.map((c, i) => {
              const on = ticked.includes(i)
              return (
                <button key={c} type="button" className="pk-q" onClick={() => tick(i)} style={on ? { background: 'rgba(16,185,129,0.07)', borderColor: 'rgba(16,185,129,0.25)' } : undefined}>
                  <span className="pk-box" style={on ? { background: '#10b981', border: 'none' } : undefined}>{on ? '✓' : ''}</span>
                  <span style={{ fontSize: 14, lineHeight: 1.5, color: on ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.88)', textDecoration: on ? 'line-through' : 'none' }}>{c}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Resources */}
        <div className="pk-block">
          <div className="pk-h">📚 Prep material for this role</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {matchedResources(call.role || '').map(r => (
              <Link key={r.href} href={r.href} className="db-btn db-btn-ghost" style={{ padding: '8px 13px', fontSize: 13 }}>{r.label}</Link>
            ))}
          </div>
        </div>

        <div className="pk-cta">
          {member ? (
            <>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Practise it live before the real thing</div>
              <Link href="/sessions" className="db-btn db-btn-primary">🎤 Book a mock interview →</Link>
            </>
          ) : (
            <>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Want a mock interview with a mentor?</div>
              <Link href="/cohort" className="db-btn db-btn-primary">See the cohort →</Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const PK_CSS = `
  .pk-bg { position:fixed; inset:0; z-index:100; background:rgba(5,5,10,0.72); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
    display:flex; justify-content:center; align-items:flex-start; padding:40px 16px; overflow-y:auto; }
  .pk { position:relative; width:100%; max-width:640px; background:#12131c; border:1px solid rgba(123,140,255,0.3); border-radius:24px; padding:28px;
    box-shadow:0 30px 80px -20px rgba(79,124,255,0.35); color:white; font-family:var(--font-dm-sans), 'DM Sans', sans-serif; }
  .pk-x { position:absolute; top:14px; right:16px; width:34px; height:34px; border-radius:50%; border:1px solid rgba(255,255,255,0.1);
    background:rgba(255,255,255,0.04); color:rgba(255,255,255,0.7); font-size:20px; line-height:1; cursor:pointer; }
  .pk-block { margin-top:22px; padding-top:20px; border-top:1px solid rgba(255,255,255,0.07); }
  .pk-h { font-size:15px; font-weight:800; margin-bottom:12px; }
  .pk-sub { font-size:12px; font-weight:700; letter-spacing:1.2px; text-transform:uppercase; color:rgba(255,255,255,0.45); margin:18px 0 8px; }
  .pk-ul { margin:0; padding-left:20px; list-style:disc; font-size:14px; line-height:1.75; color:rgba(255,255,255,0.82); }
  .pk-q { display:flex; align-items:flex-start; gap:10px; width:100%; text-align:left; padding:10px 12px; border-radius:12px; font:inherit; color:white; cursor:pointer;
    background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.07); }
  .pk-box { width:20px; height:20px; border-radius:6px; flex-shrink:0; margin-top:1px; display:flex; align-items:center; justify-content:center;
    font-size:12px; font-weight:900; color:#04120c; border:2px solid rgba(255,255,255,0.25); }
  .pk-lock { text-align:center; padding:22px 16px; border-radius:16px; background:linear-gradient(135deg, rgba(79,124,255,0.12), rgba(123,97,255,0.08)); border:1px solid rgba(123,140,255,0.3); }
  .pk-jd { padding:14px; border-radius:14px; background:rgba(255,255,255,0.025); border:1px dashed rgba(123,140,255,0.35); }
  .pk-ta { width:100%; margin-top:8px; padding:10px 12px; border-radius:10px; background:rgba(0,0,0,0.25); border:1px solid rgba(255,255,255,0.12);
    color:white; font:inherit; font-size:13.5px; line-height:1.5; resize:vertical; outline:none; box-sizing:border-box; }
  .pk-ta:focus { border-color:rgba(123,140,255,0.7); }
  .pk-ta::placeholder { color:rgba(255,255,255,0.3); }
  .pk-cta { margin-top:22px; padding:16px 18px; border-radius:16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;
    background:linear-gradient(135deg, rgba(79,124,255,0.14), rgba(123,97,255,0.08)); border:1px solid rgba(123,140,255,0.3); }
  @media (max-width:560px) { .pk { padding:22px 18px; } .pk-bg { padding:16px 10px; } }
`
