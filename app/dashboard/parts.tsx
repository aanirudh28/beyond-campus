'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'

export const DB_CSS = `
  .db { min-height:100vh; background:#0B0B0F; color:white; font-family:var(--font-dm-sans), 'DM Sans', sans-serif; padding:24px 16px 80px; position:relative; overflow-x:clip; }
  .db * { box-sizing:border-box; }
  .db-glow { position:absolute; top:-220px; left:50%; transform:translateX(-50%); width:900px; height:520px; pointer-events:none;
    background:radial-gradient(ellipse at center, rgba(79,124,255,0.16), rgba(123,97,255,0.07) 45%, transparent 70%); }
  .db-wrap { max-width:1040px; margin:0 auto; position:relative; }
  .db-serif { font-family:var(--font-dm-serif), 'DM Serif Display', serif; font-weight:400; }
  .db-card { background:linear-gradient(180deg, rgba(255,255,255,0.035), rgba(255,255,255,0.015)); border:1px solid rgba(255,255,255,0.08); border-radius:22px; padding:24px; }
  .db-muted { color:rgba(255,255,255,0.5); }
  .db-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:10px 18px; border-radius:12px; font-size:14px; font-weight:700; text-decoration:none; cursor:pointer; border:none; font-family:inherit; white-space:nowrap; }
  .db-btn-primary { color:white; background:linear-gradient(135deg,#4F7CFF,#7B61FF); box-shadow:0 8px 24px -10px rgba(79,124,255,0.8); }
  .db-btn-ghost { color:#C7D2FE; background:rgba(123,140,255,0.08); border:1px solid rgba(123,140,255,0.28); }
  .db-nav { position:sticky; top:0; z-index:20; margin:0 -16px 28px; padding:12px 16px; background:rgba(11,11,15,0.78); backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); border-bottom:1px solid rgba(255,255,255,0.06); }
  .db-nav-row { max-width:1040px; margin:0 auto; display:flex; gap:8px; overflow-x:auto; scrollbar-width:none; }
  .db-nav-row::-webkit-scrollbar { display:none; }
  .db-chip { padding:8px 15px; border-radius:100px; font-size:13.5px; font-weight:600; white-space:nowrap; cursor:pointer; font-family:inherit;
    color:rgba(255,255,255,0.55); background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); transition:all .2s; }
  .db-chip:hover { color:white; }
  .db-chip.on { color:white; background:linear-gradient(135deg, rgba(79,124,255,0.3), rgba(123,97,255,0.25)); border-color:rgba(123,140,255,0.6); }
  .db-section { scroll-margin-top:76px; margin-bottom:44px; }
  .db-stats { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; }
  .db-stat { position:relative; overflow:hidden; }
  .db-stat::after { content:''; position:absolute; right:-30px; top:-30px; width:90px; height:90px; border-radius:50%; background:var(--c); opacity:.12; filter:blur(18px); }
  .db-two { display:grid; grid-template-columns:1fr; gap:14px; }
  @media (min-width: 820px) { .db-two { grid-template-columns:1fr 1fr; } }
  .db-res { display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:12px; }
  .db-res-card { display:flex; flex-direction:column; gap:6px; padding:18px; border-radius:18px; text-decoration:none; color:white;
    background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.07); transition:transform .15s, border-color .15s, background .15s; }
  .db-res-card:hover { transform:translateY(-2px); border-color:rgba(123,140,255,0.45); background:rgba(123,140,255,0.06); }
  .db-row { display:flex; align-items:center; gap:12px; padding:12px 0; border-top:1px solid rgba(255,255,255,0.06); }
  .db-row:first-child { border-top:none; }
  .db-call { width:100%; background:none; border-left:none; border-right:none; border-bottom:none; color:white; font:inherit; text-align:left; cursor:pointer; padding:12px 8px; margin:0 -8px; width:calc(100% + 16px); border-radius:12px; }
  .db-call:hover { background:rgba(255,255,255,0.03); }
  .pk-bg { position:fixed; inset:0; z-index:100; background:rgba(5,5,10,0.72); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
    display:flex; justify-content:center; align-items:flex-start; padding:40px 16px; overflow-y:auto; }
  .pk-x { position:absolute; top:14px; right:16px; width:34px; height:34px; border-radius:50%; border:1px solid rgba(255,255,255,0.1);
    background:rgba(255,255,255,0.04); color:rgba(255,255,255,0.7); font-size:20px; line-height:1; cursor:pointer; }
  .db-alumni { display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:12px; }
  .db-alum { padding:16px; border-radius:16px; background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.07); }
  .db-qb { padding:10px 12px; border-radius:12px; background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.07); font-size:14px; line-height:1.5; }
  .db-prepform { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:12px;
    background:linear-gradient(135deg, rgba(79,124,255,0.12), rgba(123,97,255,0.07)); border-color:rgba(123,140,255,0.35); }
  .db-in { flex:1 1 200px; min-width:0; padding:11px 14px; border-radius:12px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12);
    color:white; font:inherit; font-size:14px; outline:none; }
  .db-in:focus { border-color:rgba(123,140,255,0.7); }
  @media (max-width:560px) { .db-prepform .db-btn { width:100%; } }
  .db-prep { background:linear-gradient(135deg, rgba(79,124,255,0.25), rgba(123,97,255,0.2)); color:white; border:1px solid rgba(123,140,255,0.45); }
  .db-tag { font-size:11px; font-weight:700; padding:3px 9px; border-radius:100px; white-space:nowrap; }
  .db-journey { display:flex; align-items:flex-start; }
  .db-step-label { margin-top:10px; font-size:11.5px; text-align:center; line-height:1.4; max-width:80px; }
  @media (max-width: 560px) { .db-res { grid-template-columns:1fr 1fr; gap:10px; } .db-res-card { padding:14px; } .db-res-card:hover { transform:none; }
    .db-step-label { font-size:10px; max-width:56px; } .db-card { padding:18px; } }
  .db-skel { background:linear-gradient(90deg, rgba(255,255,255,0.03), rgba(255,255,255,0.07), rgba(255,255,255,0.03)); background-size:200% 100%; animation:dbsk 1.4s infinite; border-radius:22px; }
  @keyframes dbsk { from { background-position:200% 0 } to { background-position:-200% 0 } }
  .db input::placeholder { color:rgba(255,255,255,0.3); }
  .db input[type=number] { -moz-appearance:textfield; }
  .db input[type=number]::-webkit-inner-spin-button, .db input[type=number]::-webkit-outer-spin-button { -webkit-appearance:none; }
`

export function SectionHead({ icon, title, sub, action }: { icon: string; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
      <div>
        <h2 className="db-serif" style={{ fontSize: 28, margin: 0, letterSpacing: -0.3, lineHeight: 1.15 }}>
          <span style={{ fontSize: 22, marginRight: 10 }}>{icon}</span>{title}
        </h2>
        {sub && <div className="db-muted" style={{ fontSize: 14, marginTop: 6 }}>{sub}</div>}
      </div>
      {action}
    </div>
  )
}

export function Stat({ icon, value, label, sub, color }: { icon: string; value: ReactNode; label: string; sub?: string; color: string }) {
  return (
    <div className="db-card db-stat" style={{ padding: '18px 18px 16px', ['--c' as string]: color }}>
      <div style={{ fontSize: 18, marginBottom: 10 }}>{icon}</div>
      <div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1, color, letterSpacing: -0.5 }}>{value}</div>
      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 8, color: 'rgba(255,255,255,0.75)' }}>{label}</div>
      {sub && <div className="db-muted" style={{ fontSize: 12, marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

/** Circular progress ring. */
export function Ring({ value, max, size = 112, label }: { value: number; max: number; size?: number; label: string }) {
  const r = (size - 12) / 2
  const c = 2 * Math.PI * r
  const pct = max ? Math.min(1, value / max) : 0
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="dbring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4F7CFF" /><stop offset="100%" stopColor="#7B61FF" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={9} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#dbring)" strokeWidth={9} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1 }}>{value}<span style={{ fontSize: 14, color: 'rgba(255,255,255,0.45)' }}>/{max}</span></div>
        <div className="db-muted" style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginTop: 4 }}>{label}</div>
      </div>
    </div>
  )
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <div style={{ padding: '22px 18px', textAlign: 'center', borderRadius: 16, border: '1px dashed rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.5)', fontSize: 14, lineHeight: 1.7 }}>
      {children}
    </div>
  )
}

export function ToolCard({ href, icon, title, desc }: { href: string; icon: string; title: string; desc: string }) {
  return (
    <Link href={href} className="db-res-card">
      <div style={{ fontSize: 22 }}>{icon}</div>
      <div style={{ fontWeight: 700, fontSize: 14.5 }}>{title}</div>
      <div className="db-muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>{desc}</div>
    </Link>
  )
}

// ── Resource library ──────────────────────────────────────────────
export const RESOURCE_CATS = [
  { id: 'resume', label: '📄 Resume' },
  { id: 'outreach', label: '📧 Outreach' },
  { id: 'prep', label: '🧠 Interview prep' },
  { id: 'guides', label: '📚 Guides' },
] as const

export const RESOURCES: { cat: (typeof RESOURCE_CATS)[number]['id']; icon: string; title: string; desc: string; href: string }[] = [
  { cat: 'resume', icon: '🛠️', title: 'Resume Builder', desc: 'LSE format with a live ATS score', href: '/resources/resume-builder' },
  { cat: 'resume', icon: '🗂️', title: 'Resume Templates', desc: 'LSE, IIM, DU, startup, finance & marketing formats', href: '/resources/resume-templates' },
  { cat: 'resume', icon: '📘', title: 'Resume Guide', desc: '7 chapters, written for non-tech students', href: '/resources/resume-guide' },
  { cat: 'resume', icon: '🔥', title: 'AI Resume Roast', desc: 'Brutal, line-by-line feedback in 60 seconds', href: '/resources/resume-roast' },
  { cat: 'outreach', icon: '✉️', title: 'Cold Email Templates', desc: '50 templates that get replies from HRs & founders', href: '/resources/cold-email-pack' },
  { cat: 'outreach', icon: '💬', title: 'LinkedIn DM Scripts', desc: 'Word-for-word messages for HRs, founders, alumni', href: '/resources/linkedin-scripts' },
  { cat: 'outreach', icon: '🧾', title: 'Cold email to HR: the guide', desc: 'Subject lines, structure, follow-ups', href: '/guides/cold-email-to-hr-for-internship' },
  { cat: 'prep', icon: '🧩', title: 'Consulting Casebooks', desc: 'IIM, ISB, BITSoM casebooks + guesstimates book', href: '/resources/consulting' },
  { cat: 'prep', icon: '📊', title: 'Excel Interview Prep', desc: '50 questions: VLOOKUP, pivots, IF formulas', href: '/resources/excel-interview-prep' },
  { cat: 'prep', icon: '🧮', title: 'Daily Aptitude', desc: '12 minutes a day, adapts to your level', href: '/practice' },
  { cat: 'prep', icon: '🏢', title: 'Company Aptitude Tests', desc: 'Practise the tests real companies use', href: '/practice/companies' },
  { cat: 'prep', icon: '⏱️', title: 'Full Mock Tests', desc: 'Timed, exam-style aptitude mocks', href: '/practice/mocks' },
  { cat: 'guides', icon: '🧭', title: 'Off-campus internship playbook', desc: 'The full step-by-step path', href: '/guides/how-to-get-an-off-campus-internship-in-india' },
  { cat: 'guides', icon: '🏛️', title: 'Consulting without an IIM', desc: 'How non-IIM students break in', href: '/guides/consulting-internship-without-an-iim' },
  { cat: 'guides', icon: '🚀', title: "Founder's Office roles", desc: 'What they are and how to land one', href: '/guides/founders-office-roles-for-freshers' },
  { cat: 'guides', icon: '👀', title: 'Did they read your email?', desc: 'Track opens on your outreach', href: '/guides/how-to-know-if-someone-read-your-email' },
]
