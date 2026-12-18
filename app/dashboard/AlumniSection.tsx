'use client'

// Not shown on the dashboard for now (no alumni registered yet, Dec 2026). Re-add <AlumniSection /> and an
// { id: 'alumni' } NAV entry in app/dashboard/page.tsx once placed students opt in to helping juniors.
// Its colours are still the old dark theme: run it through the light brand before re-enabling.

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { EmptyNote, SectionHead } from './parts'

type Alum = { id: string; name: string; company: string; role: string | null; note: string | null; linkedin: string | null; since: string; myRequest: 'pending' | 'accepted' | 'declined' | null }
type Incoming = { id: string; requester_name: string | null; requester_email: string | null; message: string; resume_link: string | null; status: 'pending' | 'accepted' | 'declined'; created_at: string; company: string | null }
type Data = { member: boolean; alumni: Alum[]; companies: string[]; count: number; incoming: Incoming[] }

const initials = (n: string) => n.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase()

/** Dashboard section: alumni who help juniors (cohort only) + intro requests sent to me as an alum. */
export default function AlumniSection({ defaultResume }: { defaultResume?: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [q, setQ] = useState('')
  const [asking, setAsking] = useState<Alum | null>(null)
  const [msg, setMsg] = useState('')
  const [resume, setResume] = useState(defaultResume || '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let alive = true
    fetch('/api/alumni', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => { if (alive && j) setData(j) }).catch(() => {})
    return () => { alive = false }
  }, [reload])

  const send = async () => {
    if (!asking) return
    setBusy(true); setErr('')
    try {
      const r = await fetch('/api/alumni', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'request', placementId: asking.id, message: msg, resumeLink: resume }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Could not send')
      setAsking(null); setMsg(''); setReload(n => n + 1)
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not send') } finally { setBusy(false) }
  }

  const respond = async (id: string, accept: boolean) => {
    setBusy(true)
    try {
      await fetch('/api/alumni', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'respond', requestId: id, accept }) })
      setReload(n => n + 1)
    } finally { setBusy(false) }
  }

  if (!data) return null
  const pendingIn = data.incoming.filter(r => r.status === 'pending')
  const needle = q.trim().toLowerCase()
  const shown = data.alumni.filter(a => !needle || `${a.company} ${a.role || ''} ${a.name}`.toLowerCase().includes(needle))

  return (
    <section id="alumni" className="db-section">
      <SectionHead label="Alumni" title="Alumni" mark="network."
        sub={data.member ? 'Seniors placed through Beyond Campus who are happy to help with referrals and advice.' : 'Referrals and advice from students placed through Beyond Campus.'} />

      {data.incoming.length > 0 && (
        <div className="db-card" style={{ marginBottom: 12, borderColor: pendingIn.length ? 'rgba(34,197,94,0.4)' : undefined }}>
          <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>📬 Requests for you{pendingIn.length ? ` (${pendingIn.length} new)` : ''}</div>
          <div className="db-muted" style={{ fontSize: 13, marginBottom: 8 }}>Juniors from the cohort asking for your help. Your email is only shared if you accept.</div>
          {data.incoming.map(r => (
            <div key={r.id} className="db-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{r.requester_name || 'A cohort student'}{r.company ? <span className="db-muted" style={{ fontWeight: 500 }}> · re {r.company}</span> : null}</div>
                <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.78)', lineHeight: 1.6, marginTop: 4, whiteSpace: 'pre-wrap' }}>{r.message}</div>
                <div style={{ fontSize: 12.5, marginTop: 6, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {r.resume_link && <a href={r.resume_link} target="_blank" rel="noopener noreferrer" style={{ color: '#93BBFF' }}>Resume →</a>}
                  {r.requester_email && <a href={`mailto:${r.requester_email}`} style={{ color: '#93BBFF' }}>{r.requester_email}</a>}
                </div>
              </div>
              {r.status === 'pending' ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="db-btn db-btn-primary" style={{ padding: '8px 14px', fontSize: 13 }} disabled={busy} onClick={() => respond(r.id, true)}>Accept & connect</button>
                  <button className="db-btn db-btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }} disabled={busy} onClick={() => respond(r.id, false)}>Not now</button>
                </div>
              ) : (
                <span className="db-tag" style={r.status === 'accepted' ? { background: 'rgba(34,197,94,0.15)', color: '#86efac' } : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.5)' }}>
                  {r.status === 'accepted' ? '✓ Connected' : 'Declined'}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {data.member ? (
        <div className="db-card">
          {data.alumni.length > 0 && (
            <input className="db-in" style={{ width: '100%', marginBottom: 12 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Search by company or role, e.g. Deloitte, analyst…" />
          )}
          {shown.length ? (
            <div className="db-alumni">
              {shown.map(a => (
                <div key={a.id} className="db-alum">
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14,
                      background: 'linear-gradient(135deg,#4F7CFF,#7B61FF)' }}>{initials(a.name)}</div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5 }}>{a.name}</div>
                      <div style={{ fontSize: 13, color: '#86efac', fontWeight: 600 }}>{a.company}{a.role ? <span className="db-muted" style={{ fontWeight: 500 }}> · {a.role}</span> : null}</div>
                    </div>
                  </div>
                  {a.note && <div className="db-muted" style={{ fontSize: 13, lineHeight: 1.55, marginTop: 10 }}>&ldquo;{a.note}&rdquo;</div>}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
                    {a.myRequest === 'accepted' ? <span className="db-tag" style={{ background: 'rgba(34,197,94,0.15)', color: '#86efac' }}>✓ Connected: check your email</span>
                      : a.myRequest === 'pending' ? <span className="db-tag" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.65)' }}>⏳ Request sent</span>
                        : a.myRequest === 'declined' ? <span className="db-tag" style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.45)' }}>Not available right now</span>
                          : <button className="db-btn db-btn-ghost" style={{ padding: '7px 13px', fontSize: 13 }} onClick={() => { setAsking(a); setErr('') }}>Request an intro →</button>}
                    {a.linkedin && <a href={a.linkedin} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12.5, color: '#93BBFF' }}>LinkedIn</a>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyNote>
              {data.alumni.length ? 'No alumni match that search.' : 'As cohort students get placed and opt in to help, they’ll show up here, so you can ask for referrals at their companies.'}
            </EmptyNote>
          )}
        </div>
      ) : (
        <div className="db-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap',
          background: 'linear-gradient(135deg, rgba(79,124,255,0.1), rgba(123,97,255,0.06))', borderColor: 'rgba(123,140,255,0.3)' }}>
          <div style={{ flex: '1 1 300px' }}>
            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>🔒 Get referred by seniors who made it</div>
            <div className="db-muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
              {data.count ? `${data.count} placed alumni${data.companies.length ? ` at ${data.companies.slice(0, 4).join(', ')}${data.companies.length > 4 ? ' and more' : ''}` : ''} help cohort students with referrals.` : 'Placed alumni help cohort students with referrals and advice.'}
            </div>
          </div>
          <Link href="/cohort" className="db-btn db-btn-primary">See the cohort →</Link>
        </div>
      )}

      {asking && (
        <div className="pk-bg" onClick={() => !busy && setAsking(null)}>
          <div className="db-card" onClick={e => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: 520, background: '#12131c', borderColor: 'rgba(123,140,255,0.35)', padding: 26 }}>
            <button className="pk-x" onClick={() => setAsking(null)} aria-label="Close">×</button>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, textTransform: 'uppercase', color: '#A5B8FF' }}>Request an intro</div>
            <h3 className="db-serif" style={{ fontSize: 26, margin: '6px 0 4px' }}>{asking.name}</h3>
            <div style={{ fontSize: 13.5, color: '#86efac', marginBottom: 14 }}>{asking.company}{asking.role ? ` · ${asking.role}` : ''}</div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Your note *</label>
            <textarea className="db-in" rows={5} style={{ width: '100%', resize: 'vertical', lineHeight: 1.55 }} value={msg} onChange={e => setMsg(e.target.value)} maxLength={1200}
              placeholder={`Hi ${asking.name.split(' ')[0]}, I'm a final-year BBA student in the Beyond Campus cohort targeting analyst roles at ${asking.company}. Would you be open to referring me, or sharing what the interviews are like?`} />
            <div className="db-muted" style={{ fontSize: 12, marginTop: 4 }}>Who you are, the exact role you want, and how they can help. Keep it short.</div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, margin: '12px 0 6px' }}>Resume link</label>
            <input className="db-in" style={{ width: '100%' }} value={resume} onChange={e => setResume(e.target.value)} placeholder="Google Drive link" />
            {err && <div style={{ color: '#fca5a5', fontSize: 13, marginTop: 10 }}>{err}</div>}
            <button className="db-btn db-btn-primary" style={{ marginTop: 16, width: '100%' }} disabled={busy || msg.trim().length < 30} onClick={send}>
              {busy ? 'Sending…' : 'Send request'}
            </button>
            <div className="db-muted" style={{ fontSize: 12, marginTop: 8, textAlign: 'center' }}>They get an email and can accept or decline. You can have 3 requests waiting at a time.</div>
          </div>
        </div>
      )}
    </section>
  )
}
