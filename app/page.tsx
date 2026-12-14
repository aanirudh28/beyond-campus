'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import LeadCapturePopup from './components/LeadCapturePopup'
import LinkedInPosts from './components/LinkedInPosts'
import { track } from '@/lib/analytics'
import { RESULTS } from '@/lib/results'
import { SESSION_TYPES } from '@/lib/sessions-shared'

/*
  Landing page for one reader: a BBA/BCom student from a college recruiters don't visit, on a phone,
  anxious and sceptical. Order follows their questions: is this for me → has it worked → what happens
  if I join → who helps me → what does it cost / what's the risk → what do I do now.
  One primary action everywhere (free 15-min call); the free resume review is the soft alternative.
  Design: oversized tight headlines, a bento of single-idea tiles, product visuals instead of
  paragraphs, founders' story for trust. Brand blue from the logo is the only strong colour.
*/

// Official colour logos (public/logos/color, sourced from each company's Wikipedia page).
// `h` is the optical height in px inside a fixed tile: wide wordmarks sit lower, square marks taller,
// so every logo reads at the same visual weight.
const COMPANY_LOGOS = [
  { name: 'BCG', src: '/logos/color/bcg.svg', h: 48 },
  { name: 'Bain & Company', src: '/logos/color/bain.svg', h: 17 },
  { name: 'Deloitte', src: '/logos/color/deloitte.svg', h: 22 },
  { name: 'EY', src: '/logos/color/ey.svg', h: 40 },
  { name: 'KPMG', src: '/logos/color/kpmg.svg', h: 30 },
  { name: 'Goldman Sachs', src: '/logos/color/goldman-sachs.svg', h: 34 },
  { name: 'Citi', src: '/logos/color/citi.svg', h: 32 },
  { name: 'American Express', src: '/logos/color/american-express.svg', h: 50 },
  { name: 'S&P Global', src: '/logos/color/snp-global.svg', h: 22 },
  { name: 'Macquarie Group', src: '/logos/color/macquarie.svg', h: 22 },
  { name: 'Aon', src: '/logos/color/aon.svg', h: 26 },
  { name: 'Razorpay', src: '/logos/color/razorpay.svg', h: 24 },
  { name: 'PhonePe', src: '/logos/color/phonepe.svg', h: 30 },
  { name: 'Zomato', src: '/logos/color/zomato.svg', h: 24 },
  { name: 'Blinkit', src: '/logos/color/blinkit.svg', h: 48 },
  { name: 'Nykaa', src: '/logos/color/nykaa.svg', h: 26 },
  { name: 'Tata 1mg', src: '/logos/color/tata-1mg.svg', h: 22 },
  { name: 'Urban Company', src: '/logos/color/urbancompany.svg', h: 32 },
]

// Hero shows three outcomes; the results wall shows others. Nobody appears twice.
const HERO_SLUGS = ['karnveer', 'ayushi', 'vyom']
const MENTOR_SLUGS = new Set(['aman']) // Aman is shown as a mentor

// Facts only (from the mentor brief). Founders get the "why we started" cards.
const FOUNDERS = [
  {
    name: 'Sanya Srivastava', photo: '/founders/sanya.png', role: 'FP&A at Palo Alto Networks', tone: 'blue',
    story: 'Campus placed Sanya into a role she didn’t want. She had no CA, no CFA and no MBA, so she went off-campus instead, sent 5,000+ cold emails over time, and moved into core finance.',
    linkedin: 'https://www.linkedin.com/in/sanya-srivastava-bb8806273/',
  },
  {
    name: 'Anirudh Agarwal', photo: '/founders/anirudh.png', role: 'Associate Consultant at Aon', tone: 'green',
    story: 'Anirudh got his own job off-campus from Christ University. Since then he has helped students land interview calls at Deloitte, EY, KPMG and BCG by working out exactly why their applications weren’t getting replies.',
    linkedin: 'https://www.linkedin.com/in/anirudh-agarwal-36591220b/',
  },
]

const MENTORS = [
  { name: 'Aditya', photo: '/mentors/aditya.webp', role: 'BCG (PPO), ex-Bain, ex-McKinsey', note: 'IIM Ahmedabad. Has seen consulting recruitment from both sides.' },
  { name: 'Aman', photo: '/results/aman.webp', role: 'Financial Operations, S&P Global', note: 'Delhi University. Built his own cold email system; offers from Zomato and S&P.' },
  { name: 'Reesa Kaur', photo: '/mentors/reesa.webp', role: 'Educational Initiatives', note: "St. Stephen's College. Previously at PepsiCo, adidas and The Economic Times." },
  { name: 'Suhani', photo: '/mentors/suhani.webp', role: 'Brand Marketing, Plum', note: 'Symbiosis Pune. Four brand marketing offers through cold emails in about a month.' },
]

const PAINS = [
  'I have applied to 100+ jobs on LinkedIn and Naukri and heard back from two.',
  'My college placements only bring sales roles. I want consulting, finance or a startup.',
  "I don't know anyone at the companies I want to work at.",
  "I have rewritten my resume five times and still don't know what is wrong with it.",
]

const FAQS = [
  { q: 'I am from a tier-2 or tier-3 college. Will this work for me?', a: 'Most of our students are. Off-campus hiring depends on who sees your application and how good it is, not on your college name. Everything we teach is built for students whose campus does not bring the companies they want.' },
  { q: 'Is it recorded videos or live?', a: 'Live. You get weekly 1:1 sessions with your mentor on video, booked at times that suit you, plus group sessions in the cohort. There are no pre-recorded lectures.' },
  { q: 'What roles do students get?', a: "Mostly consulting and finance roles. Also Founder's Office roles at startups, and marketing, operations and business development at growing companies." },
  { q: 'How soon will I see results?', a: 'Most students get their first replies or interview calls within two weeks of starting outreach. Our fastest student got an offer in 12 days. It depends on how much of the work you put in.' },
  { q: 'How much does it cost?', a: 'The cohort is a one-time fee with no subscription. We share it on the free call or the enrolment form. If you want to try us first, a 1:1 strategy session is ₹549, and the full amount is credited if you join a cohort within 30 days.' },
  { q: "I have paid for a placement program before and it didn't help. Why is this different?", a: 'Fair worry. Start with the free 15-minute call and the free tools, so you can judge how we think before paying anything. Your mentor works on your actual resume, your actual target list and your actual interviews, every week.' },
  { q: 'Is payment safe?', a: 'Payments go through Razorpay. We never see or store your card details.' },
]

const PROGRAMS = [
  {
    key: 'internship', name: 'Internship Cohort', length: '4 weeks, live', href: '/summer', featured: false,
    for: 'For your first off-campus internship in consulting, finance or a startup.',
    items: ['Weekly live sessions with your mentor', 'Resume and LinkedIn review', 'Cold email templates and a targeting plan', 'A target list of companies for your goals', 'Interview preparation and mock rounds'],
  },
  {
    key: 'placement', name: 'Placement Cohort', length: 'Until you are placed', href: '/cohort', featured: true,
    for: 'For final-year students and graduates looking for a full-time role.',
    items: ['Everything in the Internship Cohort', '8 one-on-one sessions with your own mentor', 'Resume and LinkedIn reviewed every week', 'Mock interviews for the real calls you land', 'Introductions at target companies where possible', 'Support until you have an offer'],
  },
]

const initials = (n: string) => n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()

const Label = ({ children }: { children: string }) => <div className="lp-label">{children}</div>

export default function Home() {
  const router = useRouter()
  const [scrolled, setScrolled] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [popupOpen, setPopupOpen] = useState(false)
  const [popupPreselect, setPopupPreselect] = useState<string | null>(null)

  const openCall = (source: string) => {
    track('lead_popup_open', { preselect: 'Strategy Session', source })
    setPopupPreselect('Strategy Session')
    setPopupOpen(true)
  }
  const cta = (name: string, location: string) => () => track('cta_click', { cta: name, location })

  // Resume review (inline upload)
  const roastInputRef = useRef<HTMLInputElement>(null)
  const [roastFile, setRoastFile] = useState<File | null>(null)
  const [roastEmail, setRoastEmail] = useState('')
  const [roastDrag, setRoastDrag] = useState(false)
  const [roastBusy, setRoastBusy] = useState(false)
  const [roastError, setRoastError] = useState<string | null>(null)

  const handleRoastFile = (f: File) => {
    setRoastError(null)
    if (f.type !== 'application/pdf') { setRoastError('Please upload a PDF.'); return }
    if (f.size > 5 * 1024 * 1024) { setRoastError('That file is over 5 MB.'); return }
    setRoastFile(f)
    track('roast_file_selected', { location: 'landing_roast' })
  }

  const submitRoast = async () => {
    if (!roastFile || !roastEmail.trim() || roastBusy) return
    setRoastError(null)
    setRoastBusy(true)
    track('roast_submit', { location: 'landing_roast' })
    try {
      const fd = new FormData()
      fd.append('file', roastFile)
      fd.append('tone', 'savage')
      fd.append('email', roastEmail.trim().toLowerCase())
      const res = await fetch('/api/resume-roast', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        track('roast_error', { location: 'landing_roast', message: data.error })
        setRoastError(data.error || 'Something went wrong')
        setRoastBusy(false)
        return
      }
      track('roast_success', { location: 'landing_roast' })
      router.push(`/resources/resume-roast/results/${data.id}`)
    } catch {
      setRoastError('Network error. Please try again.')
      setRoastBusy(false)
    }
  }

  // OAuth rescue: a login code that lands on / is forwarded to the callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('code')) window.location.replace(`/auth/callback${window.location.search}`)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Scroll depth, once per threshold per pageview
  useEffect(() => {
    const fired = new Set<number>()
    const onScroll = () => {
      const doc = document.documentElement
      const depth = ((doc.scrollTop + window.innerHeight) / doc.scrollHeight) * 100
      for (const mark of [25, 50, 75, 100]) if (depth >= mark && !fired.has(mark)) { fired.add(mark); track('scroll_depth', { percent: mark }) }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Exit intent (desktop, once per session)
  useEffect(() => {
    const onMouseOut = (e: MouseEvent) => {
      if (e.clientY <= 8 && !e.relatedTarget && !sessionStorage.getItem('bc_exit_shown')) {
        sessionStorage.setItem('bc_exit_shown', '1')
        track('exit_intent_popup')
        setPopupPreselect(null)
        setPopupOpen(true)
      }
    }
    document.addEventListener('mouseout', onMouseOut)
    return () => document.removeEventListener('mouseout', onMouseOut)
  }, [])

  useEffect(() => {
    const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target) } }), { threshold: 0.08 })
    document.querySelectorAll('[data-reveal]').forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [])

  const hero = HERO_SLUGS.map(s => RESULTS.find(r => r.slug === s)).filter((r): r is (typeof RESULTS)[number] => !!r)
  const heroSet = new Set(hero.map(r => r.slug))
  // 12 cards fill the grid evenly at 4, 3, 2 and 1 columns; the rest live on /results
  const wall = RESULTS.filter(r => !heroSet.has(r.slug) && !MENTOR_SLUGS.has(r.slug)).slice(0, 12)
  const mockWeeksDone = 3

  return (
    <main className="lp">
      <style>{CSS}</style>
      <LeadCapturePopup isOpen={popupOpen} onClose={() => setPopupOpen(false)} preselectedCohort={popupPreselect} />

      {/* NAV */}
      <nav className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
        <div className="lp-wrap lp-nav-in">
          <Link href="/" className="lp-logo" aria-label="Beyond Campus home">
            <span className="lp-logo-mark">B</span>Beyond Campus
          </Link>
          <div className="lp-nav-links">
            <a href="#results" className="hide-md">Results</a>
            <a href="#how" className="hide-md">How it works</a>
            <a href="#team" className="hide-md">Mentors</a>
            <a href="#programs" className="hide-md">Programs</a>
            <a href="/dashboard" className="hide-sm">Log in</a>
            <button className="lp-btn lp-btn-primary lp-btn-sm" onClick={() => openCall('nav')}>Book a free call</button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div>
            <Label>For BBA, BCom and other non-tech students</Label>
            <h1 className="lp-h1">Get hired <span className="lp-mark">off&#8209;campus.</span></h1>
            <p className="lp-lead">
              Even if your college doesn&apos;t place you. A mentor who did it themselves works with you every week,
              on your resume, your outreach and your interviews, until you have an offer.
            </p>
            <div className="lp-cta-row">
              <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => openCall('hero')}>Book a free 15-min call →</button>
              <a href="#roast" className="lp-btn lp-btn-outline lp-btn-lg" onClick={cta('roast_anchor', 'hero')}>Free resume review</a>
            </div>
            <p className="lp-fine">Free call, no payment. We&apos;ll tell you honestly whether we can help.</p>
          </div>

          <div className="lp-hero-cards" aria-label="Recent student offers">
            {hero.map(r => (
              <Link key={r.slug} href="/results" className="lp-offer" onClick={cta('hero_offer', 'hero')}>
                {r.photo
                  ? <Image src={r.photo} alt={r.name} width={128} height={128} quality={80} priority className="lp-offer-photo" />
                  : <span className="lp-offer-photo lp-initials">{initials(r.name)}</span>}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="lp-offer-name">{r.name}{r.college ? <span> · {r.college}</span> : null}</div>
                  <div className="lp-offer-role">{r.role ? `${r.role} at ` : 'Hired at '}<b>{r.company}</b></div>
                  <span className="lp-tag-green">
                    {r.daysToOffer ? `Offer in ${r.daysToOffer} days` : r.badge ? r.badge.toLowerCase().replace(/^./, c => c.toUpperCase()) : 'Offer received'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="lp-wrap">
          <p className="lp-logos-label">Our students have been shortlisted or hired at</p>
          <div className="lp-logos" aria-label="Companies where our students were shortlisted or hired">
            <div className="lp-logos-track">
              {[0, 1].map(copy => COMPANY_LOGOS.map(c => (
                <span key={`${copy}-${c.name}`} className="lp-logo-tile" aria-hidden={copy === 1 || undefined} title={c.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.src} alt={copy === 0 ? c.name : ''} style={{ height: c.h }} loading="lazy" />
                </span>
              )))}
            </div>
          </div>
        </div>
      </header>

      {/* AT A GLANCE: one fact per tile */}
      <section className="lp-section" style={{ paddingTop: 40 }}>
        <div className="lp-wrap">
          <div className="lp-bento">
            <a href="#results" className="lp-tile lp-tile-blue lp-tile-big" data-reveal>
              <span className="lp-tile-num">300+</span>
              <span className="lp-tile-text">students from 50+ colleges have worked with us.</span>
              <span className="lp-tile-go">See where they work →</span>
            </a>
            <a href="#results" className="lp-tile lp-tile-ink" data-reveal>
              <span className="lp-tile-num" style={{ fontSize: 'clamp(52px, 6vw, 76px)' }}>12 days</span>
              <span className="lp-tile-text">Karnveer&apos;s offer at Client Associates. Our fastest so far.</span>
            </a>
            <a href="#how" className="lp-tile lp-tile-green" data-reveal>
              <span className="lp-tile-num" style={{ fontSize: 'clamp(52px, 6vw, 76px)' }}>8</span>
              <span className="lp-tile-text">weekly 1:1s with your own mentor.</span>
              <span className="lp-tile-go">What happens each week →</span>
            </a>
            <a href="#team" className="lp-tile lp-tile-peach" data-reveal>
              <div className="lp-faces">
                {[...FOUNDERS, ...MENTORS].slice(0, 5).map(m => <Image key={m.name} src={m.photo} alt={m.name} width={88} height={88} quality={70} />)}
              </div>
              <span className="lp-tile-text" style={{ marginTop: 'auto' }}>Mentors from BCG, Aon, S&amp;P Global and Palo Alto Networks.</span>
              <span className="lp-tile-go">Meet them →</span>
            </a>
            <a href="#roast" className="lp-tile lp-tile-lilac" data-reveal>
              <span className="lp-tile-title">Free resume review.</span>
              <span className="lp-tile-text">See what a recruiter sees, in 30 seconds. 3,200+ students have tried it.</span>
              <span className="lp-tile-go">Upload yours →</span>
            </a>
            <a href="/book" className="lp-tile lp-tile-white lp-tile-wide" data-reveal onClick={cta('strategy_session', 'bento')}>
              <span className="lp-tile-title">₹549, fully credited.</span>
              <span className="lp-tile-text">Try a 1:1 strategy session first. The full amount counts toward your cohort if you join within 30 days.</span>
              <span className="lp-tile-go" style={{ color: 'var(--brand)' }}>Book a session →</span>
            </a>
          </div>
        </div>
      </section>

      {/* PROBLEM */}
      <section className="lp-section lp-section-tint">
        <div className="lp-wrap lp-two">
          <div>
            <Label>Sound familiar</Label>
            <h2 className="lp-h2">Applying harder <span className="lp-mark">isn&apos;t working.</span></h2>
            <p className="lp-body" style={{ marginTop: 18 }}>
              Job portals put you in a pile with thousands of other applications. Our students get interviews another way.
              They write to hiring managers and alumni directly, with a resume written for that exact role.
              We show you how, and we do it with you.
            </p>
          </div>
          <ul className="lp-pains" data-reveal>
            {PAINS.map(p => <li key={p}>&ldquo;{p}&rdquo;</li>)}
          </ul>
        </div>
      </section>

      {/* HOW IT WORKS: show the product, not paragraphs */}
      <section id="how" className="lp-section">
        <div className="lp-wrap">
          <Label>How it works</Label>
          <h2 className="lp-h2" style={{ maxWidth: 760 }}>From first call to <span className="lp-mark">offer letter.</span></h2>

          <div className="lp-step" data-reveal>
            <div className="lp-step-copy">
              <div className="lp-step-no">01</div>
              <h3 className="lp-h3">Tell us where you are.</h3>
              <p className="lp-body">On a free 15-minute call, tell us your college, the roles you want and what you have tried so far. We tell you honestly what we would do in your place.</p>
            </div>
            <div className="lp-mock">
              {[['College', 'Christ University'], ['Course', 'BBA, final year'], ['Target roles', null], ['Tried so far', '80 applications, 2 replies']].map(([k, v]) => (
                <div key={k} className="lp-mock-row">
                  <span className="lp-muted">{k}</span>
                  {v ? <b>{v}</b> : <span style={{ display: 'flex', gap: 6 }}><span className="lp-chip lp-chip-blue">consulting</span><span className="lp-chip lp-chip-green">finance</span></span>}
                </div>
              ))}
            </div>
          </div>

          <div className="lp-step lp-step-flip" data-reveal>
            <div className="lp-step-copy">
              <div className="lp-step-no">02</div>
              <h3 className="lp-h3">Get your own mentor.</h3>
              <p className="lp-body">You are matched with one mentor who has been through off-campus hiring in your field. Book your weekly 1:1 with them from your dashboard.</p>
            </div>
            <div className="lp-mock">
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <Image src="/founders/sanya.png" alt="" width={112} height={112} quality={70} className="lp-mock-avatar" />
                <div>
                  <div className="lp-muted" style={{ fontSize: 12.5 }}>Your mentor</div>
                  <div style={{ fontWeight: 700, fontSize: 17 }}>Sanya Srivastava</div>
                  <div className="lp-muted" style={{ fontSize: 13.5 }}>FP&amp;A at Palo Alto Networks</div>
                </div>
              </div>
              <div className="lp-mock-next">
                <div>
                  <div className="lp-muted" style={{ fontSize: 12.5 }}>Next session</div>
                  <b>Week 3 · Outreach review</b>
                  <div className="lp-muted" style={{ fontSize: 13.5 }}>Thursday, 7:00 PM</div>
                </div>
                <span className="lp-chip lp-chip-blue" style={{ alignSelf: 'center' }}>Join call</span>
              </div>
            </div>
          </div>

          <div className="lp-step" data-reveal>
            <div className="lp-step-copy">
              <div className="lp-step-no">03</div>
              <h3 className="lp-h3">Work through 8 weeks, one goal at a time.</h3>
              <p className="lp-body">Each week has one goal. After every call your mentor leaves action items, and your progress shows up on your dashboard. Mock interviews are for the real calls you land.</p>
            </div>
            <div className="lp-mock">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                <b>Your curriculum</b><span className="lp-muted" style={{ fontSize: 13.5 }}>{mockWeeksDone}/8 done</span>
              </div>
              <div className="lp-mock-bar"><span style={{ width: `${(mockWeeksDone / 8) * 100}%` }} /></div>
              <div className="lp-mock-weeks">
                {SESSION_TYPES.map(t => (
                  <div key={t.id} className={`lp-mock-week${t.week <= mockWeeksDone ? ' done' : ''}`}>
                    <span className="lp-mock-tick">{t.week <= mockWeeksDone ? '✓' : t.week}</span>{t.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lp-step lp-step-flip" data-reveal>
            <div className="lp-step-copy">
              <div className="lp-step-no">04</div>
              <h3 className="lp-h3">Get the offer.</h3>
              <p className="lp-body">We stay with you until you have one. Placed students can also help the next batch with referrals at their companies.</p>
            </div>
            <div className="lp-mock lp-mock-offer">
              <div className="lp-muted" style={{ fontSize: 12.5 }}>Offer reported</div>
              <div style={{ fontWeight: 800, fontSize: 22, fontFamily: 'var(--display)', letterSpacing: '-0.02em', margin: '4px 0 2px' }}>Client Associates</div>
              <div className="lp-muted">Junior Banker · Gurgaon</div>
              <span className="lp-tag-green" style={{ marginTop: 12 }}>Offer in 12 days</span>
            </div>
          </div>
        </div>
      </section>

      {/* RESULTS */}
      <section id="results" className="lp-section lp-section-tint">
        <div className="lp-wrap">
          <div className="lp-head">
            <div>
              <Label>Results</Label>
              <h2 className="lp-h2">Where our students <span className="lp-mark">work now.</span></h2>
              <p className="lp-body" style={{ marginTop: 14 }}>Real students, real offers. Most came from colleges these companies don&apos;t recruit from.</p>
            </div>
            <Link href="/results" className="lp-textlink" onClick={cta('see_all_results', 'results')}>See all students →</Link>
          </div>
          <div className="lp-wall">
            {wall.map((r, i) => (
              <article key={r.slug} className="lp-student" data-reveal style={{ transitionDelay: `${(i % 4) * 0.04}s` }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  {r.photo
                    ? <Image src={r.photo} alt={r.name} width={112} height={112} quality={75} className="lp-student-photo" />
                    : <span className="lp-student-photo lp-initials">{initials(r.name)}</span>}
                  <div style={{ minWidth: 0 }}>
                    <div className="lp-student-name">{r.name}</div>
                    {r.college && <div className="lp-muted" style={{ fontSize: 12.5 }}>{r.college}</div>}
                  </div>
                </div>
                <div className="lp-student-job">
                  {r.companyLogo
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={r.companyLogo} alt={r.company} className="lp-ink" style={{ height: Math.round((r.logoH || 20) * 0.7) }} />
                    : <b style={{ fontSize: 14 }}>{r.company}</b>}
                  {r.role && <span>{r.role}</span>}
                </div>
                {r.quote && <p className="lp-student-quote">&ldquo;{r.quote.length > 120 ? `${r.quote.slice(0, 117).trimEnd()}…` : r.quote}&rdquo;</p>}
              </article>
            ))}
          </div>
          <div style={{ marginTop: 56 }}>
            <Label>Straight from LinkedIn</Label>
            <h3 className="lp-h2" style={{ fontSize: 'clamp(30px, 4vw, 48px)', marginBottom: 30 }}>What they posted <span className="lp-mark">when they got there.</span></h3>
            <LinkedInPosts where="landing" />
          </div>
        </div>
      </section>

      {/* WHY WE STARTED + MENTORS */}
      <section id="team" className="lp-section">
        <div className="lp-wrap">
          <Label>The people</Label>
          <h2 className="lp-h2">Why we <span className="lp-mark">started this.</span></h2>
          <p className="lp-body" style={{ marginTop: 14 }}>Both founders got their jobs off-campus. Every mentor here did too.</p>
          <div className="lp-founders">
            {FOUNDERS.map(f => (
              <article key={f.name} className={`lp-founder lp-founder-${f.tone}`} data-reveal>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <Image src={f.photo} alt={f.name} width={176} height={176} quality={85} className="lp-founder-photo" />
                  <div>
                    <div className="lp-label" style={{ margin: 0 }}>Co-founder</div>
                    <div className="lp-founder-name">{f.name}</div>
                    <div style={{ fontSize: 14.5, fontWeight: 600, opacity: 0.75 }}>{f.role}</div>
                  </div>
                </div>
                <p className="lp-founder-story">{f.story}</p>
                <a href={f.linkedin} target="_blank" rel="noopener noreferrer" className="lp-textlink" style={{ color: 'var(--ink)' }}>LinkedIn →</a>
              </article>
            ))}
          </div>
          <div className="lp-mentors">
            {MENTORS.map((m, i) => (
              <article key={m.name} className="lp-mentor" data-reveal style={{ transitionDelay: `${i * 0.04}s` }}>
                <Image src={m.photo} alt={m.name} width={128} height={128} quality={80} className="lp-mentor-photo" />
                <div style={{ minWidth: 0 }}>
                  <div className="lp-mentor-name">{m.name}</div>
                  <div className="lp-mentor-role">{m.role}</div>
                  <p className="lp-muted" style={{ fontSize: 13.5, lineHeight: 1.5, marginTop: 6 }}>{m.note}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PROGRAMS */}
      <section id="programs" className="lp-section lp-section-tint">
        <div className="lp-wrap">
          <Label>Programs</Label>
          <h2 className="lp-h2">Two ways to <span className="lp-mark">work with us.</span></h2>
          <p className="lp-body" style={{ marginTop: 14, marginBottom: 36 }}>Both are live and run in small batches. One-time fee, no subscription.</p>
          <div className="lp-programs">
            {PROGRAMS.map(p => (
              <div key={p.key} className={`lp-program${p.featured ? ' featured' : ''}`} data-reveal>
                {p.featured && <span className="lp-program-flag">Most students choose this</span>}
                <div className="lp-program-len">{p.length}</div>
                <h3 className="lp-program-name">{p.name}</h3>
                <p style={{ fontSize: 15, lineHeight: 1.55, opacity: 0.75 }}>{p.for}</p>
                <ul className="lp-checks">{p.items.map(it => <li key={it}>{it}</li>)}</ul>
                <a href={p.href} className={`lp-btn ${p.featured ? 'lp-btn-white' : 'lp-btn-outline'}`} style={{ width: '100%', justifyContent: 'center' }} onClick={cta(`${p.key}_cohort`, 'programs')}>
                  See the {p.name} →
                </a>
              </div>
            ))}
          </div>
          <div className="lp-risk" data-reveal>
            <div>
              <b>Not sure which one fits?</b>
              <p className="lp-muted" style={{ marginTop: 4, lineHeight: 1.55 }}>
                Book a free 15-minute call, or start with a 1:1 strategy session for ₹549. It&apos;s fully credited if you join a cohort within 30 days.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="lp-btn lp-btn-primary" onClick={() => openCall('programs')}>Book a free call</button>
              <a href="/book" className="lp-btn lp-btn-outline" onClick={cta('strategy_session', 'programs')}>Strategy session, ₹549</a>
            </div>
          </div>
        </div>
      </section>

      {/* RESUME REVIEW */}
      <section id="roast" className="lp-section">
        <div className="lp-wrap lp-two" style={{ alignItems: 'center' }}>
          <div>
            <Label>Not ready to talk</Label>
            <h2 className="lp-h2">Start with <span className="lp-mark">your resume.</span></h2>
            <p className="lp-body" style={{ marginTop: 16 }}>
              Upload your resume and our AI reviews it the way a recruiter would, line by line. You&apos;ll see what is getting it
              rejected and how to fix it. Free, about 30 seconds.
            </p>
          </div>
          <div className="lp-roast">
            <input ref={roastInputRef} type="file" accept=".pdf,application/pdf" style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) handleRoastFile(f) }} />
            <div className={`lp-drop${roastDrag ? ' over' : ''}`}
              onClick={() => roastInputRef.current?.click()}
              onDrop={e => { e.preventDefault(); setRoastDrag(false); const f = e.dataTransfer.files[0]; if (f) handleRoastFile(f) }}
              onDragOver={e => { e.preventDefault(); setRoastDrag(true) }}
              onDragLeave={() => setRoastDrag(false)}>
              {roastFile
                ? <><b style={{ wordBreak: 'break-all' }}>{roastFile.name}</b><span className="lp-muted" style={{ fontSize: 13 }}>Click to choose a different file</span></>
                : <><b>Upload your resume (PDF)</b><span className="lp-muted" style={{ fontSize: 13 }}>Drag it here or click to browse. Max 5 MB.</span></>}
            </div>
            {roastFile && (
              <div className="lp-roast-row">
                <input className="lp-input" type="email" placeholder="Your email, so we can send the review" value={roastEmail}
                  onChange={e => setRoastEmail(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') submitRoast() }} />
                <button className="lp-btn lp-btn-primary" disabled={!roastEmail.trim() || roastBusy} onClick={submitRoast}>
                  {roastBusy ? 'Reviewing… about 30 seconds' : 'Review my resume'}
                </button>
              </div>
            )}
            {roastError && <div className="lp-error">{roastError}</div>}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section lp-section-tint">
        <div className="lp-wrap lp-faq-grid">
          <div>
            <Label>FAQ</Label>
            <h2 className="lp-h2">Questions students <span className="lp-mark">ask us.</span></h2>
            <p className="lp-body" style={{ marginTop: 14 }}>
              Something else on your mind? <button className="lp-textlink" onClick={() => openCall('faq')}>Ask us on a free call</button>.
            </p>
          </div>
          <div className="lp-faq">
            {FAQS.map((f, i) => (
              <div key={f.q} className={`lp-faq-item${openFaq === i ? ' open' : ''}`}>
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i}>
                  <span>{f.q}</span><span className="lp-faq-icon" aria-hidden>+</span>
                </button>
                <div className="lp-faq-a"><p>{f.a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="lp-final">
        <div className="lp-wrap">
          <h2 className="lp-final-h">Talk to us for <span>15 minutes.</span></h2>
          <p style={{ fontSize: 18, lineHeight: 1.6, opacity: 0.85, margin: '18px 0 30px', maxWidth: 580 }}>
            Tell us your college, the roles you want and what you have tried so far. We&apos;ll tell you what we would do in your place,
            whether or not you join.
          </p>
          <div className="lp-cta-row">
            <button className="lp-btn lp-btn-white lp-btn-lg" onClick={() => openCall('final')}>Book a free 15-min call →</button>
            <a href="#roast" className="lp-btn lp-btn-ghost lp-btn-lg" onClick={cta('roast_anchor', 'final')}>Free resume review</a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer-top">
            <div>
              <div className="lp-logo" style={{ color: '#fff' }}><span className="lp-logo-mark">B</span>Beyond Campus</div>
              <p style={{ fontSize: 14, opacity: 0.6, marginTop: 10, maxWidth: 300, lineHeight: 1.6 }}>Off-campus jobs and internships for non-tech students in India.</p>
            </div>
            <div className="lp-footer-cols">
              <div>
                <div className="lp-footer-h">Programs</div>
                <a href="/cohort">Placement Cohort</a><a href="/summer">Internship Cohort</a><a href="/book">Strategy session</a><a href="/results">Student results</a>
              </div>
              <div>
                <div className="lp-footer-h">Free tools</div>
                <a href="/resources/resume-roast">Resume review</a><a href="/job-tracker">Job tracker</a><Link href="/aptitude">Aptitude practice</Link><a href="/read-receipts">Email tracker</a><a href="/resources/cold-email-pack">Cold email templates</a>
              </div>
              <div>
                <div className="lp-footer-h">Learn</div>
                <Link href="/guides">Career guides</Link><Link href="/jobs">Jobs feed</Link><a href="/resources/consulting">Consulting casebooks</a><a href="/free">All free resources</a>
              </div>
            </div>
          </div>
          <div className="lp-footer-bottom">
            <span>© {new Date().getFullYear()} Beyond Campus</span>
            <span>beyond-campus.in</span>
          </div>
        </div>
      </footer>

      {/* Mobile: the one action, always reachable */}
      <div className="lp-mbar">
        <button className="lp-btn lp-btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => openCall('mobile_bar')}>Book a free call</button>
        <a href="#roast" className="lp-btn lp-btn-outline" onClick={cta('roast_anchor', 'mobile_bar')}>Resume review</a>
      </div>
    </main>
  )
}

const CSS = `
  .lp { --bg:#FBF8F1; --tint:#F4EFE4; --card:#FFFFFF; --ink:#121212; --ink2:#57534B; --line:#E6E0D3;
    --brand:#2B50E8; --brand-dark:#1D3AB5; --brand-soft:#DCE4FF; --green:#0F7A55; --green-soft:#DDF3E6;
    --peach:#FFE2D1; --lilac:#E8E2FF; --mark:#BFD0FF;
    --display:var(--font-display), 'Bricolage Grotesque', system-ui, sans-serif; --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif;
    --mono:var(--font-geist-mono), ui-monospace, monospace;
    background:var(--bg); color:var(--ink); font-family:var(--body); font-size:16px; overflow-x:clip; -webkit-font-smoothing:antialiased; }
  .lp *, .lp *::before, .lp *::after { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  .lp a { color:inherit; text-decoration:none; }
  .lp-wrap { max-width:1160px; margin:0 auto; padding:0 20px; }
  .lp-muted { color:var(--ink2); }
  [data-reveal] { opacity:0; transform:translateY(14px); transition:opacity .55s ease, transform .55s ease; }
  [data-reveal].in { opacity:1; transform:none; }
  @media (prefers-reduced-motion:reduce) { [data-reveal] { opacity:1; transform:none; transition:none; } }
  #results, #how, #team, #programs, #roast { scroll-margin-top:72px; }

  /* type: oversized, tight, few words */
  .lp-label { font-family:var(--mono); font-size:12px; font-weight:500; letter-spacing:.14em; text-transform:uppercase; color:var(--ink2); margin-bottom:16px; }
  .lp-h1 { font-family:var(--display); font-weight:800; font-size:clamp(54px, 8.4vw, 112px); line-height:.94; letter-spacing:-0.05em; margin:6px 0 24px; }
  .lp-h2 { font-family:var(--display); font-weight:800; font-size:clamp(38px, 5.6vw, 72px); line-height:.98; letter-spacing:-0.045em; }
  .lp-h3 { font-family:var(--display); font-weight:800; font-size:clamp(28px, 3.4vw, 40px); line-height:1.02; letter-spacing:-0.035em; margin:10px 0 12px; }
  .lp-mark { background:linear-gradient(transparent 62%, var(--mark) 62%, var(--mark) 92%, transparent 92%); padding:0 .06em; -webkit-box-decoration-break:clone; box-decoration-break:clone; }
  .lp-lead { font-size:clamp(17.5px, 1.7vw, 20px); line-height:1.55; color:var(--ink2); max-width:540px; }
  .lp-body { font-size:17px; line-height:1.6; color:var(--ink2); max-width:560px; }
  .lp-fine { font-size:13.5px; color:var(--ink2); margin-top:12px; }
  .lp-textlink { background:none; border:none; font:inherit; font-weight:700; color:var(--brand); cursor:pointer; white-space:nowrap; }
  .lp-textlink:hover { text-decoration:underline; text-underline-offset:3px; }

  /* buttons: pills */
  .lp-btn { display:inline-flex; align-items:center; gap:8px; padding:12px 22px; border-radius:100px; font-family:var(--body); font-weight:700; font-size:15.5px;
    cursor:pointer; border:1.5px solid transparent; transition:background .15s, border-color .15s, transform .1s; white-space:nowrap; }
  .lp-btn:active { transform:translateY(1px); }
  .lp-btn:disabled { opacity:.55; cursor:not-allowed; }
  .lp-btn-sm { padding:9px 16px; font-size:14.5px; }
  .lp-btn-lg { padding:16px 26px; font-size:16.5px; }
  .lp-btn-primary { background:var(--brand); color:#fff !important; }
  .lp-btn-primary:hover:not(:disabled) { background:var(--brand-dark); }
  .lp-btn-outline { background:transparent; color:var(--ink); border-color:var(--ink); }
  .lp-btn-outline:hover { background:var(--ink); color:#fff !important; }
  .lp-btn-white { background:#fff; color:var(--brand-dark) !important; }
  .lp-btn-ghost { background:transparent; color:#fff !important; border-color:rgba(255,255,255,0.55); }
  .lp-btn-ghost:hover { border-color:#fff; }
  .lp-cta-row { display:flex; gap:12px; flex-wrap:wrap; margin-top:30px; }
  @media (max-width:520px) { .lp-hero .lp-cta-row .lp-btn { width:100%; justify-content:center; } }

  /* nav */
  .lp-nav { position:sticky; top:0; z-index:100; background:rgba(251,248,241,0.9); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); border-bottom:1px solid transparent; transition:border-color .2s; }
  .lp-nav.scrolled { border-color:var(--line); }
  .lp-nav-in { display:flex; align-items:center; justify-content:space-between; gap:16px; height:68px; }
  .lp-logo { display:inline-flex; align-items:center; gap:9px; font-family:var(--display); font-weight:800; font-size:19px; letter-spacing:-0.02em; }
  .lp-logo-mark { width:30px; height:30px; border-radius:9px; background:var(--brand); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:17px; font-weight:800; }
  .lp-nav-links { display:flex; align-items:center; gap:28px; font-size:15px; font-weight:600; }
  .lp-nav-links > a:hover { color:var(--brand); }
  @media (max-width:900px) { .hide-md { display:none; } }
  @media (max-width:520px) { .hide-sm { display:none; } .lp-logo { font-size:17px; } }

  /* hero */
  .lp-hero { padding:72px 0 36px; }
  .lp-hero-grid { display:grid; grid-template-columns:minmax(0, 1.15fr) minmax(0, 0.85fr); gap:56px; align-items:center; }
  @media (max-width:940px) { .lp-hero-grid { grid-template-columns:1fr; gap:36px; } .lp-hero { padding-top:36px; } }
  .lp-hero-cards { display:flex; flex-direction:column; gap:12px; }
  .lp-offer { display:flex; gap:14px; align-items:center; padding:14px; background:var(--card); border:1px solid var(--line); border-radius:18px;
    box-shadow:0 1px 2px rgba(18,18,18,0.04), 0 12px 28px -16px rgba(18,18,18,0.18); transition:transform .15s, border-color .15s; }
  .lp-offer:hover { transform:translateY(-2px); border-color:var(--brand); }
  @media (min-width:941px) { .lp-offer:nth-child(1) { transform:rotate(-1.5deg); } .lp-offer:nth-child(2) { margin-left:34px; transform:rotate(1deg); } .lp-offer:nth-child(3) { margin-left:10px; transform:rotate(-0.5deg); } .lp-offer:hover { transform:none; } }
  .lp-offer-photo { width:64px; height:64px; border-radius:14px; object-fit:cover; object-position:center 25%; flex-shrink:0; background:var(--tint); }
  .lp-offer-name { font-weight:700; font-size:15.5px; }
  .lp-offer-name span { font-weight:500; color:var(--ink2); font-size:13.5px; }
  .lp-offer-role { font-size:14.5px; margin:2px 0 8px; color:var(--ink2); }
  .lp-offer-role b { color:var(--ink); }
  .lp-tag-green { display:inline-block; font-size:12.5px; font-weight:700; color:var(--green); background:var(--green-soft); padding:3px 10px; border-radius:100px; }
  .lp-initials { display:inline-flex; align-items:center; justify-content:center; font-family:var(--display); font-weight:800; color:var(--ink2); font-size:20px; }
  .lp-logos-label { text-align:center; font-family:var(--mono); font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); margin:64px 0 20px; }
  .lp-ink { filter:brightness(0); opacity:.55; width:auto; max-width:120px; object-fit:contain; }
  .lp-logos { position:relative; overflow:hidden; margin:0 -20px; padding:4px 0 8px;
    -webkit-mask-image:linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); mask-image:linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
  .lp-logos-track { display:flex; gap:12px; width:max-content; animation:lp-marquee 48s linear infinite; }
  .lp-logos:hover .lp-logos-track { animation-play-state:paused; }
  @keyframes lp-marquee { from { transform:translateX(0) } to { transform:translateX(calc(-50% - 6px)) } }
  .lp-logo-tile { flex-shrink:0; width:164px; height:76px; display:flex; align-items:center; justify-content:center; padding:0 18px; background:#fff;
    border:1px solid var(--line); border-radius:16px; box-shadow:0 1px 2px rgba(18,18,18,0.04); }
  .lp-logo-tile img { display:block; width:auto; max-width:100%; object-fit:contain; }
  @media (max-width:560px) { .lp-logo-tile { width:132px; height:64px; padding:0 14px; } .lp-logo-tile img { transform:scale(.85); } .lp-logos-track { animation-duration:36s; } }
  @media (prefers-reduced-motion:reduce) {
    .lp-logos { -webkit-mask-image:none; mask-image:none; margin:0; }
    .lp-logos-track { animation:none; width:auto; flex-wrap:wrap; justify-content:center; }
    .lp-logo-tile[aria-hidden] { display:none; }
  }

  /* sections */
  .lp-section { padding:96px 0; }
  .lp-section-tint { background:var(--tint); }
  @media (max-width:640px) { .lp-section { padding:64px 0; } }
  .lp-head { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; flex-wrap:wrap; margin-bottom:36px; }
  .lp-two { display:grid; grid-template-columns:1fr 1fr; gap:56px; align-items:start; }
  @media (max-width:860px) { .lp-two { grid-template-columns:1fr; gap:28px; } }

  /* bento */
  .lp-bento { display:grid; grid-template-columns:repeat(4, 1fr); grid-auto-rows:minmax(210px, auto); gap:14px; }
  @media (max-width:980px) { .lp-bento { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:560px) { .lp-bento { grid-template-columns:1fr; grid-auto-rows:auto; } }
  .lp-tile { position:relative; display:flex; flex-direction:column; gap:8px; padding:24px; border-radius:24px; overflow:hidden; transition:transform .15s; min-height:210px; }
  .lp-tile:hover { transform:translateY(-3px); }
  .lp-tile-big { grid-column:span 2; grid-row:span 2; }
  @media (max-width:560px) { .lp-tile-big { grid-column:auto; grid-row:auto; } }
  .lp-tile-num { font-family:var(--display); font-weight:800; font-size:clamp(72px, 11vw, 150px); line-height:.9; letter-spacing:-0.055em; }
  .lp-tile-title { font-family:var(--display); font-weight:800; font-size:26px; line-height:1.05; letter-spacing:-0.03em; }
  .lp-tile-text { font-family:var(--display); font-weight:700; font-size:clamp(18px, 1.8vw, 22px); line-height:1.15; letter-spacing:-0.02em; max-width:420px; }
  .lp-tile-big .lp-tile-text { font-size:clamp(22px, 2.6vw, 32px); margin-top:auto; }
  .lp-tile-go { margin-top:auto; padding-top:10px; font-weight:700; font-size:14.5px; }
  .lp a.lp-tile-blue { background:var(--brand); color:#fff; }
  .lp a.lp-tile-ink { background:var(--ink); color:#fff; }
  .lp-tile-green { background:var(--green-soft); }
  .lp-tile-peach { background:var(--peach); }
  .lp-tile-lilac { background:var(--lilac); }
  .lp-tile-title + .lp-tile-text { font-family:var(--body); font-weight:500; font-size:16px; line-height:1.5; letter-spacing:0; opacity:.85; }
  .lp-tile-wide { grid-column:span 4; min-height:0; }
  @media (max-width:980px) { .lp-tile-wide { grid-column:span 2; } }
  @media (max-width:560px) { .lp-tile-wide { grid-column:auto; } }
  .lp-tile-white { background:var(--card); border:1px solid var(--line);
    background-image:linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size:22px 22px; }
  .lp-faces { display:flex; }
  .lp-faces img { width:48px; height:48px; border-radius:50%; object-fit:cover; object-position:center 20%; border:3px solid var(--peach); margin-left:-10px; }
  .lp-faces img:first-child { margin-left:0; }

  /* pains */
  .lp-pains { list-style:none; display:flex; flex-direction:column; gap:12px; }
  .lp-pains li { background:var(--card); border:1px solid var(--line); border-radius:16px; padding:18px 20px; font-size:16.5px; line-height:1.5; }

  /* how it works: product visuals */
  .lp-step { display:grid; grid-template-columns:1fr 1fr; gap:64px; align-items:center; margin-top:72px; }
  .lp-step-flip .lp-step-copy { order:2; }
  @media (max-width:860px) { .lp-step { grid-template-columns:1fr; gap:24px; margin-top:52px; } .lp-step-flip .lp-step-copy { order:0; } }
  .lp-step-no { font-family:var(--mono); font-size:13px; font-weight:600; color:var(--brand); }
  .lp-mock { background:var(--card); border:1px solid var(--line); border-radius:22px; padding:22px; box-shadow:0 20px 50px -28px rgba(18,18,18,0.3); max-width:460px; width:100%; justify-self:center; }
  .lp-mock-row { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:13px 0; border-bottom:1px dashed var(--line); font-size:15px; }
  .lp-mock-row:last-child { border-bottom:none; }
  .lp-chip { display:inline-block; font-size:12.5px; font-weight:700; padding:4px 11px; border-radius:100px; }
  .lp-chip-blue { background:var(--brand-soft); color:var(--brand-dark); }
  .lp-chip-green { background:var(--green-soft); color:var(--green); }
  .lp-mock-avatar { width:56px; height:56px; border-radius:50%; object-fit:cover; object-position:center 20%; }
  .lp-mock-next { display:flex; justify-content:space-between; gap:12px; margin-top:18px; padding:14px 16px; border-radius:14px; background:var(--tint); }
  .lp-mock-bar { height:8px; border-radius:8px; background:var(--tint); overflow:hidden; margin-bottom:14px; }
  .lp-mock-bar span { display:block; height:100%; background:var(--brand); border-radius:8px; }
  .lp-mock-weeks { display:grid; grid-template-columns:1fr 1fr; gap:7px; }
  .lp-mock-week { display:flex; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; border:1px solid var(--line); font-size:13px; font-weight:600; color:var(--ink2); }
  .lp-mock-week.done { background:var(--green-soft); border-color:transparent; color:var(--ink); }
  .lp-mock-tick { width:20px; height:20px; border-radius:50%; flex-shrink:0; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:800; background:var(--tint); }
  .lp-mock-week.done .lp-mock-tick { background:var(--green); color:#fff; }
  .lp-mock-offer { border:2px solid var(--green); display:flex; flex-direction:column; align-items:flex-start; }

  /* results wall */
  .lp-wall { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; }
  @media (max-width:1060px) { .lp-wall { grid-template-columns:repeat(3, 1fr); } }
  @media (max-width:760px) { .lp-wall { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:480px) { .lp-wall { grid-template-columns:1fr; } }
  .lp-student { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:16px; display:flex; flex-direction:column; }
  .lp-student-photo { width:56px; height:56px; border-radius:50%; object-fit:cover; object-position:center 25%; flex-shrink:0; background:var(--tint); }
  .lp-student-name { font-weight:700; font-size:15.5px; line-height:1.25; }
  .lp-student-job { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:14px; padding-top:12px; border-top:1px solid var(--line); font-size:13.5px; color:var(--ink2); }
  .lp-student-quote { font-size:14px; line-height:1.55; margin-top:10px; }

  /* founders + mentors */
  .lp-founders { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:36px; }
  @media (max-width:820px) { .lp-founders { grid-template-columns:1fr; } }
  .lp-founder { position:relative; border-radius:28px; padding:28px; display:flex; flex-direction:column; gap:18px; overflow:hidden; }
  .lp-founder::after { content:'\\201C'; position:absolute; right:22px; top:-6px; font-family:var(--display); font-weight:800; font-size:150px; line-height:1; opacity:.14; }
  .lp-founder-blue { background:var(--brand-soft); }
  .lp-founder-green { background:var(--green-soft); }
  .lp-founder-photo { width:88px; height:88px; border-radius:50%; object-fit:cover; object-position:center 20%; border:4px solid #fff; box-shadow:0 0 0 2px var(--brand); flex-shrink:0; }
  .lp-founder-green .lp-founder-photo { box-shadow:0 0 0 2px var(--green); }
  .lp-founder-name { font-family:var(--display); font-weight:800; font-size:24px; letter-spacing:-0.03em; margin-top:2px; }
  .lp-founder-story { font-size:18px; line-height:1.55; font-weight:500; }
  .lp-mentors { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; margin-top:16px; }
  @media (max-width:980px) { .lp-mentors { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:520px) { .lp-mentors { grid-template-columns:1fr; } }
  .lp-mentor { display:flex; gap:12px; background:var(--card); border:1px solid var(--line); border-radius:18px; padding:16px; }
  .lp-mentor-photo { width:56px; height:56px; border-radius:50%; object-fit:cover; object-position:center 20%; flex-shrink:0; }
  .lp-mentor-name { font-weight:700; font-size:15.5px; }
  .lp-mentor-role { font-size:13px; font-weight:600; color:var(--brand-dark); margin-top:1px; }

  /* programs */
  .lp-programs { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  @media (max-width:820px) { .lp-programs { grid-template-columns:1fr; gap:24px; } }
  .lp-program { position:relative; display:flex; flex-direction:column; background:var(--card); border:1px solid var(--line); border-radius:24px; padding:30px; }
  .lp-program.featured { background:var(--brand); color:#fff; border-color:var(--brand); }
  .lp-program-flag { position:absolute; top:-13px; left:26px; background:var(--ink); color:#fff; font-size:12.5px; font-weight:700; padding:5px 12px; border-radius:100px; }
  .lp-program-len { font-family:var(--mono); font-size:12px; letter-spacing:.1em; text-transform:uppercase; opacity:.7; }
  .lp-program-name { font-family:var(--display); font-weight:800; font-size:34px; margin:6px 0 8px; letter-spacing:-0.04em; }
  .lp-checks { list-style:none; display:flex; flex-direction:column; gap:10px; margin:22px 0 26px; font-size:15.5px; }
  .lp-checks li { position:relative; padding-left:26px; line-height:1.45; }
  .lp-checks li::before { content:''; position:absolute; left:2px; top:4px; width:14px; height:8px; border-left:2.5px solid var(--green); border-bottom:2.5px solid var(--green); transform:rotate(-45deg); }
  .lp-program.featured .lp-checks li::before { border-color:#fff; }
  .lp-program .lp-btn { margin-top:auto; }
  .lp-risk { margin-top:16px; display:flex; justify-content:space-between; align-items:center; gap:20px; flex-wrap:wrap; padding:22px 26px; border-radius:24px; background:var(--card); border:1px solid var(--line); }
  .lp-risk > div:first-child { max-width:560px; font-size:15.5px; }

  /* resume review */
  .lp-roast { background:var(--card); border:1px solid var(--line); border-radius:24px; padding:22px; box-shadow:0 20px 50px -28px rgba(18,18,18,0.3); }
  .lp-drop { border:1.5px dashed #BDB6A6; border-radius:16px; padding:32px 16px; display:flex; flex-direction:column; align-items:center; gap:4px; text-align:center; cursor:pointer; transition:border-color .15s, background .15s; }
  .lp-drop:hover, .lp-drop.over { border-color:var(--brand); background:var(--brand-soft); }
  .lp-roast-row { display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; }
  .lp-input { flex:1 1 220px; min-width:0; padding:12px 16px; border-radius:100px; border:1px solid var(--line); background:#fff; font:inherit; font-size:15px; color:var(--ink); outline:none; }
  .lp-input:focus { border-color:var(--brand); box-shadow:0 0 0 3px var(--brand-soft); }
  .lp-error { margin-top:10px; padding:10px 14px; border-radius:12px; background:#FDECEC; color:#9B1C1C; font-size:14px; }

  /* faq */
  .lp-faq-grid { display:grid; grid-template-columns:minmax(0, 0.85fr) minmax(0, 1.15fr); gap:56px; }
  @media (max-width:860px) { .lp-faq-grid { grid-template-columns:1fr; gap:24px; } }
  .lp-faq { display:flex; flex-direction:column; gap:10px; }
  .lp-faq-item { background:var(--card); border:1px solid var(--line); border-radius:18px; }
  .lp-faq-item button { width:100%; display:flex; justify-content:space-between; align-items:center; gap:16px; padding:18px 20px; background:none; border:none; cursor:pointer;
    font:inherit; font-size:16.5px; font-weight:700; text-align:left; color:var(--ink); }
  .lp-faq-icon { width:28px; height:28px; border-radius:50%; background:var(--tint); display:flex; align-items:center; justify-content:center; font-size:20px; color:var(--brand); transition:transform .2s, background .2s; flex-shrink:0; }
  .lp-faq-item.open .lp-faq-icon { transform:rotate(45deg); background:var(--brand-soft); }
  .lp-faq-a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .25s ease; }
  .lp-faq-item.open .lp-faq-a { grid-template-rows:1fr; }
  .lp-faq-a p { overflow:hidden; color:var(--ink2); font-size:15.5px; line-height:1.65; padding:0 20px; }
  .lp-faq-item.open .lp-faq-a p { padding-bottom:18px; }

  /* final + footer */
  .lp-final { background:var(--brand); color:#fff; padding:96px 0; }
  .lp-final-h { font-family:var(--display); font-weight:800; font-size:clamp(44px, 7.4vw, 100px); line-height:.94; letter-spacing:-0.05em; max-width:900px; }
  .lp-final-h span { color:var(--mark); }
  .lp-footer { background:var(--ink); color:#fff; padding:56px 0 28px; }
  .lp-footer-top { display:flex; justify-content:space-between; gap:40px; flex-wrap:wrap; }
  .lp-footer-cols { display:grid; grid-template-columns:repeat(3, minmax(140px, auto)); gap:32px; }
  @media (max-width:640px) { .lp-footer-cols { grid-template-columns:1fr 1fr; } }
  .lp-footer-cols a { display:block; font-size:14px; opacity:.7; margin-top:9px; }
  .lp-footer-cols a:hover { opacity:1; }
  .lp-footer-h { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; opacity:.5; }
  .lp-footer-bottom { display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-top:44px; padding-top:20px; border-top:1px solid rgba(255,255,255,0.12); font-size:13px; opacity:.55; }

  /* mobile action bar */
  .lp-mbar { display:none; position:fixed; left:0; right:0; bottom:0; z-index:90; gap:8px; padding:10px 12px calc(10px + env(safe-area-inset-bottom));
    background:rgba(251,248,241,0.97); border-top:1px solid var(--line); backdrop-filter:blur(10px); }
  @media (max-width:768px) { .lp-mbar { display:flex; } .lp-footer { padding-bottom:100px; } .wa-float { bottom:84px !important; right:14px !important; } }
`
