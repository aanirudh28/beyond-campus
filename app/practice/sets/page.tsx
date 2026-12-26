'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { COLORS, AptiStyles } from '@/app/components/apti/ui'
import AptiNav from '@/app/components/apti/Nav'
import { startSession, type Overview, type SetOverview } from '@/app/components/apti/practice'

const CSS = `
  .ds-wrap { max-width:1040px; margin:0 auto; padding:32px 20px 130px; }
  .ds-today { display:grid; gap:14px; margin-bottom:36px; }
  .ds-card { border-radius:20px; padding:22px; border:none; font:inherit; text-align:left; cursor:pointer; display:flex; flex-direction:column; gap:6px; min-height:170px; transition:transform .15s; }
  .ds-card:hover:not(:disabled) { transform:translateY(-2px); }
  .ds-row { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:16px; align-items:center; width:100%; background:none; border:none; border-bottom:1px solid #E6E0D3; padding:15px 4px; font:inherit; text-align:left; cursor:pointer; }
  .ds-row:hover:not(:disabled) strong { color:#2B50E8; }
  .ds-filter { background:#FFFFFF; border:1.5px solid #E6E0D3; border-radius:100px; padding:9px 16px; font:inherit; font-size:14.5px; font-weight:600; cursor:pointer; min-height:42px; }
  .ds-filter[aria-pressed=true] { background:#121212; border-color:#121212; color:#fff !important; }
  @media (min-width:760px) { .ds-today { grid-template-columns:1fr 1fr; } }
`
const FILTERS = [['all', 'All'], ['data', 'Tables, charts and cases'], ['passage', 'Reading passages']] as const

function status(s: SetOverview): string {
  if (s.open) return 'Continue →'
  return s.best === null ? 'Start →' : `Best ${s.best} of ${s.count}`
}

export default function SetsPage() {
  const [data, setData] = useState<Overview | null>(null)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    fetch('/api/apti/topics')
      .then((r) => {
        if (r.status === 401) { router.push('/login?next=/practice/sets'); return null }
        if (!r.ok) throw new Error('load failed')
        return r.json()
      })
      .then((d: Overview | null) => { if (d && !cancelled) setData(d) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const go = async (group: string) => {
    if (busy) return
    setBusy(true)
    setError(null)
    const r = await startSession({ kind: 'set', group })
    if ('setId' in r) { router.push(`/practice/set/${r.setId}`); return }
    setError(r.error)
    setBusy(false)
  }

  const today = data ? data.today.flatMap((g) => data.sets.filter((s) => s.group === g)) : []
  const list = (data?.sets ?? []).filter((s) => filter === 'all' || s.kind === filter)

  return (
    <main style={{ minHeight: '100vh' }}>
      <AptiStyles />
      <style>{CSS}</style>
      <div className="ds-wrap">
        <header style={{ marginBottom: 26 }}>
          <h1 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 'clamp(34px, 6vw, 46px)', lineHeight: 1.05, marginBottom: 10 }}>Data sets and passages</h1>
          <p style={{ color: COLORS.muted, fontSize: 16.5, lineHeight: 1.55, maxWidth: 620 }}>
            Several questions on one chart, table or passage, the way real tests ask them.
          </p>
        </header>
        {error && <p role="alert" style={{ color: COLORS.wrong, marginBottom: 16 }}>{error}</p>}
        {failed && <p style={{ color: COLORS.muted, padding: '40px 0' }}>We could not load the sets. Refresh the page to try again.</p>}
        {!data && !failed && <p role="status" style={{ color: COLORS.muted, padding: '40px 0' }}>Loading sets…</p>}
        {data && data.sets.length === 0 && (
          <p style={{ color: COLORS.muted, padding: '30px 0', lineHeight: 1.6 }}>New sets are on their way. Until then, practise charts and passages from the Topics page.</p>
        )}

        {today.length > 0 && (
          <>
            <h2 style={{ fontSize: 21, fontWeight: 800, fontFamily: 'var(--display)', marginBottom: 14 }}>Today&rsquo;s picks</h2>
            <div className="ds-today">
              {today.map((s) => (
                <button key={s.group} className="ds-card" disabled={busy} onClick={() => go(s.group)}
                  style={{ background: s.kind === 'data' ? '#DCE4FF' : '#FFE2D1' }}>
                  <span style={{ fontSize: 14.5 }}>{s.kind === 'data' ? s.topic : 'Reading passage'}</span>
                  <strong style={{ fontFamily: 'var(--display)', fontSize: 23, lineHeight: 1.15, letterSpacing: -0.6 }}>{s.title}</strong>
                  <span style={{ fontSize: 14.5, color: '#3D3A34' }}>{s.count} questions, about {s.minutes} minutes</span>
                  <span style={{ marginTop: 'auto', paddingTop: 12, fontWeight: 700, fontSize: 15.5 }}>{status(s)}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {data && data.sets.length > 0 && (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              {FILTERS.map(([k, label]) => (
                <button key={k} className="ds-filter" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
              ))}
            </div>
            {list.map((s) => (
              <button key={s.group} className="ds-row" disabled={busy} onClick={() => go(s.group)}>
                <span>
                  <strong style={{ fontSize: 16.5 }}>{s.title}</strong>
                  <span style={{ display: 'block', fontSize: 14, color: COLORS.muted, marginTop: 3 }}>
                    {s.kind === 'data' ? s.topic : 'Reading passage'}, {s.count} questions, about {s.minutes} min
                  </span>
                </span>
                <span style={{ fontSize: 14.5, fontWeight: 700, whiteSpace: 'nowrap', color: s.best !== null && !s.open ? COLORS.correct : COLORS.blue }}>{status(s)}</span>
              </button>
            ))}
          </>
        )}
      </div>
      <AptiNav active="sets" />
    </main>
  )
}
