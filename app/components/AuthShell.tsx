'use client'

/*
  Shared frame for /login, /signup and /reset-password in the brand kit.
  Left: the form, with nothing else to click (no nav links, so attention stays on finishing).
  Right: what the account gives you (value reminder) and one real student at a time (proof).
  On phones the panel drops below the form in a shorter form.
*/

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BrandStyles } from '@/app/components/brand'
import { RESULTS } from '@/lib/results'

// Students with their own words on the wall, in a fixed order.
const QUOTED = ['karnveer', 'ayushi', 'nida', 'ayush', 'susmita', 'aagman']
  .map(s => RESULTS.find(r => r.slug === s))
  .filter((r): r is (typeof RESULTS)[number] => !!r && !!r.quote)

export function AuthShell({ topRight, children, panelTitle, panelItems }: {
  topRight: ReactNode
  children: ReactNode
  panelTitle: string
  panelItems: { title: string; text: string }[]
}) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI(n => (n + 1) % QUOTED.length), 6500)
    return () => clearInterval(t)
  }, [])
  const r = QUOTED[i]

  return (
    <main className="bc au">
      <BrandStyles />
      <style>{CSS}</style>

      <div className="au-grid">
        <section className="au-left">
          <div className="au-top">
            <Link href="/" className="bc-logo" aria-label="Beyond Campus home"><span className="bc-logo-mark">B</span>Beyond Campus</Link>
            <div className="au-top-r">{topRight}</div>
          </div>
          <div className="au-form">{children}</div>
          <p className="au-legal">Questions? WhatsApp us from the button on any page, or email bookings@beyond-campus.in</p>
        </section>

        <aside className="au-right">
          <div className="au-panel">
            <div className="bc-label" style={{ color: 'rgba(255,255,255,0.7)' }}>{panelTitle}</div>
            <ul className="au-list">
              {panelItems.map(it => (
                <li key={it.title}>
                  <span className="au-tick" aria-hidden>✓</span>
                  <div><strong>{it.title}</strong><span>{it.text}</span></div>
                </li>
              ))}
            </ul>

            {r && (
              <figure key={r.slug} className="au-quote">
                <blockquote>&ldquo;{r.quote}&rdquo;</blockquote>
                <figcaption>
                  {r.photo
                    ? <Image src={r.photo} alt="" width={44} height={44} className="au-av" />
                    : <span className="au-av" />}
                  <div>
                    <strong>{r.name}</strong>
                    <span>{r.role ? `${r.role}, ` : ''}{r.company}</span>
                  </div>
                </figcaption>
              </figure>
            )}
            <div className="au-dots" aria-hidden>
              {QUOTED.map((q, n) => <span key={q.slug} className={n === i ? 'on' : ''} />)}
            </div>
            <Link href="/results" className="au-more">See every student on the results wall →</Link>
          </div>
        </aside>
      </div>
    </main>
  )
}

/** How this browser last signed in ('google' | 'linkedin_oidc' | 'email'), read from localStorage. */
export function useLastAuth() {
  return useSyncExternalStore(
    () => () => {},
    () => { try { return localStorage.getItem('bc_last_auth') } catch { return null } },
    () => null,
  )
}

/** Styled field with a label above it. */
export function Field({ label, aside, ...props }: { label: string; aside?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="au-field">
      <span className="au-field-row"><span>{label}</span>{aside}</span>
      <input {...props} />
    </label>
  )
}

export function OrDivider({ text = 'or use email' }: { text?: string }) {
  return <div className="au-or"><span />{text}<span /></div>
}

const CSS = `
  body:has(.au) .wa-float { display:none !important; }
  .au-grid { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 0.92fr); min-height:100vh; }
  .au-left { display:flex; flex-direction:column; padding:24px 20px 28px; }
  .au-top { display:flex; justify-content:space-between; align-items:center; gap:12px; max-width:440px; width:100%; margin:0 auto; }
  .au-top-r { font-size:14.5px; color:var(--ink2); text-align:right; }
  .au-top-r a { color:var(--brand); font-weight:700; }
  .au-form { flex:1; display:flex; flex-direction:column; justify-content:center; max-width:440px; width:100%; margin:0 auto; padding:48px 0; }
  .au-legal { max-width:440px; width:100%; margin:0 auto; font-size:12.5px; color:var(--ink2); opacity:.8; }

  .au-h { font-family:var(--display); font-weight:800; font-size:clamp(40px, 5vw, 58px); line-height:.96; letter-spacing:-0.05em; margin:4px 0 12px; }
  .au-sub { font-size:16.5px; line-height:1.55; color:var(--ink2); margin-bottom:28px; }
  .au-or { display:flex; align-items:center; gap:12px; margin:22px 0; font-size:13px; color:var(--ink2); }
  .au-or span { flex:1; height:1px; background:var(--line); }
  .au-field { display:block; margin-bottom:14px; }
  .au-field-row { display:flex; justify-content:space-between; align-items:baseline; font-size:14px; font-weight:700; margin-bottom:6px; }
  .au-field input { width:100%; padding:14px 16px; border-radius:14px; border:1.5px solid var(--line); background:#fff; font:inherit; font-size:16px; color:var(--ink); outline:none; transition:border-color .15s, box-shadow .15s; }
  .au-field input:focus { border-color:var(--brand); box-shadow:0 0 0 4px var(--brand-soft); }
  .au-field input::placeholder { color:#A8A196; }
  .au-pw { position:relative; }
  .au-err { background:#FDECEC; color:#A42323; border-radius:12px; padding:11px 14px; font-size:14px; line-height:1.5; margin-bottom:14px; }
  .au-ok { background:var(--green-soft); color:var(--green); border-radius:12px; padding:11px 14px; font-size:14px; line-height:1.5; margin-bottom:14px; }
  .au-submit { width:100%; margin-top:6px; }
  .au-submit:disabled { opacity:.6; cursor:not-allowed; }
  .au-trust { display:flex; flex-wrap:wrap; gap:6px 16px; margin-top:16px; font-size:13px; color:var(--ink2); }
  .au-trust span::before { content:'✓ '; color:var(--green); font-weight:800; }

  .au-right { background:var(--brand); color:#fff; padding:28px; display:flex; align-items:center; justify-content:center; position:sticky; top:0; height:100vh; }
  .au-panel { max-width:460px; width:100%; }
  .au-list { list-style:none; display:flex; flex-direction:column; gap:16px; margin:6px 0 32px; }
  .au-list li { display:flex; gap:12px; align-items:flex-start; }
  .au-list strong { display:block; font-family:var(--display); font-size:20px; letter-spacing:-0.02em; line-height:1.2; }
  .au-list li span:not(.au-tick) { display:block; font-size:15px; line-height:1.5; opacity:.78; margin-top:2px; }
  .au-tick { width:26px; height:26px; border-radius:50%; background:rgba(255,255,255,0.16); display:inline-flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; flex-shrink:0; margin-top:1px; }
  .au-quote { background:#fff; color:var(--ink); border-radius:22px; padding:22px; animation:au-in .45s ease; box-shadow:0 24px 50px -24px rgba(0,0,0,0.45); }
  @keyframes au-in { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:none } }
  .au-quote blockquote { font-size:16px; line-height:1.6; }
  .au-quote figcaption { display:flex; align-items:center; gap:12px; margin-top:16px; }
  .au-quote figcaption strong { display:block; font-size:15px; }
  .au-quote figcaption span { display:block; font-size:13.5px; color:var(--ink2); }
  .au-av { width:44px; height:44px; border-radius:50%; object-fit:cover; object-position:center 25%; background:var(--tint); flex-shrink:0; }
  .au-dots { display:flex; gap:6px; margin:14px 0 18px; }
  .au-dots span { width:7px; height:7px; border-radius:50%; background:rgba(255,255,255,0.35); transition:width .2s, background .2s; }
  .au-dots span.on { width:22px; border-radius:6px; background:#fff; }
  .au-more { font-size:14.5px; font-weight:700; opacity:.85; }
  .au-more:hover { opacity:1; text-decoration:underline; text-underline-offset:3px; }
  @media (prefers-reduced-motion:reduce) { .au-quote { animation:none; } }

  @media (max-width:900px) {
    .au-grid { grid-template-columns:1fr; }
    .au-form { padding:36px 0 32px; justify-content:flex-start; }
    .au-legal { display:none; }
    .au-right { position:static; height:auto; padding:40px 20px 48px; }
    .au-list { margin-bottom:24px; }
  }
`
