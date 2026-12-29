'use client'

import { refreshResourceAccess } from '@/lib/resourceAccess'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { BrandStyles, BrandNav, BrandFooter, BrandFaq, Label, useReveal } from '@/app/components/brand'
import { LogoMarquee, FaceProof, StudentQuotes } from '@/app/components/ProofKit'

/*
  /free: every free tool, ordered the way a job hunt actually runs (plan → resume → outreach →
  organise → interview), so the page is a path, not a pile. Psychology used on purpose:
  - endowed progress: "Found your toolkit" is already ticked, so nobody starts at zero
  - goal gradient: tools you open are remembered (localStorage) and fill your progress card
  - one strong colour, one primary action per block; the ₹299 pack is the only paid ask
*/

type Stage = 'plan' | 'resume' | 'outreach' | 'organise' | 'interview'
type Tone = 'blue' | 'peach' | 'green' | 'lilac' | 'tint'
type Tool = { id: string; stage: Stage; icon: string; name: string; desc: string; href: string; meta: string; access?: string; proof?: string; tone: Tone; pack?: boolean }

const STAGES: { id: Stage; no: string; label: string; title: string; mark: string; sub: string }[] = [
  { id: 'plan', no: '01', label: 'The plan', title: 'Know how off-campus', mark: 'actually works.', sub: 'Most students apply on portals and wait. Offers come from people. Start with the playbook.' },
  { id: 'resume', no: '02', label: 'Resume', title: 'Get a resume that', mark: 'gets shortlisted.', sub: 'Recruiters skim for about six seconds. Make those six seconds count.' },
  { id: 'outreach', no: '03', label: 'Outreach', title: 'Reach people,', mark: 'not portals.', sub: 'A short, specific message to the right person beats a hundred blind applications.' },
  { id: 'organise', no: '04', label: 'Organise', title: 'Never lose', mark: 'a lead again.', sub: 'Most replies come after a follow-up. Track every application so none slips.' },
  { id: 'interview', no: '05', label: 'Interview', title: 'Walk in', mark: 'prepared.', sub: 'Aptitude tests, Excel rounds and case interviews, practised before the day.' },
]

const TOOLS: Tool[] = [
  { id: 'playbook', stage: 'plan', icon: '🧭', name: 'Off-Campus Playbook', tone: 'lilac', href: '/guides/how-to-get-an-off-campus-internship-in-india',
    desc: 'How to find companies, where openings really show up, when to email or DM, how to follow up and turn a reply into an offer.', meta: 'Free · No sign-up', access: 'Plus guides on cold emails, consulting and Founder\'s Office roles' },
  { id: 'roast', stage: 'resume', icon: '🔥', name: 'Resume Roast', tone: 'peach', href: '/resources/resume-roast',
    desc: 'An honest score, a section-by-section breakdown, rewritten bullets and an ATS check. In about 30 seconds.', meta: 'AI · No sign-up', proof: '3,200+ resumes roasted' },
  { id: 'builder', stage: 'resume', icon: '📝', name: 'Resume Builder', tone: 'blue', href: '/resources/resume-builder',
    desc: 'Build a clean, ATS-friendly one-page resume section by section, then download it.', meta: 'Free' },
  { id: 'templates', stage: 'resume', icon: '📄', name: 'Resume Templates', tone: 'tint', href: '/resources/resume-templates', pack: true,
    desc: 'Six proven formats: LSE, IIM, DU, Startup, Finance and Marketing.', meta: 'ATS-friendly', access: '1 free · all 6 with the pack' },
  { id: 'guide', stage: 'resume', icon: '📘', name: 'Resume Guide', tone: 'tint', href: '/resources/resume-guide', pack: true,
    desc: 'Seven chapters on writing a resume for consulting, finance, Founder\'s Office and startup roles, with a 10-minute checklist.', meta: '7 chapters', access: '1 chapter free · all 7 with the pack' },
  { id: 'cold-email', stage: 'outreach', icon: '✉️', name: 'Cold Email Pack', tone: 'blue', href: '/resources/cold-email-pack', pack: true,
    desc: '50 templates for internships and 50 for full-time jobs: HRs, hiring managers, founders, alumni, follow-ups and subject lines.', meta: '100 templates · Internships + jobs', access: 'Free samples in every category · all 100 with the pack' },
  { id: 'linkedin', stage: 'outreach', icon: '💬', name: 'LinkedIn DM Scripts', tone: 'tint', href: '/resources/linkedin-scripts', pack: true,
    desc: '20 short messages that start real conversations with HRs, founders, alumni and hiring managers.', meta: '20 scripts', access: '4 free with your email · all 20 with the pack' },
  { id: 'receipts', stage: 'outreach', icon: '📬', name: 'Email Tracker', tone: 'green', href: '/read-receipts',
    desc: 'See the moment a recruiter opens your email, and how many times they come back to it. Works with Gmail.', meta: 'Free · No extension' },
  { id: 'tracker', stage: 'organise', icon: '🎯', name: 'Job Tracker', tone: 'blue', href: '/job-tracker',
    desc: 'Every application on one board, follow-up reminders so companies don\'t forget you, AI that drafts your emails, and streaks that keep you going.', meta: 'Free forever · Google sign-in' },
  { id: 'aptitude', stage: 'interview', icon: '🧮', name: 'Aptitude Practice', tone: 'green', href: '/aptitude',
    desc: 'Ten questions a day at your level, for the online tests most companies screen with.', meta: 'Free · Adapts to you' },
  { id: 'excel', stage: 'interview', icon: '📊', name: 'Excel Interview Prep', tone: 'tint', href: '/resources/excel-interview-prep',
    desc: '47 most-asked Excel questions for analyst, ops and finance roles. VLOOKUP, pivots, dashboards, shortcuts, with quiz mode.', meta: '47 questions · Cheat sheet' },
  { id: 'toolkit', stage: 'interview', icon: '🛠️', name: 'Career Toolkit', tone: 'peach', href: '/resources/career-toolkit',
    desc: 'Skill maps, project ideas and ready resume bullets for 15 roles. Know what to build before you apply.', meta: '15 roles · 50+ projects' },
  { id: 'handbooks', stage: 'interview', icon: '📗', name: 'Finance Handbooks', tone: 'blue', href: '/resources/finance-handbooks',
    desc: 'Illustrated handbooks for entry-level finance interviews, in plain English. Start with Accounting: 79 pages, 100 questions answered.', meta: 'PDF · No sign-up', access: 'Handbook 1 is free' },
  { id: 'consulting', stage: 'interview', icon: '📚', name: 'Consulting Casebooks', tone: 'lilac', href: '/resources/consulting',
    desc: 'Casebooks from IIM A, B, C and L, ISB and BITSoM, plus the SRCC guesstimate book.', meta: 'Direct download', proof: '3,200+ downloads' },
]

const PACK = [
  'All 100 cold email templates (50 internship, 50 job)',
  'All 20 LinkedIn DM scripts',
  'All 6 resume templates',
  'The full 7-chapter resume guide',
  'Personalised company target list',
  'Job Tracker Pro: unlimited AI writing and full analytics',
]

const FAQ = [
  { q: 'Are these tools really free?', a: 'Yes. The resume roast, builder, email tracker, job tracker, aptitude practice, Excel prep, career toolkit, casebooks and playbook are free to use. The cold email pack, LinkedIn scripts, resume guide and templates each show a free sample, and the ₹299 pack unlocks all of them.' },
  { q: 'Do I need to sign up?', a: 'Most tools work without signing up. The job tracker and email tracker ask you to sign in with Google, so your data is saved to your account.' },
  { q: 'What exactly do I get for ₹299?', a: 'All 100 cold email templates (50 for internships, 50 for jobs), all 20 LinkedIn DM scripts, all 6 resume templates, the full 7-chapter resume guide, a personalised company target list, and Job Tracker Pro with unlimited AI writing and full analytics. One payment, no subscription.' },
  { q: 'I bought the pack. How do I get it on another device?', a: 'Sign in with the same email you used to pay. Everything unlocks automatically, on any device.' },
  { q: 'I want someone to guide me, not just tools.', a: 'Book a 1:1 strategy session for ₹549, or join the Placement Cohort for a mentor every week until you are placed. The session amount is credited if you join the cohort within 30 days.' },
]

const OPENED_KEY = 'bc_free_opened'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function FreePage() {
  useReveal()
  const [payLoading, setPayLoading] = useState(false)
  const [paid, setPaid] = useState(false)
  const [opened, setOpened] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [payErr, setPayErr] = useState('')

  useEffect(() => {
    // read saved state after mount (async, so SSR markup matches the first client render)
    Promise.resolve().then(() => {
      if (localStorage.getItem('resourcePackUnlocked') === 'true') setPaid(true)
      try { setOpened(JSON.parse(localStorage.getItem(OPENED_KEY) || '[]')) } catch {}
      setEmail(localStorage.getItem('userEmail') || '')
    })
    if (!document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')) {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      document.body.appendChild(script)
    }
    refreshResourceAccess().then(r => {
      if (!r) return
      setPaid(r.full)
      const saved = localStorage.getItem('userEmail')
      if (saved) setEmail(e => e || saved)
    })
  }, [])

  const markOpened = (id: string) => {
    if (opened.includes(id)) return
    const next = [...opened, id]
    setOpened(next)
    try { localStorage.setItem(OPENED_KEY, JSON.stringify(next)) } catch {}
  }

  const handleUnlockPack = async () => {
    const e = email.trim()
    if (!EMAIL_RE.test(e)) { setPayErr('Add your email first. It\'s how your access follows you to any device.'); return }
    setPayErr('')
    setPayLoading(true)
    try {
      const res = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: 'resource_pack' }),
      })
      const { orderId, amount, key } = await res.json()
      new window.Razorpay({
        key,
        amount,
        currency: 'INR',
        order_id: orderId,
        name: 'Beyond Campus',
        description: 'Resource Pack: everything unlocked',
        prefill: { email: e },
        theme: { color: '#2B50E8' },
        handler: async (response: { razorpay_payment_id: string }) => {
          await fetch('/api/save-resource-purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: e, paymentId: response.razorpay_payment_id }),
          }).catch(() => {})
          localStorage.setItem('resourcePackUnlocked', 'true')
          localStorage.setItem('userEmail', e)
          setPaid(true)
        },
      }).open()
    } catch {
      setPayErr('Couldn\'t open the payment window. Check your connection and try again.')
    } finally {
      setPayLoading(false)
    }
  }

  const stageDone = (s: Stage) => TOOLS.some(t => t.stage === s && opened.includes(t.id))
  const doneStages = STAGES.filter(s => stageDone(s.id)).length
  const steps = 1 + STAGES.length // "found your toolkit" is already done
  const pct = Math.round(((1 + doneStages) / steps) * 100)
  const nextStage = STAGES.find(s => !stageDone(s.id))

  return (
    <main className="bc fr">
      <BrandStyles />
      <style>{FR_CSS}</style>

      <BrandNav
        links={[{ label: 'Placement Cohort', href: '/cohort' }, { label: 'Results', href: '/results' }, { label: 'Guides', href: '/guides' }]}
        cta={paid
          ? <Link href="/dashboard" className="bc-btn bc-btn-outline bc-btn-sm">My dashboard</Link>
          : <a href="#pack" className="bc-btn bc-btn-primary bc-btn-sm">Unlock all · ₹299</a>}
      />

      {/* HERO */}
      <section className="bc-wrap fr-hero">
        <div>
          <Label live>Free toolkit · {TOOLS.length} tools · no catch</Label>
          <h1 className="bc-h1 fr-h1">Everything you need to get hired. <span className="bc-mark">Free.</span></h1>
          <p className="bc-lead">
            No placement cell behind you? That&apos;s not a verdict, it&apos;s a starting point. These are the same tools our cohort students use to land off-campus offers, laid out in the order you&apos;ll need them.
          </p>
          <div className="bc-cta-row">
            <a href={`#${nextStage?.id || 'plan'}`} className="bc-btn bc-btn-primary bc-btn-lg">{doneStages ? 'Continue where you left off ↓' : 'Start with step 1 ↓'}</a>
            {!paid && <a href="#pack" className="bc-btn bc-btn-outline bc-btn-lg">See the ₹299 pack</a>}
          </div>
          <div style={{ marginTop: 30 }}><FaceProof /></div>
          <div className="fr-proof">
            <span><b>3,200+</b> resumes roasted</span>
            <span><b>50</b> cold email templates</span>
            <span><b>47</b> Excel questions</span>
          </div>
        </div>

        <aside className="fr-progress" aria-label="Your toolkit progress">
          <div className="fr-prog-top">
            <span className="fr-k">Your job hunt kit</span>
            <span className={`fr-pill${pct === 100 ? ' done' : ''}`}>{pct === 100 ? 'Complete ✓' : `${pct}% set up`}</span>
          </div>
          <div className="fr-bar"><span style={{ width: `${pct}%` }} /></div>
          <ol className="fr-steps">
            <li className="done"><span className="fr-dot">✓</span><div><b>Found your toolkit</b><small>You&apos;re already ahead of most of your batch.</small></div></li>
            {STAGES.map(s => {
              const done = stageDone(s.id)
              const isNext = !done && s.id === nextStage?.id
              return (
                <li key={s.id} className={done ? 'done' : isNext ? 'next' : ''}>
                  <span className="fr-dot">{done ? '✓' : Number(s.no)}</span>
                  <div>
                    <a href={`#${s.id}`}><b>{s.label}</b></a>
                    <small>{done ? 'Started. Nice.' : isNext ? 'Up next' : `${TOOLS.filter(t => t.stage === s.id).length} tool${TOOLS.filter(t => t.stage === s.id).length > 1 ? 's' : ''}`}</small>
                  </div>
                  {isNext && <a href={`#${s.id}`} className="fr-go" aria-label={`Go to ${s.label}`}>→</a>}
                </li>
              )
            })}
          </ol>
          <p className="fr-note">Open a tool and it ticks off here. Saved on this device.</p>
        </aside>
      </section>

      {/* PROOF: real companies, same claim as the landing page */}
      <div className="bc-wrap" style={{ paddingBottom: 72 }}><LogoMarquee /></div>

      {/* STAGES */}
      {STAGES.map((s, si) => (
        <section key={s.id} id={s.id} className={`fr-stage${si % 2 ? ' bc-section-tint' : ''}`}>
          <div className="bc-wrap">
            <div className="fr-stage-head" data-reveal>
              <Label>{s.no} · {s.label}</Label>
              <h2 className="bc-h2 fr-h2">{s.title} <span className="bc-mark">{s.mark}</span></h2>
              <p className="bc-body">{s.sub}</p>
            </div>
            <div className={`fr-grid n${TOOLS.filter(t => t.stage === s.id).length}`}>
              {TOOLS.filter(t => t.stage === s.id).map(t => {
                const isOpened = opened.includes(t.id)
                return (
                  <Link key={t.id} href={t.href} className={`fr-tool tone-${t.tone}`} onClick={() => markOpened(t.id)} data-reveal>
                    <div className="fr-tool-top">
                      <span className="fr-ic" aria-hidden>{t.icon}</span>
                      <div className="fr-tags">
                        {t.pack && paid ? <span className="bc-chip bc-chip-green">Unlocked ✓</span> : <span className="bc-chip bc-chip-blue">Free</span>}
                        {isOpened && <span className="fr-opened">Opened ✓</span>}
                      </div>
                    </div>
                    <h3 className="fr-tool-h">{t.name}</h3>
                    <p className="fr-tool-p">{t.desc}</p>
                    <div className="fr-tool-foot">
                      <div>
                        <div className="fr-meta">{t.meta}{t.proof && <> · <b>{t.proof}</b></>}</div>
                        {t.access && !(t.pack && paid) && <div className="fr-access">{t.access}</div>}
                      </div>
                      <span className="fr-arrow" aria-hidden>→</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>
      ))}

      {/* TRUST: real students, their own words */}
      <section className="fr-stage bc-section-tint">
        <div className="bc-wrap">
          <div className="fr-stage-head" data-reveal>
            <Label>Who built this</Label>
            <h2 className="bc-h2 fr-h2">Made by the team <span className="bc-mark">behind these offers.</span></h2>
            <p className="bc-body">Every tool here comes out of our 1:1 work with students from colleges like yours. This is what some of them told us.</p>
          </div>
          <StudentQuotes />
          <div style={{ marginTop: 22 }}><Link href="/results" className="bc-textlink">See all our students&apos; results →</Link></div>
        </div>
      </section>

      {/* PACK */}
      <section id="pack" className="fr-pack-sec">
        <div className="bc-wrap">
          <div className="fr-pack" data-reveal>
            <div>
              <Label><span style={{ color: 'rgba(255,255,255,.75)' }}>The resource pack · one-time ₹299</span></Label>
              <h2 className="fr-pack-h">The free tools get you started. <span>The pack gets you everything.</span></h2>
              <p className="fr-pack-p">One payment, no subscription. Unlocks every template, script and chapter above, plus Job Tracker Pro. All of it for less than a single 1:1 strategy session (₹549).</p>
              {paid ? (
                <div className="fr-paid"><span>✓</span><div><b>You own the pack.</b><small>Everything above is unlocked. Sign in with the same email on any device.</small></div></div>
              ) : (
                <div className="fr-buy">
                  <label htmlFor="fr-email" className="fr-buy-l">Your email, so access follows you to any device</label>
                  <div className="fr-buy-row">
                    <input id="fr-email" type="email" inputMode="email" autoComplete="email" placeholder="you@gmail.com" value={email}
                      onChange={e => { setEmail(e.target.value); setPayErr('') }} />
                    <button className="bc-btn bc-btn-white bc-btn-lg" onClick={handleUnlockPack} disabled={payLoading}>
                      {payLoading ? 'Opening…' : 'Unlock everything · ₹299'}
                    </button>
                  </div>
                  {payErr && <p className="fr-err" role="alert">{payErr}</p>}
                  <p className="fr-fine">Instant access · Secure payment by Razorpay · Already bought? Just sign in with that email.</p>
                </div>
              )}
            </div>
            <ul className="fr-pack-list">
              {PACK.map(p => <li key={p}><span>✓</span>{p}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* NEXT STEP */}
      <section className="bc-section bc-section-tint">
        <div className="bc-wrap fr-human">
          <div data-reveal>
            <Label>When tools aren&apos;t enough</Label>
            <h2 className="bc-h2">Want someone to <span className="bc-mark">run this with you?</span></h2>
            <p className="bc-body" style={{ marginTop: 16 }}>Tools give you the how. A mentor gives you the who: which companies, which people, and what to say to them. Every week, until you&apos;re placed.</p>
          </div>
          <div className="fr-human-cards" data-reveal>
            <Link href="/cohort" className="fr-hc fr-hc-ink">
              <span className="fr-k">Placement Cohort</span>
              <b>1:1 mentor until you&apos;re placed</b>
              <span className="fr-hc-cta">See the cohort →</span>
            </Link>
            <Link href="/book" className="fr-hc">
              <span className="fr-k">Strategy session · ₹549</span>
              <b>One call. A clear plan for your next 30 days.</b>
              <span className="fr-hc-cta">Book a session →</span>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ: answer the objections before they stop someone */}
      <section className="bc-section">
        <div className="bc-wrap fr-faq">
          <div data-reveal>
            <Label>Questions</Label>
            <h2 className="bc-h2">Before you <span className="bc-mark">start.</span></h2>
          </div>
          <BrandFaq items={FAQ} />
        </div>
      </section>

      <BrandFooter />

      {!paid && (
        <div className="bc-mbar">
          <a href="#pack" className="bc-btn bc-btn-primary" style={{ flex: 1 }}>Unlock everything · ₹299</a>
        </div>
      )}
    </main>
  )
}

const FR_CSS = `
  .fr-hero { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,.9fr); gap:56px; align-items:center; padding-top:56px; padding-bottom:88px; }
  .fr-hero > * { min-width:0; }
  .fr-h1 { font-size:clamp(46px, 6.6vw, 88px); }
  .fr-proof { display:flex; flex-wrap:wrap; gap:10px 22px; margin-top:30px; font-size:14.5px; color:var(--ink2); }
  .fr-proof b { color:var(--ink); font-family:var(--display); font-size:17px; }
  @media (max-width:900px) { .fr-hero { grid-template-columns:1fr; gap:40px; padding-top:36px; padding-bottom:64px; } }

  .fr-k { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); }
  .fr-progress { background:#fff; border:1.5px solid var(--ink); border-radius:24px; padding:24px; box-shadow:6px 6px 0 var(--ink); }
  .fr-prog-top { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px; }
  .fr-pill { font-size:12.5px; font-weight:700; padding:4px 11px; border-radius:100px; background:var(--brand-soft); color:var(--brand-dark); white-space:nowrap; }
  .fr-pill.done { background:var(--green-soft); color:var(--green); }
  .fr-bar { height:8px; border-radius:100px; background:var(--tint); overflow:hidden; margin-bottom:18px; }
  .fr-bar span { display:block; height:100%; border-radius:100px; background:var(--brand); transition:width .6s cubic-bezier(.2,.8,.2,1); }
  .fr-steps { list-style:none; display:flex; flex-direction:column; }
  .fr-steps li { display:flex; align-items:center; gap:12px; padding:10px 0; border-top:1px dashed var(--line); }
  .fr-steps li:first-child { border-top:none; }
  .fr-steps li > div { flex:1; min-width:0; }
  .fr-steps b { display:block; font-size:15px; }
  .fr-steps small { display:block; font-size:13px; color:var(--ink2); margin-top:1px; }
  .fr-steps a:hover b { color:var(--brand); }
  .fr-dot { width:28px; height:28px; border-radius:50%; border:1.5px solid var(--ink); display:inline-flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; flex-shrink:0; background:#fff; }
  .fr-steps li.done .fr-dot { background:var(--green); border-color:var(--green); color:#fff; animation:fr-pop .4s ease; }
  .fr-steps li.done b { color:var(--ink2); }
  .fr-steps li.next .fr-dot { background:var(--brand); border-color:var(--brand); color:#fff; }
  .fr-go { width:32px; height:32px; border-radius:50%; background:var(--ink); color:#fff !important; display:inline-flex; align-items:center; justify-content:center; font-weight:800; flex-shrink:0; }
  .fr-note { font-size:12.5px; color:var(--ink2); margin-top:12px; }
  @keyframes fr-pop { 0% { transform:scale(.6) } 60% { transform:scale(1.15) } 100% { transform:scale(1) } }

  .fr-stage { padding:88px 0; scroll-margin-top:60px; }
  @media (max-width:640px) { .fr-stage { padding:60px 0; } }
  .fr-stage-head { margin-bottom:36px; }
  .fr-h2 { font-size:clamp(34px, 4.6vw, 58px); margin-bottom:14px; }
  .fr-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:16px; }
  @media (max-width:520px) { .fr-grid { grid-template-columns:1fr; } }
  @media (min-width:1100px) { .fr-grid.n4 { grid-template-columns:repeat(4, minmax(0,1fr)); } }
  @media (min-width:760px) {
    .fr-grid.n1 { grid-template-columns:1fr; }
    .fr-grid.n1 .fr-tool { display:grid; grid-template-columns:auto minmax(0,1fr) minmax(220px,.55fr); grid-template-rows:auto 1fr; column-gap:28px; padding:30px; }
    .fr-grid.n1 .fr-tool-top { grid-row:1 / 3; flex-direction:column; align-items:flex-start; margin:0; }
    .fr-grid.n1 .fr-ic { width:72px; height:72px; font-size:36px; border-radius:20px; }
    .fr-grid.n1 .fr-tool-h { font-size:30px; align-self:end; }
    .fr-grid.n1 .fr-tool-p { grid-column:2; font-size:16px; max-width:560px; }
    .fr-grid.n1 .fr-tool-foot { grid-column:3; grid-row:1 / 3; flex-direction:column; align-items:flex-start; justify-content:center; margin:0; padding:0 0 0 28px; border-top:none; border-left:1px dashed var(--line); }
    .fr-grid.n1 .fr-tags { justify-content:flex-start; }
  }

  .fr-tool { display:flex; flex-direction:column; background:#fff; border:1.5px solid var(--line); border-radius:24px; padding:24px; transition:transform .15s, box-shadow .15s, border-color .15s; }
  .fr-tool:hover { transform:translate(-2px,-2px); border-color:var(--ink); box-shadow:5px 5px 0 var(--ink); }
  .fr-tool:focus-visible { outline:3px solid var(--brand); outline-offset:3px; }
  .fr-tool-top { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:18px; }
  .fr-ic { width:52px; height:52px; border-radius:16px; display:inline-flex; align-items:center; justify-content:center; font-size:26px; background:var(--tint); }
  .tone-blue .fr-ic { background:var(--brand-soft); } .tone-peach .fr-ic { background:var(--peach); }
  .tone-green .fr-ic { background:var(--green-soft); } .tone-lilac .fr-ic { background:var(--lilac); }
  .fr-tags { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:6px; }
  .fr-opened { font-size:12px; font-weight:700; color:var(--green); padding:4px 0; }
  .fr-tool-h { font-family:var(--display); font-weight:800; font-size:24px; letter-spacing:-0.03em; line-height:1.1; margin-bottom:8px; }
  .fr-tool-p { font-size:15px; line-height:1.6; color:var(--ink2); flex:1; }
  .fr-tool-foot { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; margin-top:20px; padding-top:16px; border-top:1px dashed var(--line); }
  .fr-meta { font-size:13px; font-weight:600; color:var(--ink); }
  .fr-meta b { color:var(--green); }
  .fr-access { font-size:12.5px; color:var(--ink2); margin-top:3px; }
  .fr-arrow { width:40px; height:40px; border-radius:50%; background:var(--ink); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-weight:800; flex-shrink:0; transition:background .15s, transform .15s; }
  .fr-tool:hover .fr-arrow { background:var(--brand); transform:translateX(3px); }

  .fr-pack-sec { padding:24px 0 96px; scroll-margin-top:60px; }
  .fr-pack { background:var(--brand); color:#fff; border-radius:32px; padding:clamp(28px, 5vw, 56px); display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:44px; align-items:center; }
  .fr-pack > * { min-width:0; }
  @media (max-width:900px) { .fr-pack { grid-template-columns:1fr; gap:28px; } }
  .fr-pack .bc-label { color:rgba(255,255,255,.75); }
  .fr-pack-h { font-family:var(--display); font-weight:800; font-size:clamp(32px, 4.4vw, 54px); line-height:1; letter-spacing:-0.045em; }
  .fr-pack-h span { color:var(--mark); }
  .fr-pack-p { font-size:17px; line-height:1.6; opacity:.88; margin-top:16px; max-width:520px; }
  .fr-buy { margin-top:26px; }
  .fr-buy-l { display:block; font-size:13.5px; font-weight:600; opacity:.85; margin-bottom:8px; }
  .fr-buy-row { display:flex; gap:10px; flex-wrap:wrap; }
  .fr-buy-row input { flex:1 1 220px; min-width:0; padding:15px 18px; border-radius:100px; border:1.5px solid rgba(255,255,255,.5); background:rgba(255,255,255,.12); color:#fff; font:inherit; font-size:16px; outline:none; }
  .fr-buy-row input::placeholder { color:rgba(255,255,255,.6); }
  .fr-buy-row input:focus { border-color:#fff; background:rgba(255,255,255,.18); }
  .fr-buy-row .bc-btn:disabled { opacity:.7; cursor:wait; }
  @media (max-width:520px) { .fr-buy-row .bc-btn { width:100%; } }
  .fr-err { margin-top:10px; font-size:14px; font-weight:600; background:#fff; color:#B42318; padding:8px 14px; border-radius:12px; display:inline-block; }
  .fr-fine { font-size:13px; opacity:.75; margin-top:12px; }
  .fr-paid { display:flex; gap:14px; align-items:center; margin-top:26px; background:#fff; color:var(--ink); border-radius:20px; padding:16px 18px; }
  .fr-paid > span { width:40px; height:40px; border-radius:50%; background:var(--green); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-weight:800; flex-shrink:0; }
  .fr-paid small { display:block; color:var(--ink2); font-size:13.5px; margin-top:2px; }
  .fr-pack-list { list-style:none; background:rgba(255,255,255,.1); border:1px solid rgba(255,255,255,.22); border-radius:24px; padding:10px 22px; }
  .fr-pack-list li { display:flex; gap:12px; align-items:center; padding:13px 0; font-weight:600; font-size:15.5px; border-top:1px solid rgba(255,255,255,.16); }
  .fr-pack-list li:first-child { border-top:none; }
  .fr-pack-list li span { width:24px; height:24px; border-radius:50%; background:#fff; color:var(--brand); display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; flex-shrink:0; }

  .fr-faq { display:grid; grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr); gap:48px; align-items:start; }
  .fr-faq > * { min-width:0; }
  @media (max-width:900px) { .fr-faq { grid-template-columns:1fr; gap:24px; } }
  .fr-human { display:grid; grid-template-columns:minmax(0,1.1fr) minmax(0,1fr); gap:48px; align-items:center; }
  .fr-human > * { min-width:0; }
  @media (max-width:900px) { .fr-human { grid-template-columns:1fr; gap:28px; } }
  .fr-human-cards { display:grid; gap:14px; }
  .fr-hc { display:flex; flex-direction:column; gap:8px; background:#fff; border:1.5px solid var(--line); border-radius:24px; padding:22px 24px; transition:transform .15s, box-shadow .15s, border-color .15s; }
  .fr-hc b { font-family:var(--display); font-size:22px; letter-spacing:-0.02em; line-height:1.15; }
  .fr-hc:hover { transform:translate(-2px,-2px); border-color:var(--ink); box-shadow:5px 5px 0 var(--ink); }
  .bc .fr-hc-ink { background:var(--ink); color:#fff; border-color:var(--ink); }
  .fr-hc-ink .fr-k { color:rgba(255,255,255,.6); }
  .fr-hc-ink:hover { box-shadow:5px 5px 0 var(--brand); border-color:var(--ink); }
  .fr-hc-cta { font-weight:700; font-size:14.5px; color:var(--brand); margin-top:4px; }
  .fr-hc-ink .fr-hc-cta { color:var(--mark); }

  @media (prefers-reduced-motion:reduce) { .fr-tool, .fr-hc, .fr-arrow, .fr-bar span { transition:none; } .fr-steps li.done .fr-dot { animation:none; } }
`
