'use client'

import type { CSSProperties, ReactNode } from 'react'
import { initials, ONE_ON_ONE_TYPES, SESSION_TYPES, typeInfo } from '@/lib/sessions-shared'

export const SESSIONS_CSS = `
  .ss-page { --bg:#FBF8F1; --tint:#F4EFE4; --card:#FFFFFF; --ink:#121212; --ink2:#57534B; --line:#E6E0D3;
    --brand:#2B50E8; --brand-dark:#1D3AB5; --brand-soft:#DCE4FF; --green:#0F7A55; --green-soft:#DDF3E6; --peach:#FFE2D1; --mark:#BFD0FF;
    --display:var(--font-display), 'Bricolage Grotesque', system-ui, sans-serif; --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif;
    --mono:var(--font-geist-mono), ui-monospace, monospace;
    min-height:100vh; background:var(--bg); color:var(--ink); font-family:var(--body); padding:22px 16px 80px; -webkit-font-smoothing:antialiased; }
  .ss-page a:not(.ss-btn):not(.ss-back):not(.ss-logo) { color:inherit; }
  .ss-wrap { max-width:960px; margin:0 auto; }
  .ss-top { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:40px; flex-wrap:wrap; }
  .ss-logo { display:inline-flex; align-items:center; gap:9px; font-family:var(--display); font-weight:800; font-size:18px; letter-spacing:-0.02em; color:var(--ink); text-decoration:none; }
  .ss-logo-mark { width:30px; height:30px; border-radius:9px; background:var(--brand); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:17px; font-weight:800; }
  .ss-back { font-size:14px; font-weight:700; color:var(--ink); text-decoration:none; padding:8px 14px; border-radius:100px; border:1.5px solid var(--line); background:var(--card); }
  .ss-back:hover { border-color:var(--ink); }
  .ss-eyebrow { font-family:var(--mono); font-size:12px; font-weight:500; letter-spacing:.14em; color:var(--ink2); text-transform:uppercase; margin-bottom:14px; }
  .ss-h1 { font-family:var(--display); font-size:clamp(36px, 6vw, 60px); font-weight:800; line-height:.98; margin:0 0 14px; letter-spacing:-0.045em; }
  .ss-h1 em { font-style:normal; background:linear-gradient(transparent 62%, var(--mark) 62%, var(--mark) 92%, transparent 92%); padding:0 .06em; }
  .ss-sub { color:var(--ink2); font-size:16.5px; line-height:1.6; margin:0 0 32px; max-width:560px; }
  .ss-h2 { font-family:var(--mono); font-size:12px; font-weight:500; letter-spacing:.14em; text-transform:uppercase; color:var(--ink2); margin:0 0 14px; }
  .ss-card { border-radius:22px; background:var(--card); border:1px solid var(--line); padding:22px; }
  .ss-glow { border-color:var(--brand); box-shadow:0 18px 50px -30px rgba(43,80,232,0.45); }
  .ss-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:11px 20px; border-radius:100px; border:1.5px solid transparent; cursor:pointer; font:inherit; font-size:14.5px; font-weight:700; color:#fff; background:var(--brand); text-decoration:none; transition:background .15s, border-color .15s, transform .1s; white-space:nowrap; }
  .ss-btn:hover { background:var(--brand-dark); }
  .ss-btn:active { transform:translateY(1px); }
  .ss-btn:disabled { opacity:.45; cursor:not-allowed; transform:none; }
  .ss-btn-ghost { background:transparent; border-color:var(--ink); color:var(--ink); }
  .ss-btn-ghost:hover { background:var(--ink); color:#fff; }
  .ss-btn-danger { background:#FDECEC; border-color:#F5C2C2; color:#B42318; }
  .ss-btn-danger:hover { background:#B42318; color:#fff; border-color:#B42318; }
  .ss-btn-sm { padding:7px 14px; font-size:13px; }
  .ss-input { width:100%; box-sizing:border-box; padding:11px 14px; border-radius:12px; background:var(--card); border:1px solid var(--line); color:var(--ink); font:inherit; font-size:14.5px; outline:none; }
  .ss-input:focus { border-color:var(--brand); box-shadow:0 0 0 3px var(--brand-soft); }
  .ss-input::placeholder { color:#A39E92; }
  .ss-label { display:block; font-size:13px; font-weight:600; color:var(--ink2); margin:0 0 7px; }
  .ss-chip { display:inline-flex; align-items:center; gap:8px; padding:7px 14px; border-radius:100px; font-size:13.5px; font-weight:600; color:var(--ink); background:var(--card); border:1px solid var(--line); cursor:pointer; font-family:inherit; }
  .ss-chip:hover { border-color:var(--ink); }
  .ss-chip.on { color:#fff; background:var(--ink); border-color:var(--ink); }
  .ss-chip:disabled { opacity:.35; cursor:not-allowed; }
  .ss-pill { display:inline-block; padding:3px 10px; border-radius:100px; font-size:11.5px; font-weight:700; white-space:nowrap; }
  .ss-muted { color:var(--ink2); }
  .ss-tabs { display:flex; gap:4px; margin-bottom:28px; padding:4px; border-radius:100px; background:var(--tint); border:1px solid var(--line); width:max-content; max-width:100%; overflow-x:auto; }
  .ss-tab { padding:9px 18px; border-radius:100px; border:none; background:none; color:var(--ink2); font:inherit; font-size:14.5px; font-weight:700; cursor:pointer; white-space:nowrap; }
  .ss-tab.on { background:var(--card); color:var(--ink); box-shadow:0 1px 3px rgba(18,18,18,0.12); }
  .ss-toast { position:fixed; left:50%; bottom:24px; transform:translateX(-50%); z-index:300; padding:12px 18px; border-radius:100px; font-size:14px; font-weight:600; box-shadow:0 10px 30px rgba(18,18,18,0.18); max-width:calc(100vw - 32px); }
  .ss-modal-bg { position:fixed; inset:0; z-index:200; background:rgba(18,18,18,0.45); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:16px; }
  .ss-modal { width:100%; max-width:480px; max-height:calc(100vh - 32px); overflow-y:auto; }
  .ss-grid-days { display:grid; grid-template-columns:repeat(7, 1fr); gap:10px; }
  @media(max-width:860px) { .ss-grid-days { grid-template-columns:1fr; } }
`

const STATUS: Record<string, { label: string; style: CSSProperties }> = {
  open: { label: 'Open', style: { background: '#F4EFE4', color: '#57534B' } },
  booked: { label: 'Booked', style: { background: '#2B50E8', color: '#FFFFFF' } },
  pending: { label: 'Add notes', style: { background: '#E8E2FF', color: '#5B21B6' } },
  completed: { label: 'Done', style: { background: '#DDF3E6', color: '#0F7A55' } },
  no_show: { label: 'No-show', style: { background: '#FEF3C7', color: '#B45309' } },
  cancelled: { label: 'Cancelled', style: { background: '#FDECEC', color: '#B42318' } },
}

export function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] || STATUS.open
  return <span className="ss-pill" style={s.style}>{s.label}</span>
}

export function Avatar({ name, photo, size = 40, light = true }: { name: string; photo?: string | null; size?: number; light?: boolean }) {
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
      ? { background: '#121212', color: '#FFFFFF' }
      : { background: '#B42318', color: '#FFFFFF' }}>
      {msg}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div style={{ padding: '28px 20px', textAlign: 'center', borderRadius: 18, border: '1.5px dashed #E6E0D3', background: '#FFFFFF', color: '#57534B', fontSize: 14, lineHeight: 1.7 }}>
      {children}
    </div>
  )
}

/** The 8 curriculum 1:1s as a tick-list (light brand). */
export function CurriculumGrid({ done }: { done: Set<string> }) {
  return (
    <>
      <div style={{ height: 8, borderRadius: 8, background: '#F4EFE4', overflow: 'hidden', marginBottom: 14 }}>
        <div style={{ height: '100%', width: `${(done.size / ONE_ON_ONE_TYPES.length) * 100}%`, background: '#2B50E8', borderRadius: 8, transition: 'width .4s' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
        {SESSION_TYPES.map(t => {
          const ok = done.has(t.id)
          return (
            <div key={t.id} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, fontSize: 13, fontWeight: 600,
              color: ok ? '#121212' : '#57534B',
              background: ok ? '#DDF3E6' : '#FFFFFF',
              border: `1px solid ${ok ? '#9FD9BC' : '#E6E0D3'}`,
            }}>
              <span style={{
                width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 800,
                background: ok ? '#0F7A55' : '#F4EFE4', color: ok ? '#FFFFFF' : '#57534B',
              }}>{ok ? '✓' : t.week}</span>
              <span style={{ minWidth: 0 }}>{t.label}{t.group && <span style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#57534B' }}>Group session</span>}</span>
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
    <span className="ss-pill" style={{ background: '#DCE4FF', color: '#1D3AB5' }}>
      {t.icon} {t.label}
    </span>
  )
}
