'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BrandStyles, BrandNav, BrandFooter, BrandFaq, Label } from '@/app/components/brand'
import { refreshResourceAccess } from '@/lib/resourceAccess'
import { track } from '@/lib/analytics'
import { FREE_HANDBOOK, HANDBOOKS, HANDBOOKS_PAGE, HANDBOOK_GUIDE, PATHS, type Handbook } from '@/lib/handbooks'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const LOGIN = `/login?next=${encodeURIComponent(HANDBOOKS_PAGE)}`

type RazorpayCtor = new (options: Record<string, unknown>) => { open: () => void }

// Fire-and-forget, so a download never waits on the database.
function countDownload(resourceName: string) {
  const body = JSON.stringify({ resourceName })
  track('handbook_download', { resource: resourceName })
  try {
    if (navigator.sendBeacon?.('/api/track-download', new Blob([body], { type: 'application/json' }))) return
  } catch { /* fall through */ }
  fetch('/api/track-download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
}

export default function HandbooksClient({ ready }: { ready: string[] }) {
  const [paid, setPaid] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [role, setRole] = useState(0)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const isReady = (b: Handbook) => !!b.free || b.files.every(f => ready.includes(f.id))
  const paidBooks = HANDBOOKS.filter(b => !b.free)
  const readyBooks = paidBooks.filter(isReady)
  const allReady = readyBooks.length === paidBooks.length
  const path = PATHS[role]

  useEffect(() => {
    Promise.resolve().then(() => {
      if (localStorage.getItem('resourcePackUnlocked') === 'true') setPaid(true)
      setEmail(localStorage.getItem('userEmail') || '')
    })
    refreshResourceAccess().then(r => {
      if (!r) return
      setPaid(r.full)
      setSignedIn(r.signedIn)
      const saved = localStorage.getItem('userEmail')
      if (saved) setEmail(e => e || saved)
    })
    const src = 'https://checkout.razorpay.com/v1/checkout.js'
    if (!document.querySelector(`script[src="${src}"]`)) {
      const s = document.createElement('script')
      s.src = src
      s.async = true
      document.body.appendChild(s)
    }
  }, [])

  const buy = async () => {
    const e = email.trim()
    if (!EMAIL_RE.test(e)) { setErr('Add your email first. You’ll sign in with it to download.'); return }
    setErr('')
    setBusy(true)
    try {
      const res = await fetch('/api/create-order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'resource_pack' }) })
      const { orderId, amount, key } = await res.json()
      const Razorpay = (window as unknown as { Razorpay: RazorpayCtor }).Razorpay
      new Razorpay({
        key, amount, currency: 'INR', order_id: orderId,
        name: 'Beyond Campus', description: 'Resource Pack: everything unlocked',
        prefill: { email: e }, theme: { color: '#2B50E8' },
        handler: async (r: { razorpay_payment_id: string }) => {
          await fetch('/api/save-resource-purchase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, paymentId: r.razorpay_payment_id }) }).catch(() => {})
          localStorage.setItem('resourcePackUnlocked', 'true')
          localStorage.setItem('userEmail', e)
          setPaid(true)
        },
      }).open()
    } catch {
      setErr('Couldn’t open the payment window. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const faq = [
    { q: 'Who are these for?', a: 'BBA, BCom, economics and other students preparing for a first finance job or internship. No finance background is needed for Handbook 1. The later ones build on it.' },
    { q: 'Which one should I read first?', a: 'Handbook 1, unless your accounting is already strong. Then pick your job in the list above and follow the order.' },
    { q: 'How do I download the paid ones?', a: 'Sign in with the email you used for the ₹299 pack. Every handbook here opens with one tap, on any device. If you’re in a cohort, use the email you enrolled with.' },
    { q: 'I already own the pack. Do I pay again?', a: 'No. The handbooks are part of the pack you already have.' },
    { q: 'Are the numbers up to date?', a: 'Market figures and rules are from late December 2026. Check anything with a date on it again before an interview. This is learning material, not investment, legal or tax advice.' },
  ]

  return (
    <main className="bc hb">
      <BrandStyles />
      <style>{CSS}</style>
      <BrandNav
        links={[{ label: 'All free tools', href: '/free' }, { label: 'Placement Cohort', href: '/cohort' }, { label: 'Results', href: '/results' }]}
        cta={paid && !signedIn
          ? <Link href={LOGIN} className="bc-btn bc-btn-primary bc-btn-sm">Sign in to download</Link>
          : <a href={FREE_HANDBOOK} target="_blank" rel="noopener" className="bc-btn bc-btn-primary bc-btn-sm" onClick={() => countDownload('Finance Handbook 1')}>Handbook 1 · Free</a>}
      />

      <section className="bc-wrap hb-hero">
        <div>
          <Label live>Finance interview prep</Label>
          <h1 className="bc-h1 hb-h1">Finance, explained <span className="bc-mark">like a story.</span></h1>
          <p className="bc-lead">Eight illustrated handbooks for entry-level finance interviews. Plain English, real calculations, and the questions interviewers ask. The first one is free.</p>
          <div className="bc-cta-row">
            <a href={FREE_HANDBOOK} target="_blank" rel="noopener" className="bc-btn bc-btn-primary bc-btn-lg" onClick={() => countDownload('Finance Handbook 1')}>Get Handbook 1 free</a>
            <a href="#order" className="bc-btn bc-btn-outline bc-btn-lg">Which one do I need?</a>
          </div>
          <p className="bc-fine">79 pages · PDF · No sign-up</p>
        </div>
        <div className="hb-fan" aria-hidden>
          {[4, 7, 8].map(n => <Image key={n} src={`/handbooks/cover-${n}.webp`} alt="" width={520} height={735} priority />)}
        </div>
      </section>

      <section id="order" className="bc-section-tint hb-sec">
        <div className="bc-wrap">
          <h2 className="bc-h2 hb-h2">Pick your job. <span className="bc-mark">Get your order.</span></h2>
          <div className="hb-roles" role="group" aria-label="Choose a job">
            {PATHS.map((p, i) => <button key={p.role} type="button" aria-pressed={i === role} className={i === role ? 'on' : ''} onClick={() => setRole(i)}>{p.role}</button>)}
          </div>
          <ol className="hb-path" aria-live="polite">
            {path.order.map(n => {
              const b = HANDBOOKS[n - 1]
              return (
                <li key={n}>
                  <a href={`#handbook-${n}`}>
                    <Image src={`/handbooks/cover-${n}.webp`} alt="" width={520} height={735} />
                    <span><small>Handbook {n}</small><b>{b.title}</b></span>
                  </a>
                </li>
              )
            })}
          </ol>
          <p className="hb-extra">{path.extra} <a href={HANDBOOK_GUIDE} target="_blank" rel="noopener" className="bc-textlink" onClick={() => countDownload('Finance Handbook guide')}>Save this as a one-page PDF</a></p>
        </div>
      </section>

      <section className="hb-sec">
        <div className="bc-wrap">
          <h2 className="bc-h2 hb-h2">All eight</h2>
          <div className="hb-grid">
            {HANDBOOKS.map(b => {
              const ok = isReady(b)
              return (
                <article key={b.no} id={`handbook-${b.no}`} className="hb-card">
                  <Image src={`/handbooks/cover-${b.no}.webp`} alt={`Cover of Handbook ${b.no}, ${b.title}`} width={520} height={735} />
                  <div className="hb-body">
                    <div className="hb-tags">
                      <span className={`bc-chip ${b.free ? 'bc-chip-green' : 'bc-chip-blue'}`}>{b.free ? 'Free' : !ok ? 'Coming soon' : paid ? 'Yours' : 'In the pack'}</span>
                      <small>{b.tag}</small>
                    </div>
                    <h3>{b.no}. {b.title}</h3>
                    <p>{b.desc}</p>
                    <small className="hb-meta">{b.pages} pages{b.workbook ? ` + ${b.workbook}` : ''}</small>
                    <div className="hb-act">
                      {b.free ? (
                        <a href={FREE_HANDBOOK} target="_blank" rel="noopener" className="bc-btn bc-btn-primary bc-btn-sm" onClick={() => countDownload('Finance Handbook 1')}>Open the PDF</a>
                      ) : !ok ? (
                        <span className="hb-soon">We’re adding this one now.</span>
                      ) : paid && signedIn ? (
                        b.files.map((f, i) => <a key={f.id} href={`/api/handbooks/${f.id}`} target="_blank" rel="noopener" className={`bc-btn bc-btn-sm ${i ? 'bc-btn-outline' : 'bc-btn-primary'}`} onClick={() => countDownload(`Finance ${f.label}`)}>{i ? f.label : 'Open the PDF'}</a>)
                      ) : paid ? (
                        <Link href={LOGIN} className="bc-btn bc-btn-primary bc-btn-sm">Sign in to download</Link>
                      ) : (
                        <a href="#pack" className="bc-btn bc-btn-outline bc-btn-sm">Unlock with the pack</a>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {readyBooks.length > 0 && (
        <section id="pack" className="hb-sec hb-pack-sec">
          <div className="bc-wrap">
            <div className="hb-pack">
              {paid ? (
                <>
                  <h2>You own the pack.</h2>
                  <p>{signedIn ? 'Every available handbook above is unlocked. Tap to open.' : 'Sign in with the same email you paid with, and the handbooks above open with one tap.'}</p>
                  {!signedIn && <Link href={LOGIN} className="bc-btn bc-btn-white bc-btn-lg">Sign in to download</Link>}
                </>
              ) : (
                <>
                  <h2>{allReady ? 'Handbooks 2 to 8, with all the workbooks.' : `Handbook${readyBooks.length > 1 ? 's' : ''} ${readyBooks.map(b => b.no).join(', ')}, with the workbooks.`} ₹299.</h2>
                  <p>They’re part of the resource pack, along with 100 cold email templates, 20 LinkedIn scripts, 6 resume templates, the resume guide and Job Tracker Pro. One payment, no subscription.</p>
                  <label htmlFor="hb-email">Your email. You’ll sign in with it to download.</label>
                  <div className="hb-buy">
                    <input id="hb-email" type="email" inputMode="email" autoComplete="email" placeholder="you@gmail.com" value={email} onChange={e => { setEmail(e.target.value); setErr('') }} />
                    <button type="button" className="bc-btn bc-btn-white bc-btn-lg" onClick={buy} disabled={busy}>{busy ? 'Opening…' : 'Unlock everything · ₹299'}</button>
                  </div>
                  {err && <p className="hb-err" role="alert">{err}</p>}
                  <p className="hb-fine">Secure payment by Razorpay. Already bought? <Link href={LOGIN}>Sign in</Link></p>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="hb-sec bc-section-tint">
        <div className="bc-wrap hb-faq">
          <h2 className="bc-h2 hb-h2">Questions</h2>
          <BrandFaq items={readyBooks.length ? faq : [faq[0], faq[1], faq[4]]} />
        </div>
      </section>

      <BrandFooter />
    </main>
  )
}

const CSS = `
  .hb-hero { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:48px; align-items:center; padding-top:52px; padding-bottom:76px; }
  .hb-hero > * { min-width:0; }
  .hb-h1 { font-size:clamp(44px, 6.4vw, 84px); }
  .hb-h2 { font-size:clamp(32px, 4.4vw, 54px); margin-bottom:26px; }
  .hb-fan { position:relative; aspect-ratio:1/1; max-width:480px; width:100%; margin:0 auto; }
  .hb-fan img { position:absolute; width:52%; height:auto; border-radius:14px; box-shadow:0 22px 50px -14px rgba(18,18,18,.45); top:9%; left:24%; }
  .hb-fan img:nth-child(1) { transform:rotate(-11deg) translateX(-40%); }
  .hb-fan img:nth-child(2) { transform:rotate(9deg) translateX(40%); }
  .hb-fan img:nth-child(3) { transform:translateY(5%); }
  @media (max-width:900px) { .hb-hero { grid-template-columns:1fr; gap:30px; padding-top:32px; padding-bottom:52px; } .hb-fan { max-width:340px; } }
  .hb-sec { padding:80px 0; scroll-margin-top:60px; }
  @media (max-width:640px) { .hb-sec { padding:56px 0; } }
  .hb-roles { display:flex; flex-wrap:wrap; gap:8px; }
  .hb-roles button { font:inherit; font-size:15px; font-weight:700; padding:11px 17px; border-radius:100px; border:1.5px solid var(--line); background:#fff; color:var(--ink); cursor:pointer; }
  .hb-roles button:hover { border-color:var(--ink); }
  .hb-roles button.on { background:var(--brand); border-color:var(--brand); color:#fff; }
  .hb-roles button:focus-visible, .hb-path a:focus-visible { outline:3px solid var(--brand); outline-offset:3px; }
  .hb-path { list-style:none; display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:14px; margin-top:26px; }
  .hb-path a { display:flex; align-items:center; gap:14px; background:#fff; border:1.5px solid var(--line); border-radius:18px; padding:12px; height:100%; }
  .hb-path a:hover { border-color:var(--ink); }
  .hb-path img { width:58px; height:auto; border-radius:6px; flex-shrink:0; }
  .hb-path small { display:block; font-size:13px; color:var(--ink2); }
  .hb-path b { font-family:var(--display); font-size:17px; line-height:1.15; letter-spacing:-.02em; }
  @media (max-width:980px) { .hb-path { grid-template-columns:repeat(2, minmax(0,1fr)); } }
  @media (max-width:560px) { .hb-path { grid-template-columns:1fr; } }
  .hb-extra { margin-top:18px; font-size:15.5px; color:var(--ink2); }
  .hb-extra .bc-textlink { color:var(--brand); }
  .hb-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:18px; }
  @media (max-width:900px) { .hb-grid { grid-template-columns:1fr; } }
  .hb-card { display:flex; gap:20px; background:#fff; border:1.5px solid var(--line); border-radius:22px; padding:18px; scroll-margin-top:84px; }
  .hb-card:target { border-color:var(--brand); box-shadow:0 0 0 3px var(--brand-soft); }
  .hb-card > img { width:150px; height:auto; align-self:flex-start; border-radius:10px; flex-shrink:0; box-shadow:0 8px 22px -8px rgba(18,18,18,.35); }
  .hb-body { display:flex; flex-direction:column; min-width:0; flex:1; }
  .hb-tags { display:flex; align-items:center; gap:10px; margin-bottom:9px; }
  .hb-tags small, .hb-meta { font-size:13px; color:var(--ink2); }
  .hb-card h3 { font-family:var(--display); font-weight:800; font-size:23px; line-height:1.08; letter-spacing:-.03em; margin-bottom:7px; }
  .hb-card p { font-size:15px; line-height:1.55; color:var(--ink2); margin-bottom:9px; }
  .hb-act { display:flex; flex-wrap:wrap; gap:8px; margin-top:auto; padding-top:14px; }
  .hb-soon { font-size:14px; font-weight:600; color:var(--ink2); }
  @media (max-width:520px) { .hb-card { gap:14px; padding:14px; } .hb-card > img { width:96px; } .hb-card h3 { font-size:20px; } }
  .hb-pack-sec { padding-top:0; }
  .hb-pack { background:var(--brand); color:#fff; border-radius:30px; padding:clamp(26px, 5vw, 54px); }
  .hb-pack h2 { font-family:var(--display); font-weight:800; font-size:clamp(29px, 4vw, 48px); line-height:1.02; letter-spacing:-.04em; max-width:760px; }
  .hb-pack p { font-size:17px; line-height:1.6; opacity:.92; margin:14px 0 22px; max-width:640px; }
  .hb-pack label { display:block; font-size:14px; font-weight:600; margin-bottom:8px; }
  .hb-buy { display:flex; flex-wrap:wrap; gap:10px; max-width:640px; }
  .hb-buy input { flex:1 1 230px; min-width:0; padding:15px 18px; border-radius:100px; border:1.5px solid rgba(255,255,255,.55); background:rgba(255,255,255,.13); color:#fff; font:inherit; font-size:16px; outline:none; }
  .hb-buy input::placeholder { color:rgba(255,255,255,.7); }
  .hb-buy input:focus { border-color:#fff; }
  .hb-pack p.hb-err { display:inline-block; background:#fff; color:#B42318; font-size:14px; font-weight:600; padding:8px 14px; border-radius:12px; margin:12px 0 0; opacity:1; }
  .hb-pack p.hb-fine { font-size:14px; margin:14px 0 0; }
  .hb-pack p.hb-fine a { text-decoration:underline; }
  .hb-faq { display:grid; grid-template-columns:minmax(0,.6fr) minmax(0,1.4fr); gap:40px; align-items:start; }
  @media (max-width:900px) { .hb-faq { grid-template-columns:1fr; gap:0; } }
`
