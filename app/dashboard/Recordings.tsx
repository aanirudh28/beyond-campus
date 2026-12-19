'use client'

import { useEffect, useState } from 'react'
import { fileLabel, loomEmbed, type Recording } from '@/lib/recordings'

const SEEN_KEY = 'bc-recordings-watched'

function fmtDate(d: string | null) {
  if (!d) return null
  return new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/** Dashboard: the cohort's group-session recordings, playable inline, with a watched tick per video. */
export default function Recordings({ list }: { list: Recording[] }) {
  const [playing, setPlaying] = useState<string | null>(null)
  const [seen, setSeen] = useState<string[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SEEN_KEY)
      if (raw) {
        const ids = JSON.parse(raw)
        // read once after mount (localStorage is not available during server render)
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (Array.isArray(ids)) setSeen(ids)
      }
    } catch { /* ignore */ }
  }, [])

  const markSeen = (id: string) => setSeen(s => {
    if (s.includes(id)) return s
    const next = [...s, id]
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)) } catch { /* ignore */ }
    return next
  })

  const multiCohort = new Set(list.map(r => r.cohort.toLowerCase().replace(/\s/g, ''))).size > 1
  const watched = list.filter(r => seen.includes(r.id)).length
  const current = list.find(r => r.id === playing)
  const embed = current ? loomEmbed(current.url) : null

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <span className={`db-tag ${watched === list.length ? 'db-tag-green' : 'db-tag-blue'}`}>
          {watched === list.length ? '✓ All caught up' : `${watched}/${list.length} watched`}
        </span>
        <span className="db-muted" style={{ fontSize: 14 }}>Missed a session or want a refresher? Every class is here.</span>
      </div>

      {current && embed && (
        <div className="db-card" style={{ padding: 12, marginBottom: 16 }}>
          <div style={{ position: 'relative', paddingTop: '56.25%', borderRadius: 14, overflow: 'hidden', background: '#000' }}>
            <iframe src={embed} title={current.title} allow="fullscreen; autoplay" allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 700 }}>{current.title}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <a href={current.url} target="_blank" rel="noopener noreferrer" className="db-btn db-btn-ghost" style={{ padding: '8px 14px', fontSize: 14 }}>Open in Loom ↗</a>
              <button className="db-btn db-btn-ghost" style={{ padding: '8px 14px', fontSize: 14 }} onClick={() => setPlaying(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
        {list.map((r, i) => {
          const done = seen.includes(r.id)
          const inline = !!loomEmbed(r.url)
          const on = playing === r.id
          return (
            <div key={r.id} className="db-card" style={{ display: 'flex', flexDirection: 'column', gap: 10, ...(on ? { borderColor: 'var(--brand)' } : {}) }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="db-k">Session {i + 1}{fmtDate(r.recorded_on) ? ` · ${fmtDate(r.recorded_on)}` : ''}{multiCohort ? ` · ${r.cohort}` : ''}</span>
                {done && <span className="db-tag db-tag-green">✓ Watched</span>}
              </div>
              <div className="db-serif" style={{ fontSize: 22, lineHeight: 1.1 }}>{r.title}</div>
              {(r.materials || []).filter(m => m.url).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(r.materials || []).filter(m => m.url).map(m => {
                    const f = fileLabel(m.name)
                    return (
                      <a key={m.path} href={m.url} target="_blank" rel="noopener noreferrer"
                        style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, padding: '8px 10px', borderRadius: 12, background: 'var(--tint)' }}>
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 10.5, fontWeight: 700, color: 'var(--brand-dark)', background: 'var(--brand-soft)', padding: '2px 6px', borderRadius: 6 }}>{f.ext}</span>
                        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.title}</span>
                        <span aria-hidden>↗</span>
                      </a>
                    )
                  })}
                </div>
              )}
              <div style={{ marginTop: 'auto' }}>
                {inline ? (
                  <button className={`db-btn ${done ? 'db-btn-ghost' : 'db-btn-primary'}`} style={{ padding: '10px 16px', fontSize: 14.5 }}
                    onClick={() => { setPlaying(on ? null : r.id); markSeen(r.id) }}>
                    {on ? 'Playing ↑' : done ? '▶ Watch again' : '▶ Watch'}
                  </button>
                ) : (
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className={`db-btn ${done ? 'db-btn-ghost' : 'db-btn-primary'}`}
                    style={{ padding: '10px 16px', fontSize: 14.5 }} onClick={() => markSeen(r.id)}>
                    {done ? '▶ Watch again ↗' : '▶ Watch ↗'}
                  </a>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
