'use client'

/*
  Shared brand kit for the 2026 redesign (landing page look): warm paper background, ink text,
  logo blue as the only strong colour, Bricolage Grotesque headlines (oversized, tight), Instrument
  Sans body, mono section labels, pill buttons. Pages rebuilt in this style render <BrandStyles />
  once and use the components below, so every page stays consistent.
*/

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'

export const BRAND_CSS = `
  .bc { --bg:#FBF8F1; --tint:#F4EFE4; --card:#FFFFFF; --ink:#121212; --ink2:#57534B; --line:#E6E0D3;
    --brand:#2B50E8; --brand-dark:#1D3AB5; --brand-soft:#DCE4FF; --green:#0F7A55; --green-soft:#DDF3E6;
    --peach:#FFE2D1; --lilac:#E8E2FF; --mark:#BFD0FF;
    --display:var(--font-display), 'Bricolage Grotesque', system-ui, sans-serif; --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif;
    --mono:var(--font-geist-mono), ui-monospace, monospace;
    background:var(--bg); color:var(--ink); font-family:var(--body); font-size:16px; overflow-x:clip; -webkit-font-smoothing:antialiased; min-height:100vh; }
  .bc *, .bc *::before, .bc *::after { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  .bc a { color:inherit; text-decoration:none; }
  .bc-wrap { max-width:1160px; margin:0 auto; padding:0 20px; }
  .bc-muted { color:var(--ink2); }
  [data-reveal] { opacity:0; transform:translateY(14px); transition:opacity .55s ease, transform .55s ease; }
  [data-reveal].in { opacity:1; transform:none; }
  @media (prefers-reduced-motion:reduce) { [data-reveal] { opacity:1; transform:none; transition:none; } }

  .bc-label { font-family:var(--mono); font-size:12px; font-weight:500; letter-spacing:.14em; text-transform:uppercase; color:var(--ink2); margin-bottom:16px; display:flex; align-items:center; gap:8px; }
  .bc-live { width:8px; height:8px; border-radius:50%; background:#16A34A; box-shadow:0 0 0 0 rgba(22,163,74,.5); animation:bc-pulse 2s infinite; }
  @keyframes bc-pulse { 70% { box-shadow:0 0 0 7px rgba(22,163,74,0) } 100% { box-shadow:0 0 0 0 rgba(22,163,74,0) } }
  .bc-h1 { font-family:var(--display); font-weight:800; font-size:clamp(48px, 7.4vw, 100px); line-height:.94; letter-spacing:-0.05em; margin:6px 0 22px; }
  .bc-h2 { font-family:var(--display); font-weight:800; font-size:clamp(36px, 5.4vw, 68px); line-height:.98; letter-spacing:-0.045em; }
  .bc-h3 { font-family:var(--display); font-weight:800; font-size:clamp(24px, 2.8vw, 32px); line-height:1.05; letter-spacing:-0.03em; }
  .bc-mark { background:linear-gradient(transparent 62%, var(--mark) 62%, var(--mark) 92%, transparent 92%); padding:0 .06em; -webkit-box-decoration-break:clone; box-decoration-break:clone; }
  .bc-lead { font-size:clamp(17.5px, 1.7vw, 20px); line-height:1.55; color:var(--ink2); max-width:560px; }
  .bc-body { font-size:17px; line-height:1.6; color:var(--ink2); max-width:600px; }
  .bc-fine { font-size:13.5px; color:var(--ink2); margin-top:12px; }
  .bc-textlink { background:none; border:none; font:inherit; font-weight:700; color:var(--brand); cursor:pointer; white-space:nowrap; }
  .bc-textlink:hover { text-decoration:underline; text-underline-offset:3px; }

  .bc-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:12px 22px; border-radius:100px; font-family:var(--body); font-weight:700; font-size:15.5px;
    cursor:pointer; border:1.5px solid transparent; transition:background .15s, border-color .15s, transform .1s; white-space:nowrap; }
  .bc-btn:active { transform:translateY(1px); }
  .bc-btn-sm { padding:9px 16px; font-size:14.5px; }
  .bc-btn-lg { padding:16px 26px; font-size:16.5px; }
  .bc-btn-primary { background:var(--brand); color:#fff !important; }
  .bc-btn-primary:hover { background:var(--brand-dark); }
  .bc-btn-outline { background:transparent; color:var(--ink); border-color:var(--ink); }
  .bc-btn-outline:hover { background:var(--ink); color:#fff !important; }
  .bc-btn-white { background:#fff; color:var(--brand-dark) !important; }
  .bc-btn-ghost { background:transparent; color:#fff !important; border-color:rgba(255,255,255,0.55); }
  .bc-btn-ghost:hover { border-color:#fff; }
  .bc-cta-row { display:flex; gap:12px; flex-wrap:wrap; margin-top:28px; }
  @media (max-width:520px) { .bc-hero .bc-cta-row .bc-btn { width:100%; } }

  .bc-nav { position:sticky; top:0; z-index:100; background:rgba(251,248,241,0.9); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); border-bottom:1px solid transparent; transition:border-color .2s; }
  .bc-nav.scrolled { border-color:var(--line); }
  .bc-nav-in { display:flex; align-items:center; justify-content:space-between; gap:16px; height:68px; }
  .bc-logo { display:inline-flex; align-items:center; gap:9px; font-family:var(--display); font-weight:800; font-size:19px; letter-spacing:-0.02em; }
  .bc-logo-mark { width:30px; height:30px; border-radius:9px; background:var(--brand); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:17px; font-weight:800; }
  .bc-nav-links { display:flex; align-items:center; gap:26px; font-size:15px; font-weight:600; }
  .bc-nav-links > a:hover { color:var(--brand); }
  @media (max-width:900px) { .bc-hide-md { display:none; } }
  @media (max-width:520px) { .bc-hide-sm { display:none; } .bc-logo { font-size:17px; } }

  .bc-section { padding:96px 0; }
  .bc-section-tint { background:var(--tint); }
  @media (max-width:640px) { .bc-section { padding:64px 0; } }
  .bc-card { background:var(--card); border:1px solid var(--line); border-radius:22px; }
  .bc-chip { display:inline-block; font-size:12.5px; font-weight:700; padding:4px 11px; border-radius:100px; }
  .bc-chip-blue { background:var(--brand-soft); color:var(--brand-dark); }
  .bc-chip-green { background:var(--green-soft); color:var(--green); }

  .bc-faq { display:flex; flex-direction:column; gap:10px; }
  .bc-faq-item { background:var(--card); border:1px solid var(--line); border-radius:18px; }
  .bc-faq-item button { width:100%; display:flex; justify-content:space-between; align-items:center; gap:16px; padding:18px 20px; background:none; border:none; cursor:pointer;
    font:inherit; font-size:16.5px; font-weight:700; text-align:left; color:var(--ink); }
  .bc-faq-icon { width:28px; height:28px; border-radius:50%; background:var(--tint); display:flex; align-items:center; justify-content:center; font-size:20px; color:var(--brand); transition:transform .2s, background .2s; flex-shrink:0; }
  .bc-faq-item.open .bc-faq-icon { transform:rotate(45deg); background:var(--brand-soft); }
  .bc-faq-a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .25s ease; }
  .bc-faq-item.open .bc-faq-a { grid-template-rows:1fr; }
  .bc-faq-a p { overflow:hidden; color:var(--ink2); font-size:15.5px; line-height:1.65; padding:0 20px; }
  .bc-faq-item.open .bc-faq-a p { padding-bottom:18px; }

  .bc-final { background:var(--brand); color:#fff; padding:96px 0; }
  .bc-final-h { font-family:var(--display); font-weight:800; font-size:clamp(44px, 7vw, 96px); line-height:.94; letter-spacing:-0.05em; max-width:900px; }
  .bc-final-h span { color:var(--mark); }

  .bc-footer { background:var(--ink); color:#fff; padding:56px 0 28px; }
  .bc-footer-top { display:flex; justify-content:space-between; gap:40px; flex-wrap:wrap; }
  .bc-footer-cols { display:grid; grid-template-columns:repeat(3, minmax(140px, auto)); gap:32px; }
  @media (max-width:640px) { .bc-footer-cols { grid-template-columns:1fr 1fr; } }
  .bc-footer-cols a { display:block; font-size:14px; opacity:.7; margin-top:9px; }
  .bc-footer-cols a:hover { opacity:1; }
  .bc-footer-h { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; opacity:.5; }
  .bc-footer-bottom { display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-top:44px; padding-top:20px; border-top:1px solid rgba(255,255,255,0.12); font-size:13px; opacity:.55; }

  .bc-mbar { display:none; position:fixed; left:0; right:0; bottom:0; z-index:90; gap:8px; padding:10px 12px calc(10px + env(safe-area-inset-bottom));
    background:rgba(251,248,241,0.97); border-top:1px solid var(--line); backdrop-filter:blur(10px); }
  @media (max-width:768px) { .bc-mbar { display:flex; } .bc-footer { padding-bottom:100px; } .wa-float { bottom:84px !important; right:14px !important; } }
`

export function BrandStyles() {
  return <style>{BRAND_CSS}</style>
}

/** Adds .in to [data-reveal] elements as they scroll into view. */
export function useReveal() {
  useEffect(() => {
    const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target) } }), { threshold: 0.08 })
    document.querySelectorAll('[data-reveal]').forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [])
}

export function Label({ children, live }: { children: ReactNode; live?: boolean }) {
  return <div className="bc-label">{live && <span className="bc-live" aria-hidden />}{children}</div>
}

export function BrandNav({ links, cta }: { links: { label: string; href: string }[]; cta: ReactNode }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 16)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <nav className={`bc-nav${scrolled ? ' scrolled' : ''}`}>
      <div className="bc-wrap bc-nav-in">
        <Link href="/" className="bc-logo" aria-label="Beyond Campus home"><span className="bc-logo-mark">B</span>Beyond Campus</Link>
        <div className="bc-nav-links">
          {links.map(l => <a key={l.href} href={l.href} className="bc-hide-md">{l.label}</a>)}
          {cta}
        </div>
      </div>
    </nav>
  )
}

export function BrandFaq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="bc-faq">
      {items.map((f, i) => (
        <div key={f.q} className={`bc-faq-item${open === i ? ' open' : ''}`}>
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
            <span>{f.q}</span><span className="bc-faq-icon" aria-hidden>+</span>
          </button>
          <div className="bc-faq-a"><p>{f.a}</p></div>
        </div>
      ))}
    </div>
  )
}

export function BrandFooter() {
  return (
    <footer className="bc-footer">
      <div className="bc-wrap">
        <div className="bc-footer-top">
          <div>
            <div className="bc-logo" style={{ color: '#fff' }}><span className="bc-logo-mark">B</span>Beyond Campus</div>
            <p style={{ fontSize: 14, opacity: 0.6, marginTop: 10, maxWidth: 300, lineHeight: 1.6 }}>Off-campus jobs and internships for non-tech students in India.</p>
          </div>
          <div className="bc-footer-cols">
            <div>
              <div className="bc-footer-h">Programs</div>
              <Link href="/cohort">Placement Cohort</Link><Link href="/summer">Internship Cohort</Link><Link href="/book">Strategy session</Link><Link href="/results">Student results</Link>
            </div>
            <div>
              <div className="bc-footer-h">Free tools</div>
              <Link href="/resources/resume-roast">Resume review</Link><Link href="/job-tracker">Job tracker</Link><Link href="/aptitude">Aptitude practice</Link><Link href="/read-receipts">Email tracker</Link><Link href="/resources/cold-email-pack">Cold email templates</Link>
            </div>
            <div>
              <div className="bc-footer-h">Learn</div>
              <Link href="/guides">Career guides</Link><Link href="/hiring">Hiring guides</Link><Link href="/jobs">Jobs feed</Link><Link href="/resources/consulting">Consulting casebooks</Link><Link href="/resources/finance-handbooks">Finance handbooks</Link><Link href="/free">All free resources</Link>
            </div>
          </div>
        </div>
        <div className="bc-footer-bottom">
          <span>© {new Date().getFullYear()} Beyond Campus</span>
          <span>beyond-campus.in</span>
        </div>
      </div>
    </footer>
  )
}
