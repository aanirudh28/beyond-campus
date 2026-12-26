'use client'

import { useState } from 'react'
import { COURSES, HIRING, SECTIONS, ROUNDS, YES_NO, RESULTS } from '@/lib/apti-reports'

const CSS = `
  .rf label, .rf legend { display:block; font-weight:700; font-size:16px; margin-bottom:8px; padding:0; }
  .rf fieldset { border:none; padding:0; margin:0; min-width:0; }
  .rf small { font-weight:400; font-size:14.5px; color:#57534B; }
  .rf input:not([type=radio]):not([type=checkbox]), .rf select, .rf textarea { width:100%; font:inherit; font-size:16px; color:#121212; background:#FFFFFF; border:1.5px solid #D6CFBF; border-radius:12px; padding:12px 14px; min-height:48px; }
  .rf input:focus-visible, .rf select:focus-visible, .rf textarea:focus-visible, .rf-chip:focus-within { outline:3px solid #B9C7FF; outline-offset:1px; }
  .rf-two { display:grid; gap:24px 16px; }
  .rf-chips { display:flex; flex-wrap:wrap; gap:8px; }
  .rf .rf-chip { position:relative; display:inline-flex; align-items:center; min-height:44px; padding:8px 16px; margin:0; border:1.5px solid #D6CFBF; border-radius:100px; background:#FFFFFF; font-weight:600; font-size:15px; cursor:pointer; }
  .rf .rf-chip:has(input:checked) { background:#DCE4FF; border-color:#2B50E8; color:#1D3AB5; }
  .rf-chip input { position:absolute; opacity:0; width:100%; height:100%; left:0; top:0; margin:0; cursor:pointer; }
  .rf-sec { display:grid; grid-template-columns:minmax(0,1fr) 92px 92px; gap:8px; align-items:center; margin-top:10px; font-size:15px; }
  @media (min-width:600px) { .rf-two { grid-template-columns:1fr 1fr; } }
`

function Chips({ legend, hint, name, options, value, onChange, many }: {
  legend: string; hint?: string; name: string; options: readonly string[]; value: string[]; onChange: (v: string[]) => void; many?: boolean
}) {
  return (
    <fieldset>
      <legend>{legend} {hint && <small>{hint}</small>}</legend>
      <div className="rf-chips">
        {options.map((o) => (
          <label key={o} className="rf-chip">
            <input
              type={many ? 'checkbox' : 'radio'} name={name} checked={value.includes(o)}
              onChange={() => onChange(many ? (value.includes(o) ? value.filter((x) => x !== o) : [...value, o]) : [o])}
            />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const lastMonths = () => {
  const d = new Date()
  return Array.from({ length: 24 }, (_, i) => {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1)
    return { value: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`, label: `${MONTHS[m.getMonth()]} ${m.getFullYear()}` }
  })
}

const BLANK = { role: '', month: '', college: '', platform: '', minutes: '', notes: '', website: '' }

export default function ReportForm({ company: first, companies }: { company: string; companies: string[] }) {
  const [company, setCompany] = useState(first)
  const [f, setF] = useState(BLANK)
  const [pick, setPick] = useState<Record<string, string[]>>({})
  const [size, setSize] = useState<Record<string, { questions: string; minutes: string }>>({})
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState('')
  const [months] = useState(lastMonths)

  const set = (k: keyof typeof BLANK) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const chips = (name: string) => ({ name, value: pick[name] ?? [], onChange: (v: string[]) => setPick((p) => ({ ...p, [name]: v })) })
  const one = (name: string) => pick[name]?.[0] ?? ''
  const chosen = SECTIONS.filter((s) => pick.sections?.includes(s))

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (state === 'busy') return
    setState('busy')
    setError('')
    try {
      const res = await fetch('/api/apti/test-report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...f, company, course: one('course'), hiring: one('hiring'), negative: one('negative'), calculator: one('calculator'),
          goBack: one('goBack'), result: one('result'), rounds: pick.rounds ?? [], sections: chosen.map((name) => ({ name, ...size[name] })),
        }),
      })
      const d = await res.json().catch(() => ({}))
      if (res.ok) { setState('done'); window.scrollTo({ top: 0 }); return }
      setError(d.error || 'Could not send that. Try again.')
    } catch {
      setError('No connection. Your answers are still here, so try again.')
    }
    setState('idle')
  }

  if (state === 'done') {
    return (
      <div role="status" style={{ background: '#DDF3E6', borderRadius: 20, padding: 28 }}>
        <h2 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 26, marginBottom: 8 }}>Thank you. That helps.</h2>
        <p style={{ fontSize: 16, lineHeight: 1.6, marginBottom: 18 }}>We compare reports before we change anything on the site. Know a classmate who sat a test? Send them this page.</p>
        <button className="bc-btn bc-btn-primary" onClick={() => { setCompany(''); setF(BLANK); setPick({}); setSize({}); setState('idle') }}>Report another test</button>
      </div>
    )
  }

  return (
    <form className="rf" onSubmit={send} style={{ display: 'grid', gap: 28 }}>
      <style>{CSS}</style>
      <div className="rf-two">
        <div>
          <label htmlFor="rf-company">Company</label>
          <input id="rf-company" list="rf-companies" required maxLength={80} value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="off" />
          <datalist id="rf-companies">{companies.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div>
          <label htmlFor="rf-role">Role <small>(if you know it)</small></label>
          <input id="rf-role" maxLength={80} placeholder="Tax analyst, audit, sales" value={f.role} onChange={set('role')} autoComplete="off" />
        </div>
      </div>
      <Chips legend="Your course" options={COURSES} {...chips('course')} />
      <Chips legend="How were you hired?" options={HIRING} {...chips('hiring')} />
      <div className="rf-two">
        <div>
          <label htmlFor="rf-month">When was the test?</label>
          <select id="rf-month" required value={f.month} onChange={set('month')}>
            <option value="">Pick a month</option>
            {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="rf-college">College <small>(optional, not published)</small></label>
          <input id="rf-college" maxLength={100} value={f.college} onChange={set('college')} autoComplete="off" />
        </div>
      </div>
      <div>
        <Chips many legend="What was in the test?" hint="(pick all)" options={SECTIONS} {...chips('sections')} />
        {chosen.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <p style={{ fontSize: 15, color: '#57534B', lineHeight: 1.5 }}>Roughly how many questions and minutes in each? Leave blank if you do not remember.</p>
            {chosen.map((s) => (
              <div key={s} className="rf-sec">
                <span>{s}</span>
                {(['questions', 'minutes'] as const).map((k) => (
                  <input
                    key={k} inputMode="numeric" maxLength={3} placeholder={k === 'questions' ? 'Qs' : 'Min'} aria-label={`${s}, ${k}`} value={size[s]?.[k] ?? ''}
                    onChange={(e) => setSize((z) => ({ ...z, [s]: { ...(z[s] ?? { questions: '', minutes: '' }), [k]: e.target.value.replace(/\D/g, '') } }))}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="rf-two">
        <div>
          <label htmlFor="rf-minutes">Total time <small>(minutes)</small></label>
          <input id="rf-minutes" inputMode="numeric" maxLength={3} value={f.minutes} onChange={(e) => setF({ ...f, minutes: e.target.value.replace(/\D/g, '') })} />
        </div>
        <div>
          <label htmlFor="rf-platform">Test website or app <small>(if you saw it)</small></label>
          <input id="rf-platform" maxLength={60} placeholder="AMCAT, Mettl, SHL, HirePro" value={f.platform} onChange={set('platform')} autoComplete="off" />
        </div>
      </div>
      <Chips legend="Did wrong answers lose marks?" options={YES_NO} {...chips('negative')} />
      <Chips legend="Was a calculator allowed?" options={YES_NO} {...chips('calculator')} />
      <Chips legend="Could you go back to earlier questions?" options={YES_NO} {...chips('goBack')} />
      <Chips many legend="What came after the test?" hint="(pick all)" options={ROUNDS} {...chips('rounds')} />
      <Chips legend="How did the test go?" options={RESULTS} {...chips('result')} />
      <div>
        <label htmlFor="rf-notes">What surprised you? <small>(optional)</small></label>
        <textarea id="rf-notes" rows={4} maxLength={1000} value={f.notes} onChange={set('notes')} />
        <p style={{ fontSize: 14.5, color: '#57534B', lineHeight: 1.5, marginTop: 8 }}>
          Topics and difficulty are perfect. Please do not copy out actual questions, because most companies ask you to keep those private.
        </p>
      </div>
      <div aria-hidden="true" style={{ position: 'absolute', left: -9999 }}>
        <input tabIndex={-1} autoComplete="off" name="website" value={f.website} onChange={set('website')} />
      </div>
      <div>
        {error && <p role="alert" style={{ color: '#B3261E', fontWeight: 600, marginBottom: 12 }}>{error}</p>}
        <button type="submit" disabled={state === 'busy'} className="bc-btn bc-btn-primary bc-btn-lg">{state === 'busy' ? 'Sending' : 'Send report'}</button>
      </div>
    </form>
  )
}
