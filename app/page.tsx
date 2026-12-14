'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import LeadCapturePopup from './components/LeadCapturePopup'
import { track } from '@/lib/analytics'
import { RESULTS } from '@/lib/results'
import { SESSION_TYPES } from '@/lib/sessions-shared'

/*
  Landing page, written for one reader: a BBA/BCom student from a college recruiters don't visit,
  on their phone, anxious and sceptical. The page answers their questions in the order they ask them:
  is this for me → has it worked for people like me → what happens if I join → who helps me →
  what does it cost / what's the risk → what do I do now.
  Primary action everywhere: a free 15-min call (the bridge to a cohort). Secondary: the free resume review.
*/

// Transparent-background masks, painted in ink with brightness(0). Lowercase filenames (Vercel is case-sensitive).
const COMPANY_LOGOS = [
  { name: 'BCG', src: '/logos/bcg.svg', h: 22 },
  { name: 'Bain & Company', src: '/logos/bain.svg', h: 14 },
  { name: 'Deloitte', src: '/logos/Deloitte.png', h: 22 },
  { name: 'EY', src: '/logos/EY.png', h: 22 },
  { name: 'KPMG', src: '/logos/kpmg.png', h: 18 },
  { name: 'Goldman Sachs', src: '/logos/goldman-sachs.png', h: 20 },
  { name: 'Citi', src: '/logos/citi.svg', h: 18 },
  { name: 'American Express', src: '/logos/american-express.png', h: 21 },
  { name: 'S&P Global', src: '/logos/snp-global.png', h: 13 },
  { name: 'Macquarie Group', src: '/logos/macquarie.png', h: 30 },
  { name: 'Aon', src: '/logos/aon.svg', h: 16 },
  { name: 'Razorpay', src: '/logos/razorpay.svg', h: 16 },
  { name: 'PhonePe', src: '/logos/phonepe.png', h: 15 },
  { name: 'Zomato', src: '/logos/zomato.svg', h: 14 },
  { name: 'Blinkit', src: '/logos/blinkit.png', h: 16 },
  { name: 'Nykaa', src: '/logos/nykaa.png', h: 16 },
  { name: 'Tata 1mg', src: '/logos/tata-1mg.png', h: 22 },
  { name: 'Urban Company', src: '/logos/urbancompany.png', h: 28 },
]

// Hero shows three outcomes; the results wall shows everyone else. Nobody appears twice.
const HERO_SLUGS = ['karnveer', 'ayushi', 'vyom']
const MENTOR_SLUGS = new Set(['aman']) // Aman is shown as a mentor

const MENTORS = [
  { name: 'Anirudh Agarwal', photo: '/founders/anirudh.png', role: 'Associate Consultant, Aon', note: 'Co-founder. Christ University. Good at working out why your applications are not getting replies.', linkedin: 'https://www.linkedin.com/in/anirudh-agarwal-36591220b/' },
  { name: 'Sanya Srivastava', photo: '/founders/sanya.png', role: 'FP&A, Palo Alto Networks', note: 'Co-founder. Christ University. Moved into core finance off-campus with no CA, CFA or MBA.', linkedin: 'https://www.linkedin.com/in/sanya-srivastava-bb8806273/' },
  { name: 'Aditya', photo: '/mentors/aditya.webp', role: 'BCG (PPO), ex-Bain, ex-McKinsey', note: 'IIM Ahmedabad. Has seen consulting recruitment from both sides of the table.' },
  { name: 'Aman', photo: '/results/aman.webp', role: 'Financial Operations, S&P Global', note: 'Delhi University. Built his own cold email system and got offers from Zomato and S&P.' },
  { name: 'Reesa Kaur', photo: '/mentors/reesa.webp', role: 'Educational Initiatives', note: "St. Stephen's College. Previously at PepsiCo, adidas and The Economic Times." },
  { name: 'Suhani', photo: '/mentors/suhani.webp', role: 'Brand Marketing, Plum', note: 'Symbiosis Pune. Got four brand marketing offers through cold emails in about a month.' },
]

const PAINS = [
  'I have applied to 100+ jobs on LinkedIn and Naukri and heard back from two.',
  'My college placements only bring sales roles. I want consulting, finance or a startup.',
  "I don't know anyone at the companies I want to work at.",
  "I have rewritten my resume five times and still don't know what is wrong with it.",
]

const TESTIMONIALS = [
  { name: 'Sowmya Bhaskaran', text: 'The level of genuine support, guidance and encouragement provided throughout the journey is truly rare to find.' },
  { name: 'Karthik R H', text: 'Definitely a worthwhile investment. I have known Anirudh bhaiya for months. He is always on his toes to help people out.' },
  { name: 'Vanshika Khetan', text: "Can't ask for a better mentor! Do join the cohort, guys." },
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
    for: 'For students looking for their first off-campus internship in consulting, finance or a startup.',
    items: ['Weekly live sessions with your mentor', 'Resume and LinkedIn review', 'Cold email templates and a targeting plan', 'A target list of companies for your goals', 'Interview preparation and mock rounds'],
  },
  {
    key: 'placement', name: 'Placement Cohort', length: 'Until you are placed', href: '/cohort', featured: true,
    for: 'For final-year students and graduates looking for a full-time role. Most students choose this one.',
    items: ['Everything in the Internship Cohort', '8 one-on-one sessions with your own mentor', 'Resume and LinkedIn reviewed every week', 'Company-specific prep and mock interviews for real calls', 'Introductions at target companies where possible', 'Support until you have an offer'],
  },
]

const initials = (n: string) => n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()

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
            <a href="#mentors" className="hide-md">Mentors</a>
            <a href="#programs" className="hide-md">Programs</a>
            <a href="/dashboard" className="hide-sm">Log in</a>
            <button className="lp-btn lp-btn-primary lp-btn-sm" onClick={() => openCall('nav')}>Book a free call</button>
          </div>
        </div>
      </nav>

      {/* HERO: who it's for, the promise, proof, one action */}
      <header className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div>
            <p className="lp-eyebrow">For BBA, BCom and other non-tech students</p>
            <h1 className="lp-h1">Get hired off‑campus, even if your college doesn&apos;t place you.</h1>
            <p className="lp-lead">
              We pair you with a mentor who got their own job off-campus. Every week, they help you fix your resume,
              find the right people to email, and prepare for the interviews you get.
            </p>
            <div className="lp-cta-row">
              <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => openCall('hero')}>Book a free 15-min call</button>
              <a href="#roast" className="lp-btn lp-btn-secondary lp-btn-lg" onClick={cta('roast_anchor', 'hero')}>Get a free resume review</a>
            </div>
            <p className="lp-fine">Free call, no payment. We&apos;ll tell you honestly whether we can help.</p>
            <div className="lp-proof-line">
              <b>300+ students</b> from <b>50+ colleges</b> have worked with us. Fastest offer: <b>12 days</b>.
            </div>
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
            <Link href="/results" className="lp-offer-more" onClick={cta('see_all_results', 'hero')}>See all {RESULTS.length} students →</Link>
          </div>
        </div>

        <div className="lp-wrap">
          <p className="lp-logos-label">Our students have been shortlisted or hired at</p>
          <div className="lp-logos">
            {COMPANY_LOGOS.map(c => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={c.name} src={c.src} alt={c.name} title={c.name} style={{ height: Math.round(c.h * 1.1) }} />
            ))}
          </div>
        </div>
      </header>

      {/* PROBLEM: mirror their situation so they know this is for them */}
      <section className="lp-section">
        <div className="lp-wrap lp-two">
          <div>
            <h2 className="lp-h2">Does this sound like you?</h2>
            <p className="lp-body" style={{ marginTop: 16 }}>
              Applying through job portals puts you in a pile with thousands of other applications. Our students get interviews
              another way. They write to hiring managers and alumni directly, with a resume written for that exact role.
              We show you how, and we do it with you until it works.
            </p>
          </div>
          <ul className="lp-pains" data-reveal>
            {PAINS.map(p => <li key={p}>&ldquo;{p}&rdquo;</li>)}
          </ul>
        </div>
      </section>

      {/* RESULTS: the main proof */}
      <section id="results" className="lp-section lp-section-tint">
        <div className="lp-wrap">
          <div className="lp-head">
            <div>
              <h2 className="lp-h2">Where our students work now</h2>
              <p className="lp-body" style={{ marginTop: 10 }}>Real students, real offers. Most came from colleges these companies don&apos;t recruit from.</p>
            </div>
            <Link href="/results" className="lp-textlink" onClick={cta('see_all_results', 'results')}>See all results →</Link>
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
        </div>
      </section>

      {/* HOW IT WORKS: the real curriculum, week by week */}
      <section id="how" className="lp-section">
        <div className="lp-wrap">
          <div className="lp-head">
            <div>
              <h2 className="lp-h2">What happens after you join</h2>
              <p className="lp-body" style={{ marginTop: 10, maxWidth: 620 }}>
                You get your own mentor and one 1:1 session a week. Each week has one goal, and your mentor checks your progress before moving on.
              </p>
            </div>
          </div>
          <ol className="lp-weeks">
            {SESSION_TYPES.map(t => (
              <li key={t.id} className="lp-week" data-reveal>
                <span className="lp-week-no">Week {t.week}</span>
                <span className="lp-week-title">{t.label}</span>
                <span className="lp-muted lp-week-hint">{t.hint}</span>
              </li>
            ))}
          </ol>
          <div className="lp-between" data-reveal>
            <b>Between sessions</b> you track every application in your dashboard, get action items from your mentor after each call,
            and get a reminder if you go quiet. Mock interviews are for real interview calls you have landed.
          </div>
        </div>
      </section>

      {/* MENTORS */}
      <section id="mentors" className="lp-section lp-section-tint">
        <div className="lp-wrap">
          <div className="lp-head">
            <div>
              <h2 className="lp-h2">Your mentor got hired the same way</h2>
              <p className="lp-body" style={{ marginTop: 10 }}>Every mentor went through off-campus hiring themselves. You&apos;re matched with one of them.</p>
            </div>
          </div>
          <div className="lp-mentors">
            {MENTORS.map((m, i) => (
              <article key={m.name} className="lp-mentor" data-reveal style={{ transitionDelay: `${(i % 3) * 0.05}s` }}>
                <Image src={m.photo} alt={m.name} width={144} height={144} quality={80} className="lp-mentor-photo" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="lp-mentor-name">{m.name}</span>
                    {m.linkedin && (
                      <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="lp-li">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
                      </a>
                    )}
                  </div>
                  <div className="lp-mentor-role">{m.role}</div>
                  <p className="lp-muted" style={{ fontSize: 14, lineHeight: 1.55, marginTop: 8 }}>{m.note}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="lp-quotes">
            {TESTIMONIALS.map(t => (
              <figure key={t.name} className="lp-quote" data-reveal>
                <blockquote>&ldquo;{t.text}&rdquo;</blockquote>
                <figcaption>{t.name}, cohort student</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* PROGRAMS + risk reversal */}
      <section id="programs" className="lp-section">
        <div className="lp-wrap">
          <div className="lp-head">
            <div>
              <h2 className="lp-h2">Two ways to work with us</h2>
              <p className="lp-body" style={{ marginTop: 10 }}>Both are live and run in small batches. One-time fee, no subscription.</p>
            </div>
          </div>
          <div className="lp-programs">
            {PROGRAMS.map(p => (
              <div key={p.key} className={`lp-program${p.featured ? ' featured' : ''}`} data-reveal>
                {p.featured && <span className="lp-program-flag">Most students choose this</span>}
                <div className="lp-program-len">{p.length}</div>
                <h3 className="lp-program-name">{p.name}</h3>
                <p className="lp-muted" style={{ fontSize: 15, lineHeight: 1.55 }}>{p.for}</p>
                <ul className="lp-checks">{p.items.map(it => <li key={it}>{it}</li>)}</ul>
                <a href={p.href} className={`lp-btn ${p.featured ? 'lp-btn-primary' : 'lp-btn-secondary'}`} style={{ width: '100%', justifyContent: 'center' }} onClick={cta(`${p.key}_cohort`, 'programs')}>
                  See the {p.name} →
                </a>
              </div>
            ))}
          </div>
          <div className="lp-risk" data-reveal>
            <div>
              <b>Not sure which one fits?</b>
              <p className="lp-muted" style={{ marginTop: 4, lineHeight: 1.55 }}>
                Book a free 15-minute call. Or start with a 1:1 strategy session for ₹549, which is fully credited if you join a cohort within 30 days.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="lp-btn lp-btn-primary" onClick={() => openCall('programs')}>Book a free call</button>
              <a href="/book" className="lp-btn lp-btn-secondary" onClick={cta('strategy_session', 'programs')}>Strategy session, ₹549</a>
            </div>
          </div>
        </div>
      </section>

      {/* RESUME REVIEW: for people not ready to talk */}
      <section id="roast" className="lp-section lp-section-tint">
        <div className="lp-wrap lp-two" style={{ alignItems: 'center' }}>
          <div>
            <h2 className="lp-h2">Not ready to talk? Start with your resume.</h2>
            <p className="lp-body" style={{ marginTop: 14 }}>
              Upload your resume and our AI reviews it the way a recruiter would, line by line. You&apos;ll see what is getting it
              rejected and how to fix it. It&apos;s free and takes about 30 seconds. Over 3,200 students have used it.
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

      {/* FAQ: objections */}
      <section className="lp-section">
        <div className="lp-wrap lp-faq-grid">
          <div>
            <h2 className="lp-h2">Questions students ask us</h2>
            <p className="lp-body" style={{ marginTop: 12 }}>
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
        <div className="lp-wrap" style={{ maxWidth: 760, textAlign: 'center' }}>
          <h2 className="lp-h2" style={{ color: '#fff' }}>Talk to us for 15 minutes</h2>
          <p style={{ fontSize: 17, lineHeight: 1.6, opacity: 0.85, margin: '14px auto 28px', maxWidth: 560 }}>
            Tell us your college, the roles you want and what you have tried so far. We&apos;ll tell you what we would do in your place,
            whether or not you join.
          </p>
          <div className="lp-cta-row" style={{ justifyContent: 'center' }}>
            <button className="lp-btn lp-btn-white lp-btn-lg" onClick={() => openCall('final')}>Book a free 15-min call</button>
            <a href="#roast" className="lp-btn lp-btn-ghost lp-btn-lg" onClick={cta('roast_anchor', 'final')}>Get a free resume review</a>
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
        <a href="#roast" className="lp-btn lp-btn-secondary" onClick={cta('roast_anchor', 'mobile_bar')}>Resume review</a>
      </div>
    </main>
  )
}

const CSS = `
  .lp { --bg:#FBFAF7; --tint:#F3F1EC; --card:#FFFFFF; --ink:#141414; --ink2:#55534E; --line:#E4E1DA;
    --brand:#2B50E8; --brand-dark:#1E3BB8; --brand-soft:#EAEEFF; --green:#0F7A55; --green-soft:#E3F4EC;
    --display:var(--font-display), 'Bricolage Grotesque', system-ui, sans-serif; --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif;
    background:var(--bg); color:var(--ink); font-family:var(--body); font-size:16px; overflow-x:clip; -webkit-font-smoothing:antialiased; }
  .lp *, .lp *::before, .lp *::after { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  .lp a { color:inherit; text-decoration:none; }
  .lp-wrap { max-width:1160px; margin:0 auto; padding:0 20px; }
  .lp-muted { color:var(--ink2); }
  [data-reveal] { opacity:0; transform:translateY(12px); transition:opacity .5s ease, transform .5s ease; }
  [data-reveal].in { opacity:1; transform:none; }
  @media (prefers-reduced-motion:reduce) { [data-reveal] { opacity:1; transform:none; transition:none; } }
  #results, #how, #mentors, #programs, #roast { scroll-margin-top:72px; }

  /* type */
  .lp-h1 { font-family:var(--display); font-weight:700; font-size:clamp(36px, 5vw, 60px); line-height:1.06; letter-spacing:-0.025em; margin:14px 0 18px; }
  .lp-h2 { font-family:var(--display); font-weight:700; font-size:clamp(28px, 3.4vw, 42px); line-height:1.12; letter-spacing:-0.02em; }
  .lp-lead { font-size:clamp(17px, 1.6vw, 19px); line-height:1.6; color:var(--ink2); max-width:560px; }
  .lp-body { font-size:17px; line-height:1.65; color:var(--ink2); max-width:560px; }
  .lp-eyebrow { display:inline-block; font-size:14px; font-weight:600; color:var(--brand-dark); background:var(--brand-soft); padding:6px 12px; border-radius:8px; }
  .lp-fine { font-size:13.5px; color:var(--ink2); margin-top:12px; }
  .lp-textlink { background:none; border:none; font:inherit; font-weight:600; color:var(--brand); cursor:pointer; white-space:nowrap; }
  .lp-textlink:hover { text-decoration:underline; text-underline-offset:3px; }

  /* buttons */
  .lp-btn { display:inline-flex; align-items:center; gap:8px; padding:12px 20px; border-radius:10px; font-family:var(--body); font-weight:600; font-size:15.5px;
    cursor:pointer; border:1px solid transparent; transition:background .15s, border-color .15s, transform .1s; white-space:nowrap; }
  .lp-btn:active { transform:translateY(1px); }
  .lp-btn:disabled { opacity:.55; cursor:not-allowed; }
  .lp-btn-sm { padding:9px 14px; font-size:14.5px; }
  .lp-btn-lg { padding:15px 24px; font-size:16.5px; }
  .lp-btn-primary { background:var(--brand); color:#fff !important; }
  .lp-btn-primary:hover:not(:disabled) { background:var(--brand-dark); }
  .lp-btn-secondary { background:var(--card); color:var(--ink); border-color:var(--line); }
  .lp-btn-secondary:hover { border-color:var(--ink); }
  .lp-btn-white { background:#fff; color:var(--brand-dark) !important; }
  .lp-btn-ghost { background:transparent; color:#fff !important; border-color:rgba(255,255,255,0.45); }
  .lp-btn-ghost:hover { border-color:#fff; }
  .lp-cta-row { display:flex; gap:12px; flex-wrap:wrap; margin-top:28px; }
  @media (max-width:520px) { .lp-hero .lp-cta-row .lp-btn { width:100%; justify-content:center; } }

  /* nav */
  .lp-nav { position:sticky; top:0; z-index:100; background:rgba(251,250,247,0.92); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); border-bottom:1px solid transparent; transition:border-color .2s; }
  .lp-nav.scrolled { border-color:var(--line); }
  .lp-nav-in { display:flex; align-items:center; justify-content:space-between; gap:16px; height:64px; }
  .lp-logo { display:inline-flex; align-items:center; gap:9px; font-family:var(--display); font-weight:700; font-size:19px; letter-spacing:-0.01em; }
  .lp-logo-mark { width:28px; height:28px; border-radius:8px; background:var(--brand); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:16px; font-weight:800; }
  .lp-nav-links { display:flex; align-items:center; gap:26px; font-size:15px; font-weight:500; }
  .lp-nav-links > a:hover { color:var(--brand); }
  @media (max-width:900px) { .hide-md { display:none; } }
  @media (max-width:520px) { .hide-sm { display:none; } .lp-logo { font-size:17px; } }

  /* hero */
  .lp-hero { padding:56px 0 40px; }
  .lp-hero-grid { display:grid; grid-template-columns:minmax(0, 1.1fr) minmax(0, 0.9fr); gap:56px; align-items:center; }
  @media (max-width:940px) { .lp-hero-grid { grid-template-columns:1fr; gap:36px; } .lp-hero { padding-top:32px; } }
  .lp-proof-line { margin-top:28px; padding-top:20px; border-top:1px solid var(--line); font-size:15px; color:var(--ink2); }
  .lp-proof-line b { color:var(--ink); }
  .lp-hero-cards { display:flex; flex-direction:column; gap:12px; }
  .lp-offer { display:flex; gap:14px; align-items:center; padding:14px; background:var(--card); border:1px solid var(--line); border-radius:14px;
    box-shadow:0 1px 2px rgba(20,20,20,0.04), 0 8px 24px -12px rgba(20,20,20,0.12); transition:border-color .15s; }
  .lp-offer:hover { border-color:var(--brand); }
  @media (min-width:941px) { .lp-offer:nth-child(2) { margin-left:28px; } .lp-offer:nth-child(3) { margin-left:8px; } }
  .lp-offer-photo { width:64px; height:64px; border-radius:12px; object-fit:cover; object-position:center 25%; flex-shrink:0; background:var(--tint); }
  .lp-offer-name { font-weight:700; font-size:15.5px; }
  .lp-offer-name span { font-weight:500; color:var(--ink2); font-size:13.5px; }
  .lp-offer-role { font-size:14.5px; margin:2px 0 8px; color:var(--ink2); }
  .lp-offer-role b { color:var(--ink); }
  .lp-offer-more { align-self:flex-end; font-weight:600; font-size:14.5px; color:var(--brand); padding:4px 2px; }
  .lp-tag-green { display:inline-block; font-size:12.5px; font-weight:600; color:var(--green); background:var(--green-soft); padding:3px 9px; border-radius:6px; }
  .lp-initials { display:inline-flex; align-items:center; justify-content:center; font-family:var(--display); font-weight:700; color:var(--ink2); font-size:20px; }
  .lp-logos-label { text-align:center; font-size:14px; color:var(--ink2); margin:56px 0 18px; }
  .lp-logos { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:18px 36px; max-width:1000px; margin:0 auto; }
  .lp-logos img, .lp-ink { filter:brightness(0); opacity:.55; width:auto; max-width:120px; object-fit:contain; }
  @media (max-width:560px) { .lp-logos { gap:14px 24px; } .lp-logos img { max-width:86px; transform:scale(.85); } }

  /* sections */
  .lp-section { padding:88px 0; }
  .lp-section-tint { background:var(--tint); }
  @media (max-width:640px) { .lp-section { padding:60px 0; } }
  .lp-head { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; flex-wrap:wrap; margin-bottom:36px; }
  .lp-two { display:grid; grid-template-columns:1fr 1fr; gap:56px; }
  @media (max-width:860px) { .lp-two { grid-template-columns:1fr; gap:28px; } }

  /* pains */
  .lp-pains { list-style:none; display:flex; flex-direction:column; gap:12px; }
  .lp-pains li { background:var(--card); border:1px solid var(--line); border-left:3px solid var(--brand); border-radius:10px; padding:16px 18px; font-size:16px; line-height:1.5; }

  /* results wall */
  .lp-wall { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; }
  @media (max-width:1060px) { .lp-wall { grid-template-columns:repeat(3, 1fr); } }
  @media (max-width:760px) { .lp-wall { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:480px) { .lp-wall { grid-template-columns:1fr; } }
  .lp-student { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:16px; display:flex; flex-direction:column; }
  .lp-student-photo { width:56px; height:56px; border-radius:50%; object-fit:cover; object-position:center 25%; flex-shrink:0; background:var(--tint); }
  .lp-student-name { font-weight:700; font-size:15.5px; line-height:1.25; }
  .lp-student-job { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:14px; padding-top:12px; border-top:1px solid var(--line); font-size:13.5px; color:var(--ink2); }
  .lp-student-quote { font-size:14px; line-height:1.55; margin-top:10px; color:var(--ink); }

  /* weeks */
  .lp-weeks { list-style:none; display:grid; grid-template-columns:repeat(4, 1fr); gap:12px; }
  @media (max-width:960px) { .lp-weeks { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:480px) { .lp-weeks { grid-template-columns:1fr; } }
  .lp-week { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px; display:flex; flex-direction:column; gap:4px; }
  .lp-week-no { font-size:13px; font-weight:700; color:var(--brand); }
  .lp-week-title { font-family:var(--display); font-weight:700; font-size:18.5px; line-height:1.25; }
  .lp-week-hint { font-size:14px; line-height:1.5; }
  .lp-between { margin-top:16px; padding:18px 20px; border-radius:12px; background:var(--brand-soft); color:#1c2a6b; font-size:15.5px; line-height:1.6; }

  /* mentors */
  .lp-mentors { display:grid; grid-template-columns:repeat(3, 1fr); gap:14px; }
  @media (max-width:960px) { .lp-mentors { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:600px) { .lp-mentors { grid-template-columns:1fr; } }
  .lp-mentor { display:flex; gap:16px; background:var(--card); border:1px solid var(--line); border-radius:14px; padding:18px; }
  .lp-mentor-photo { width:72px; height:72px; border-radius:12px; object-fit:cover; object-position:center 20%; flex-shrink:0; }
  .lp-mentor-name { font-weight:700; font-size:16.5px; }
  .lp-mentor-role { font-size:14px; font-weight:600; color:var(--brand-dark); margin-top:2px; }
  .lp-li { display:inline-flex; color:var(--ink2); }
  .lp-li:hover { color:var(--brand); }
  .lp-quotes { display:grid; grid-template-columns:repeat(3, 1fr); gap:14px; margin-top:28px; }
  @media (max-width:860px) { .lp-quotes { grid-template-columns:1fr; } }
  .lp-quote { padding:20px; border-radius:14px; background:var(--card); border:1px solid var(--line); }
  .lp-quote blockquote { font-size:16px; line-height:1.55; }
  .lp-quote figcaption { margin-top:12px; font-size:13.5px; color:var(--ink2); font-weight:600; }

  /* programs */
  .lp-programs { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  @media (max-width:820px) { .lp-programs { grid-template-columns:1fr; gap:24px; } }
  .lp-program { position:relative; display:flex; flex-direction:column; background:var(--card); border:1px solid var(--line); border-radius:16px; padding:28px; }
  .lp-program.featured { border:2px solid var(--brand); }
  .lp-program-flag { position:absolute; top:-13px; left:24px; background:var(--brand); color:#fff; font-size:12.5px; font-weight:700; padding:4px 10px; border-radius:6px; }
  .lp-program-len { font-size:13.5px; font-weight:700; color:var(--brand); }
  .lp-program-name { font-family:var(--display); font-weight:700; font-size:26px; margin:4px 0 8px; letter-spacing:-0.01em; }
  .lp-checks { list-style:none; display:flex; flex-direction:column; gap:9px; margin:20px 0 24px; font-size:15px; }
  .lp-checks li { position:relative; padding-left:26px; line-height:1.45; }
  .lp-checks li::before { content:''; position:absolute; left:2px; top:4px; width:14px; height:8px; border-left:2.5px solid var(--green); border-bottom:2.5px solid var(--green); transform:rotate(-45deg); }
  .lp-program .lp-btn { margin-top:auto; }
  .lp-risk { margin-top:16px; display:flex; justify-content:space-between; align-items:center; gap:20px; flex-wrap:wrap; padding:20px 24px; border-radius:14px; border:1px dashed var(--ink2); }
  .lp-risk > div:first-child { max-width:560px; font-size:15.5px; }

  /* resume review */
  .lp-roast { background:var(--card); border:1px solid var(--line); border-radius:16px; padding:20px; box-shadow:0 8px 24px -14px rgba(20,20,20,0.2); }
  .lp-drop { border:1.5px dashed #BDB8AE; border-radius:12px; padding:28px 16px; display:flex; flex-direction:column; align-items:center; gap:4px; text-align:center; cursor:pointer; transition:border-color .15s, background .15s; }
  .lp-drop:hover, .lp-drop.over { border-color:var(--brand); background:var(--brand-soft); }
  .lp-roast-row { display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; }
  .lp-input { flex:1 1 220px; min-width:0; padding:12px 14px; border-radius:10px; border:1px solid var(--line); background:#fff; font:inherit; font-size:15px; color:var(--ink); outline:none; }
  .lp-input:focus { border-color:var(--brand); box-shadow:0 0 0 3px var(--brand-soft); }
  .lp-error { margin-top:10px; padding:10px 12px; border-radius:8px; background:#FDECEC; color:#9B1C1C; font-size:14px; }

  /* faq */
  .lp-faq-grid { display:grid; grid-template-columns:minmax(0, 0.8fr) minmax(0, 1.2fr); gap:56px; }
  @media (max-width:860px) { .lp-faq-grid { grid-template-columns:1fr; gap:24px; } }
  .lp-faq { border-top:1px solid var(--line); }
  .lp-faq-item { border-bottom:1px solid var(--line); }
  .lp-faq-item button { width:100%; display:flex; justify-content:space-between; align-items:center; gap:16px; padding:18px 0; background:none; border:none; cursor:pointer;
    font:inherit; font-size:16.5px; font-weight:600; text-align:left; color:var(--ink); }
  .lp-faq-icon { font-size:22px; color:var(--brand); transition:transform .2s; flex-shrink:0; }
  .lp-faq-item.open .lp-faq-icon { transform:rotate(45deg); }
  .lp-faq-a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .25s ease; }
  .lp-faq-item.open .lp-faq-a { grid-template-rows:1fr; }
  .lp-faq-a p { overflow:hidden; color:var(--ink2); font-size:15.5px; line-height:1.65; }
  .lp-faq-item.open .lp-faq-a p { padding-bottom:18px; }

  /* final + footer */
  .lp-final { background:var(--brand); color:#fff; padding:80px 0; }
  .lp-footer { background:#111; color:#fff; padding:56px 0 28px; }
  .lp-footer-top { display:flex; justify-content:space-between; gap:40px; flex-wrap:wrap; }
  .lp-footer-cols { display:grid; grid-template-columns:repeat(3, minmax(140px, auto)); gap:32px; }
  @media (max-width:640px) { .lp-footer-cols { grid-template-columns:1fr 1fr; } }
  .lp-footer-cols a { display:block; font-size:14px; opacity:.7; margin-top:9px; }
  .lp-footer-cols a:hover { opacity:1; }
  .lp-footer-h { font-size:13px; font-weight:700; opacity:.5; text-transform:uppercase; letter-spacing:.06em; }
  .lp-footer-bottom { display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-top:44px; padding-top:20px; border-top:1px solid rgba(255,255,255,0.12); font-size:13px; opacity:.55; }

  /* mobile action bar */
  .lp-mbar { display:none; position:fixed; left:0; right:0; bottom:0; z-index:90; gap:8px; padding:10px 12px calc(10px + env(safe-area-inset-bottom));
    background:rgba(251,250,247,0.97); border-top:1px solid var(--line); backdrop-filter:blur(10px); }
  @media (max-width:768px) { .lp-mbar { display:flex; } .lp-footer { padding-bottom:100px; } .wa-float { bottom:84px !important; right:14px !important; } }
`
