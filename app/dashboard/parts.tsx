'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'

/*
  Dashboard look = the 2026 brand kit (warm paper, ink, logo blue, Bricolage headlines, pill buttons,
  highlighter marks, coloured bento tiles). The page root is `.bc .db` and renders <BrandStyles />,
  so every brand token (--bg, --ink, --brand, --display…) is available here.
  Reward cues are deliberate: numbers count up, finished things turn green with a tick, and progress
  is always shown as "how far you've come", never as a debt.
*/
export const DB_CSS = `
  .db { padding:0 0 96px; position:relative; }
  .db-wrap { max-width:1120px; margin:0 auto; padding:0 20px; position:relative; }
  .db-top { display:flex; justify-content:space-between; align-items:center; gap:12px; height:68px; }
  .db-serif, .db-num { font-family:var(--display); font-weight:800; letter-spacing:-0.04em; }
  .db-muted { color:var(--ink2); }
  .db-card { background:var(--card); border:1px solid var(--line); border-radius:24px; padding:24px; }
  .db-k { font-family:var(--mono); font-size:11.5px; font-weight:500; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); }

  .db-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:10px 18px; border-radius:100px; font-family:var(--body); font-size:14.5px; font-weight:700;
    text-decoration:none; cursor:pointer; border:1.5px solid transparent; white-space:nowrap; transition:background .15s, color .15s, border-color .15s, transform .12s; }
  .db-btn:active { transform:translateY(1px); }
  .db-btn:disabled { opacity:.5; cursor:not-allowed; }
  .db-btn-primary { background:var(--brand); color:#fff !important; }
  .db-btn-primary:hover { background:var(--brand-dark); }
  .db-btn-ghost { background:transparent; color:var(--ink) !important; border-color:var(--ink); }
  .db-btn-ghost:hover { background:var(--ink); color:#fff !important; }
  .db-btn-soft { background:var(--tint); color:var(--ink) !important; }
  .db-btn-soft:hover { background:var(--line); }
  .db-btn-green { background:var(--green); color:#fff !important; }
  .db-btn-green:hover { background:#0B5E42; }

  .db-nav { position:sticky; top:0; z-index:20; margin:0 0 36px; padding:12px 0; background:rgba(251,248,241,0.92); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); border-bottom:1px solid var(--line); }
  .db-nav-row { max-width:1120px; margin:0 auto; padding:0 20px; display:flex; gap:8px; overflow-x:auto; scrollbar-width:none; }
  .db-nav-row::-webkit-scrollbar { display:none; }
  .db-chip { padding:8px 15px; border-radius:100px; font-size:14px; font-weight:700; white-space:nowrap; cursor:pointer; font-family:var(--body);
    color:var(--ink2); background:var(--card); border:1.5px solid var(--line); transition:all .15s; }
  .db-chip:hover { color:var(--ink); border-color:var(--ink2); }
  .db-chip.on { color:#fff; background:var(--ink); border-color:var(--ink); }

  .db-section { scroll-margin-top:80px; margin-bottom:72px; }
  .db-h2 { font-family:var(--display); font-weight:800; font-size:clamp(32px, 4.4vw, 52px); line-height:.98; letter-spacing:-0.045em; }
  .db-two { display:grid; grid-template-columns:1fr; gap:14px; }
  @media (min-width: 860px) { .db-two { grid-template-columns:1fr 1fr; } }

  .db-hero { display:grid; grid-template-columns:minmax(0, 1.1fr) minmax(0, 0.9fr); gap:28px; align-items:stretch; padding-top:28px; padding-bottom:32px; }
  .db-hero > * { min-width:0; }
  @media (max-width: 940px) { .db-hero { grid-template-columns:1fr; } }
  .db-h1 { font-family:var(--display); font-weight:800; font-size:clamp(44px, 6.6vw, 84px); line-height:.94; letter-spacing:-0.05em; margin:6px 0 16px; }

  .db-bento { display:grid; grid-template-columns:repeat(4, 1fr); gap:12px; }
  @media (max-width: 900px) { .db-bento { grid-template-columns:repeat(2, 1fr); } }
  .db-tile { border-radius:24px; padding:20px; display:flex; flex-direction:column; justify-content:space-between; gap:14px; min-height:150px; position:relative; overflow:hidden; }
  .db-tile.wide { grid-column:span 2; }
  .db-tile-num { font-family:var(--display); font-weight:800; font-size:clamp(44px, 5vw, 64px); line-height:.9; letter-spacing:-0.05em; }
  .db-tile-label { font-size:15px; font-weight:700; line-height:1.25; }
  .db-tile-sub { font-size:13px; opacity:.75; margin-top:2px; }
  .db-tile-blue { background:var(--brand); color:#fff; }
  .db-tile-ink { background:var(--ink); color:#fff; }
  .db-tile-green { background:var(--green-soft); color:#0B4D36; }
  .db-tile-peach { background:var(--peach); color:#6B2A0A; }
  .db-tile-lilac { background:var(--lilac); color:#2E1F7A; }
  .db-tile-white { background:var(--card); border:1px solid var(--line); }

  .db-badges { display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; }
  @media (max-width: 760px) { .db-badges { grid-template-columns:repeat(2, 1fr); } }
  .db-badge { display:flex; align-items:center; gap:12px; padding:14px; border-radius:18px; border:1.5px dashed var(--line); background:transparent; }
  .db-badge.won { border-style:solid; border-color:transparent; background:var(--card); box-shadow:0 10px 30px -18px rgba(18,18,18,0.35); }
  .db-badge-ic { width:44px; height:44px; border-radius:14px; display:flex; align-items:center; justify-content:center; font-size:22px; flex-shrink:0; background:var(--tint); filter:grayscale(1); opacity:.55; }
  .db-badge.won .db-badge-ic { filter:none; opacity:1; background:var(--brand-soft); }
  .db-badge.next { border-color:var(--brand); border-style:solid; background:#fff; }
  .db-badge-bar { height:5px; border-radius:5px; background:var(--tint); overflow:hidden; margin-top:6px; }
  .db-badge-bar > span { display:block; height:100%; background:var(--brand); border-radius:5px; }

  .db-weeks { display:grid; grid-template-columns:repeat(8, 1fr); gap:6px; }
  .db-weeks > span { height:40px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:14px; font-weight:800; background:var(--tint); color:var(--ink2); }
  .db-weeks > span.done { background:var(--green); color:#fff; }
  .db-weeks > span.now { background:var(--brand); color:#fff; box-shadow:0 0 0 4px var(--brand-soft); }

  .db-journey { display:grid; grid-template-columns:repeat(5, 1fr); gap:8px; }
  .db-step { display:flex; flex-direction:column; align-items:center; gap:8px; text-align:center; font-size:12.5px; font-weight:600; color:var(--ink2); line-height:1.3; }
  .db-step > span { width:46px; height:46px; border-radius:15px; display:flex; align-items:center; justify-content:center; font-size:19px; background:var(--tint); filter:grayscale(1); opacity:.6; }
  .db-step.done > span { background:var(--green); color:#fff; filter:none; opacity:1; font-weight:800; }
  .db-step.now > span { background:var(--brand); filter:none; opacity:1; box-shadow:0 0 0 4px var(--brand-soft); }
  .db-step.done, .db-step.now { color:var(--ink); }
  @media (max-width:560px) { .db-step { font-size:10.5px; } .db-step > span { width:36px; height:36px; font-size:16px; } }

  .db-res { display:grid; grid-template-columns:repeat(auto-fill, minmax(240px, 1fr)); gap:12px; }
  .db-res-card { display:flex; flex-direction:column; gap:6px; padding:18px; border-radius:20px; text-decoration:none; color:var(--ink);
    background:var(--card); border:1px solid var(--line); transition:transform .15s, border-color .15s, box-shadow .15s; }
  .db-res-card:hover { transform:translateY(-3px); border-color:var(--brand); box-shadow:0 14px 34px -20px rgba(43,80,232,0.55); }
  .db-row { display:flex; align-items:center; gap:12px; padding:12px 0; border-top:1px dashed var(--line); }
  .db-row:first-child { border-top:none; }
  .db-call { width:calc(100% + 16px); margin:0 -8px; padding:12px 8px; background:none; border-left:none; border-right:none; border-bottom:none; color:var(--ink);
    font:inherit; text-align:left; cursor:pointer; border-radius:14px; }
  .db-call:hover { background:var(--tint); }
  .db-ic { width:42px; height:42px; border-radius:14px; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:17px; }
  .db-tag { font-size:12px; font-weight:700; padding:4px 10px; border-radius:100px; white-space:nowrap; }
  .db-tag-blue { background:var(--brand-soft); color:var(--brand-dark); }
  .db-tag-green { background:var(--green-soft); color:var(--green); }
  .db-tag-grey { background:var(--tint); color:var(--ink2); }
  .db-tag-amber { background:#FEF3C7; color:#92400E; }
  .db-prep { background:var(--brand); color:#fff; }
  .db-prepform { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:12px; background:var(--brand-soft); border-color:transparent; }
  .db-in { flex:1 1 200px; min-width:0; padding:12px 16px; border-radius:14px; background:#fff; border:1.5px solid var(--line); color:var(--ink); font:inherit; font-size:15px; outline:none;
    transition:border-color .15s, box-shadow .15s; }
  .db-in:focus { border-color:var(--brand); box-shadow:0 0 0 4px rgba(43,80,232,0.12); }
  @media (max-width:560px) { .db-prepform .db-btn { width:100%; } }
  .db-qb { padding:10px 12px; border-radius:12px; background:var(--tint); font-size:14px; line-height:1.5; }
  .pk-bg { position:fixed; inset:0; z-index:100; background:rgba(18,18,18,0.45); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
    display:flex; justify-content:center; align-items:flex-start; padding:40px 16px; overflow-y:auto; }
  .pk-x { position:absolute; top:14px; right:16px; width:34px; height:34px; border-radius:50%; border:1px solid var(--line); background:var(--tint); color:var(--ink); font-size:20px; line-height:1; cursor:pointer; }

  .db-skel { background:linear-gradient(90deg, #F4EFE4, #ECE6D9, #F4EFE4); background-size:200% 100%; animation:dbsk 1.4s infinite; border-radius:24px; }
  @keyframes dbsk { from { background-position:200% 0 } to { background-position:-200% 0 } }
  @keyframes db-pop { 0% { transform:scale(.6); } 60% { transform:scale(1.18); } 100% { transform:scale(1); } }
  .db-pop { animation:db-pop .45s cubic-bezier(.2,.8,.3,1.4); }
  .db input::placeholder, .db textarea::placeholder { color:#A8A196; }
  .db input[type=number] { -moz-appearance:textfield; }
  .db input[type=number]::-webkit-inner-spin-button, .db input[type=number]::-webkit-outer-spin-button { -webkit-appearance:none; }
  @media (max-width:560px) { .db-res { grid-template-columns:1fr 1fr; gap:10px; } .db-res-card { padding:14px; } .db-res-card:hover { transform:none; } .db-card { padding:18px; } .db-tile { padding:16px; min-height:130px; } }
  @media (prefers-reduced-motion: reduce) { .db-pop, .db-skel { animation:none; } }
`

/** Section header in the brand style: mono label, big display title with one highlighted phrase. */
export function SectionHead({ label, title, mark, sub, action }: { label: string; title: string; mark?: string; sub?: string; action?: ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', marginBottom: 22 }}>
      <div style={{ minWidth: 0 }}>
        <div className="bc-label">{label}</div>
        <h2 className="db-h2">{title}{mark && <> <span className="bc-mark">{mark}</span></>}</h2>
        {sub && <p className="db-muted" style={{ fontSize: 16, marginTop: 10, lineHeight: 1.55, maxWidth: 560 }}>{sub}</p>}
      </div>
      {action}
    </div>
  )
}

/** Counts up from 0 on first render: small, cheap reward each time the dashboard opens. */
export function CountUp({ value, ms = 900 }: { value: number; ms?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const dur = !value || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = dur ? Math.min(1, (t - t0) / dur) : 1
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, ms])
  return <>{n}</>
}

/** Bento stat tile. */
export function Stat({ value, label, sub, tone, wide }: { value: number; label: string; sub?: string; tone: 'blue' | 'ink' | 'green' | 'peach' | 'lilac' | 'white'; wide?: boolean }) {
  return (
    <div className={`db-tile db-tile-${tone}${wide ? ' wide' : ''}`}>
      <div className="db-tile-num"><CountUp value={value} /></div>
      <div>
        <div className="db-tile-label">{label}</div>
        {sub && <div className="db-tile-sub">{sub}</div>}
      </div>
    </div>
  )
}

/** Circular progress ring (brand blue on paper). */
export function Ring({ value, max, size = 128, label }: { value: number; max: number; size?: number; label: string }) {
  const r = (size - 14) / 2
  const c = 2 * Math.PI * r
  const pct = max ? Math.min(1, value / max) : 0
  const full = pct >= 1
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--tint)" strokeWidth={12} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={full ? 'var(--green)' : 'var(--brand)'} strokeWidth={12} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.2,.7,.2,1)' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div className="db-num" style={{ fontSize: 34, lineHeight: 1 }}>{value}<span style={{ fontSize: 16, color: 'var(--ink2)' }}>/{max}</span></div>
        <div className="db-k" style={{ fontSize: 10.5, marginTop: 4 }}>{label}</div>
      </div>
    </div>
  )
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <div style={{ padding: '24px 18px', textAlign: 'center', borderRadius: 18, border: '1.5px dashed var(--line)', color: 'var(--ink2)', fontSize: 15, lineHeight: 1.65 }}>
      {children}
    </div>
  )
}

export function ToolCard({ href, icon, title, desc }: { href: string; icon: string; title: string; desc: string }) {
  return (
    <Link href={href} className="db-res-card">
      <div style={{ fontSize: 24 }}>{icon}</div>
      <div style={{ fontWeight: 800, fontSize: 15.5, letterSpacing: '-0.01em' }}>{title}</div>
      <div className="db-muted" style={{ fontSize: 13.5, lineHeight: 1.5 }}>{desc}</div>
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
  { cat: 'outreach', icon: '✉️', title: 'Cold Emails: Internships', desc: '50 templates that get replies from HRs & founders', href: '/resources/cold-email-pack' },
  { cat: 'outreach', icon: '💼', title: 'Cold Emails: Jobs', desc: '50 templates for full-time roles, referrals & follow-ups', href: '/resources/cold-email-pack/jobs' },
  { cat: 'outreach', icon: '💬', title: 'LinkedIn DM Scripts', desc: 'Word-for-word messages for HRs, founders, alumni', href: '/resources/linkedin-scripts' },
  { cat: 'outreach', icon: '🧾', title: 'Cold email to HR: the guide', desc: 'Subject lines, structure, follow-ups', href: '/guides/cold-email-to-hr-for-internship' },
  { cat: 'prep', icon: '🧩', title: 'Consulting Casebooks', desc: 'IIM, ISB, BITSoM casebooks + guesstimates book', href: '/resources/consulting' },
  { cat: 'prep', icon: '📊', title: 'Excel Interview Prep', desc: '50 questions: VLOOKUP, pivots, IF formulas', href: '/resources/excel-interview-prep' },
  { cat: 'prep', icon: '🧮', title: 'Daily Aptitude', desc: '12 minutes a day, adapts to your level', href: '/practice' },
  { cat: 'prep', icon: '⏱️', title: 'Full Mock Tests', desc: 'Timed, exam-style aptitude mocks', href: '/practice/mocks' },
  { cat: 'guides', icon: '🧭', title: 'Off-campus internship playbook', desc: 'The full step-by-step path', href: '/guides/how-to-get-an-off-campus-internship-in-india' },
  { cat: 'guides', icon: '🏛️', title: 'Consulting without an IIM', desc: 'How non-IIM students break in', href: '/guides/consulting-internship-without-an-iim' },
  { cat: 'guides', icon: '🚀', title: "Founder's Office roles", desc: 'What they are and how to land one', href: '/guides/founders-office-roles-for-freshers' },
  { cat: 'guides', icon: '👀', title: 'Did they read your email?', desc: 'Track opens on your outreach', href: '/guides/how-to-know-if-someone-read-your-email' },
]
