'use client'

import type { CSSProperties, ReactNode } from 'react'
import { initials, SESSION_TYPES, typeInfo } from '@/lib/sessions-shared'

export const SESSIONS_CSS = `
  .ss-page { min-height:100vh; background:#0B0B0F; color:white; font-family:var(--sans, 'DM Sans', sans-serif); padding:28px 16px 80px; }
  .ss-wrap { max-width:960px; margin:0 auto; }
  .ss-top { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:36px; flex-wrap:wrap; }
  .ss-back { font-size:11px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:#93BBFF; text-decoration:none; }
  .ss-eyebrow { font-family:var(--mono, monospace); font-size:11px; letter-spacing:2.5px; color:#93BBFF; text-transform:uppercase; margin-bottom:12px; }
  .ss-h1 { font-family:var(--serif, Georgia, serif); font-size:clamp(30px, 5vw, 44px); font-weight:400; line-height:1.1; margin:0 0 12px; letter-spacing:-0.5px; }
  .ss-h1 em { background:linear-gradient(90deg,#93BBFF,#B9A6FF); -webkit-background-clip:text; background-clip:text; color:transparent; }
  .ss-sub { color:rgba(255,255,255,0.55); font-size:15px; line-height:1.7; margin:0 0 32px; max-width:560px; }
  .ss-h2 { font-size:13px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; color:rgba(255,255,255,0.45); margin:0 0 14px; }
  .ss-card { border-radius:22px; background:radial-gradient(120% 60% at 0% 0%, rgba(79,124,255,0.10), transparent 60%), #101119; border:1px solid rgba(255,255,255,0.07); padding:22px; }
  .ss-glow { border:1px solid rgba(123,140,255,0.35); box-shadow:0 20px 60px -30px rgba(79,124,255,0.5); }
  .ss-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:11px 18px; border-radius:12px; border:none; cursor:pointer; font:inherit; font-size:14px; font-weight:700; color:white; background:linear-gradient(135deg,#4F7CFF,#7B61FF); text-decoration:none; transition:opacity .2s, transform .2s; }
  .ss-btn:hover { transform:translateY(-1px); }
  .ss-btn:disabled { opacity:.45; cursor:not-allowed; transform:none; }
  .ss-btn-ghost { background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); color:rgba(255,255,255,0.8); }
  .ss-btn-danger { background:rgba(239,68,68,0.08); border:1px solid rgba(239,68,68,0.3); color:#fca5a5; }
  .ss-btn-sm { padding:7px 12px; font-size:12.5px; border-radius:10px; }
  .ss-input { width:100%; box-sizing:border-box; padding:11px 14px; border-radius:12px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); color:white; font:inherit; font-size:14px; outline:none; }
  .ss-input:focus { border-color:rgba(123,140,255,0.6); }
  .ss-input::placeholder { color:rgba(255,255,255,0.3); }
  .ss-label { display:block; font-size:12.5px; font-weight:600; color:rgba(255,255,255,0.6); margin:0 0 7px; }
  .ss-chip { display:inline-flex; align-items:center; gap:8px; padding:7px 13px; border-radius:100px; font-size:13px; font-weight:600; color:rgba(255,255,255,0.7); background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.09); cursor:pointer; font-family:inherit; }
  .ss-chip.on { color:white; background:linear-gradient(135deg, rgba(79,124,255,0.35), rgba(123,97,255,0.3)); border-color:rgba(123,140,255,0.6); }
  .ss-chip:disabled { opacity:.35; cursor:not-allowed; }
  .ss-pill { display:inline-block; padding:2px 9px; border-radius:100px; font-size:11px; font-weight:700; white-space:nowrap; }
  .ss-muted { color:rgba(255,255,255,0.45); }
  .ss-tabs { display:flex; gap:6px; margin-bottom:26px; padding:5px; border-radius:14px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); width:max-content; max-width:100%; overflow-x:auto; }
  .ss-tab { padding:9px 16px; border-radius:10px; border:none; background:none; color:rgba(255,255,255,0.55); font:inherit; font-size:14px; font-weight:700; cursor:pointer; white-space:nowrap; }
  .ss-tab.on { background:rgba(79,124,255,0.18); color:white; }
  .ss-toast { position:fixed; left:50%; bottom:24px; transform:translateX(-50%); z-index:300; padding:12px 18px; border-radius:12px; font-size:14px; font-weight:600; box-shadow:0 10px 40px rgba(0,0,0,0.5); max-width:calc(100vw - 32px); }
  .ss-modal-bg { position:fixed; inset:0; z-index:200; background:rgba(5,5,10,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; }
  .ss-modal { width:100%; max-width:480px; max-height:calc(100vh - 32px); overflow-y:auto; }
  .ss-grid-days { display:grid; grid-template-columns:repeat(7, 1fr); gap:10px; }
  @media(max-width:860px) { .ss-grid-days { grid-template-columns:1fr; } }
`

const STATUS: Record<string, { label: string; style: CSSProperties }> = {
  open: { label: 'Open', style: { background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.65)' } },
  booked: { label: 'Booked', style: { background: 'linear-gradient(135deg,#4F7CFF,#7B61FF)', color: 'white' } },
  pending: { label: 'Add notes', style: { background: 'rgba(123,97,255,0.2)', color: '#C4B5FD' } },
  completed: { label: 'Done', style: { background: 'rgba(16,185,129,0.15)', color: '#6ee7b7' } },
  no_show: { label: 'No-show', style: { background: 'rgba(245,158,11,0.15)', color: '#fcd34d' } },
  cancelled: { label: 'Cancelled', style: { background: 'rgba(239,68,68,0.12)', color: '#fca5a5' } },
}

export function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] || STATUS.open
  return <span className="ss-pill" style={s.style}>{s.label}</span>
}

export function Avatar({ name, photo, size = 40, light }: { name: string; photo?: string | null; size?: number; light?: boolean }) {
  const ring: CSSProperties = {
    width: size, height: size, borderRadius: '50%', flexShrink: 0, padding: 2,
    background: light ? '#2B50E8' : 'linear-gradient(135deg,#4F7CFF,#7B61FF)', boxSizing: 'border-box',
  }
  return (
    <span style={ring}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin-entered URLs can be any host
        <img src={photo} alt={name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', border: `2px solid ${light ? '#FFFFFF' : '#101119'}`, boxSizing: 'border-box' }} />
      ) : (
        <span style={{ width: '100%', height: '100%', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: light ? '#DCE4FF' : '#151726', fontSize: size * 0.34, fontWeight: 800, color: light ? '#1D3AB5' : '#B9C8FF', border: `2px solid ${light ? '#FFFFFF' : '#101119'}`, boxSizing: 'border-box' }}>
          {initials(name)}
        </span>
      )}
    </span>
  )
}

export function Toast({ msg, kind }: { msg: string; kind: 'ok' | 'err' }) {
  return (
    <div className="ss-toast" style={kind === 'ok'
      ? { background: '#0f2a1f', border: '1px solid rgba(16,185,129,0.4)', color: '#6ee7b7' }
      : { background: '#2a1212', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5' }}>
      {msg}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div style={{ padding: '28px 20px', textAlign: 'center', borderRadius: 18, border: '1px dashed rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.45)', fontSize: 14, lineHeight: 1.7 }}>
      {children}
    </div>
  )
}

/** The 8 curriculum 1:1s as a tick-list. Inline styles so the dashboard can use it too. */
export function CurriculumGrid({ done }: { done: Set<string> }) {
  return (
    <>
      <div style={{ height: 6, borderRadius: 6, background: 'rgba(255,255,255,0.06)', overflow: 'hidden', marginBottom: 14 }}>
        <div style={{ height: '100%', width: `${(done.size / SESSION_TYPES.length) * 100}%`, background: 'linear-gradient(90deg,#4F7CFF,#7B61FF)', borderRadius: 6, transition: 'width .4s' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
        {SESSION_TYPES.map(t => {
          const ok = done.has(t.id)
          return (
            <div key={t.id} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, fontSize: 13, fontWeight: 600,
              color: ok ? 'white' : 'rgba(255,255,255,0.55)',
              background: ok ? 'rgba(16,185,129,0.10)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${ok ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.07)'}`,
            }}>
              <span style={{
                width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 800,
                background: ok ? '#10b981' : 'rgba(255,255,255,0.06)', color: ok ? '#04120c' : 'rgba(255,255,255,0.45)',
              }}>{ok ? '✓' : t.week}</span>
              <span style={{ minWidth: 0 }}>{t.label}</span>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function TypeTag({ type }: { type: string | null }) {
  const t = typeInfo(type)
  return (
    <span className="ss-pill" style={{ background: 'rgba(123,140,255,0.12)', color: '#C7D2FE', border: '1px solid rgba(123,140,255,0.3)' }}>
      {t.icon} {t.label}
    </span>
  )
}
