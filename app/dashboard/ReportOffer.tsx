'use client'

import { useEffect, useState } from 'react'

export type Placement = {
  id: string
  company: string
  role: string | null
  ctc_lpa: number | null
  quote: string | null
  show_publicly: boolean
  approved: boolean
  created_at: string
  referrals_open?: boolean
  help_note?: string | null
  linkedin?: string | null
}

/** "I got an offer!" form → /api/placements. */
export default function ReportOffer({ initialCompany, initialRole, onClose, onSaved }: {
  initialCompany?: string; initialRole?: string | null; onClose: () => void; onSaved: (p: Placement) => void
}) {
  const [company, setCompany] = useState(initialCompany || '')
  const [role, setRole] = useState(initialRole || '')
  const [ctc, setCtc] = useState('')
  const [quote, setQuote] = useState('')
  const [pub, setPub] = useState(true)
  const [help, setHelp] = useState(true)
  const [linkedin, setLinkedin] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!company.trim()) { setErr('Which company is the offer from?'); return }
    setBusy(true); setErr('')
    try {
      const r = await fetch('/api/placements', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company, role, ctcLpa: ctc ? Number(ctc) : null, quote, showPublicly: pub, referralsOpen: help, linkedin }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Could not save')
      onSaved(j.placement)
      setDone(true)
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not save')
    } finally { setBusy(false) }
  }

  return (
    <div className="pk-bg" onClick={onClose}>
      <style>{RO_CSS}</style>
      <div className="ro" onClick={e => e.stopPropagation()} role="dialog" aria-label="Report an offer">
        <button className="pk-x" onClick={onClose} aria-label="Close">×</button>
        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0 6px' }}>
            <div style={{ fontSize: 56, lineHeight: 1 }}>🎉</div>
            <h2 className="db-serif" style={{ fontSize: 34, margin: '14px 0 8px' }}>Congratulations!</h2>
            <p className="db-muted" style={{ fontSize: 15, lineHeight: 1.7, maxWidth: 400, margin: '0 auto 20px' }}>
              {company} is lucky to have you. We&apos;ve let the Beyond Campus team know. Expect a message from us soon.
            </p>
            <button className="db-btn db-btn-primary" onClick={onClose}>Back to my dashboard</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#86efac' }}>You did it</div>
            <h2 className="db-serif" style={{ fontSize: 32, margin: '6px 0 6px', lineHeight: 1.1 }}>Tell us about your offer 🎉</h2>
            <p className="db-muted" style={{ fontSize: 14, margin: '0 0 18px', lineHeight: 1.6 }}>Got more than one? Report each of them.</p>

            <label className="ro-l" htmlFor="ro-co">Company *</label>
            <input id="ro-co" className="db-in ro-in" value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Deloitte" maxLength={120} autoFocus />
            <div className="ro-two">
              <div>
                <label className="ro-l" htmlFor="ro-role">Role</label>
                <input id="ro-role" className="db-in ro-in" value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Business Analyst" maxLength={120} />
              </div>
              <div>
                <label className="ro-l" htmlFor="ro-ctc">CTC (₹ LPA)</label>
                <input id="ro-ctc" className="db-in ro-in" type="number" inputMode="decimal" min={0} step={0.1} value={ctc} onChange={e => setCtc(e.target.value)} placeholder="e.g. 8.5" />
              </div>
            </div>
            <label className="ro-l" htmlFor="ro-q">A line about your journey <span className="db-muted" style={{ fontWeight: 500 }}>(optional)</span></label>
            <textarea id="ro-q" className="pk-ta ro-in" rows={3} value={quote} onChange={e => setQuote(e.target.value)} maxLength={600}
              placeholder="What made the difference? It could inspire the next batch." />

            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, cursor: 'pointer', fontSize: 13.5, lineHeight: 1.55, color: 'rgba(255,255,255,0.8)' }}>
              <input type="checkbox" checked={pub} onChange={e => setPub(e.target.checked)} style={{ marginTop: 3, accentColor: '#4F7CFF' }} />
              <span>Feature me on the Beyond Campus results wall (name, company and role; never your CTC). We review every entry first.</span>
            </label>

            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 10, cursor: 'pointer', fontSize: 13.5, lineHeight: 1.55, color: 'rgba(255,255,255,0.8)' }}>
              <input type="checkbox" checked={help} onChange={e => setHelp(e.target.checked)} style={{ marginTop: 3, accentColor: '#4F7CFF' }} />
              <span>I&apos;m open to helping juniors from the cohort (referrals or a quick chat). Your email stays private until you accept a request.</span>
            </label>
            {help && (
              <input className="db-in ro-in" style={{ marginTop: 8 }} value={linkedin} onChange={e => setLinkedin(e.target.value)} placeholder="Your LinkedIn URL (optional)" maxLength={300} />
            )}

            {err && <div style={{ color: '#fca5a5', fontSize: 13, marginTop: 12 }}>{err}</div>}
            <button type="submit" className="db-btn db-btn-primary" disabled={busy} style={{ marginTop: 18, width: '100%', padding: '13px 18px', fontSize: 15 }}>
              {busy ? 'Saving…' : 'Share my offer 🎉'}
            </button>
            <div className="db-muted" style={{ fontSize: 12, marginTop: 10, textAlign: 'center' }}>Your CTC stays private to you and the Beyond Campus team.</div>
          </form>
        )}
      </div>
    </div>
  )
}

const RO_CSS = `
  .pk-bg { position:fixed; inset:0; z-index:100; background:rgba(5,5,10,0.72); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
    display:flex; justify-content:center; align-items:flex-start; padding:40px 16px; overflow-y:auto; }
  .pk-x { position:absolute; top:14px; right:16px; width:34px; height:34px; border-radius:50%; border:1px solid rgba(255,255,255,0.1);
    background:rgba(255,255,255,0.04); color:rgba(255,255,255,0.7); font-size:20px; line-height:1; cursor:pointer; }
  .ro { position:relative; width:100%; max-width:520px; background:#12131c; border:1px solid rgba(34,197,94,0.35); border-radius:24px; padding:28px;
    box-shadow:0 30px 80px -20px rgba(34,197,94,0.3); color:white; font-family:var(--font-dm-sans), 'DM Sans', sans-serif; }
  .ro-l { display:block; font-size:13px; font-weight:700; margin:12px 0 6px; color:rgba(255,255,255,0.85); }
  .ro-in { width:100%; box-sizing:border-box; }
  .ro-two { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .pk-ta { width:100%; padding:10px 12px; border-radius:10px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12);
    color:white; font:inherit; font-size:14px; line-height:1.5; resize:vertical; outline:none; }
  .pk-ta::placeholder { color:rgba(255,255,255,0.3); }
  @media (max-width:560px) { .ro { padding:22px 18px; } .pk-bg { padding:16px 10px; } .ro-two { grid-template-columns:1fr; gap:0; } }
`
