'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import LeadCapturePopup from './components/LeadCapturePopup'
import { track } from '@/lib/analytics'
import { RESULTS } from '@/lib/results'

// Every file here must be a transparent-background mask — the strip paints them in ink with
// brightness(0), so any solid background renders as a block. Raw sources live in
// /_raw-logos (gitignored). Filenames stay all-lowercase: Windows is case-insensitive, Vercel is not.
const COMPANY_LOGOS = [
  { name: 'BCG',              src: '/logos/bcg.svg',              h: 22 },
  { name: 'Bain & Company',   src: '/logos/bain.svg',             h: 14 },
  { name: 'Deloitte',         src: '/logos/Deloitte.png',         h: 22 },
  { name: 'EY',               src: '/logos/EY.png',               h: 22 },
  { name: 'KPMG',             src: '/logos/kpmg.png',             h: 18 },
  { name: 'Goldman Sachs',    src: '/logos/goldman-sachs.png',    h: 20 },
  { name: 'D. E. Shaw & Co',  src: '/logos/de-shaw.png',          h: 14 },
  { name: 'Citi',             src: '/logos/citi.svg',             h: 18 },
  { name: 'HSBC',             src: '/logos/hsbc.png',             h: 15 },
  { name: 'American Express', src: '/logos/american-express.png', h: 21 },
  { name: 'S&P Global',       src: '/logos/snp-global.png',       h: 13 },
  { name: 'Macquarie Group',  src: '/logos/macquarie.png',        h: 30 },
  { name: 'Kroll',            src: '/logos/kroll.png',            h: 15 },
  { name: 'TresVista',        src: '/logos/tresvista.png',        h: 15 },
  { name: 'Everest Group',    src: '/logos/everest-group.png',    h: 16 },
  { name: 'Redseer',          src: '/logos/redseer.png',          h: 13 },
  { name: 'Takshashila',      src: '/logos/takshashila.png',      h: 17 },
  { name: 'Aon',              src: '/logos/aon.svg',              h: 16 },
  { name: 'HP',               src: '/logos/hp.png',               h: 20 },
  { name: 'Razorpay',         src: '/logos/razorpay.svg',         h: 16 },
  { name: 'PhonePe',          src: '/logos/phonepe.png',          h: 15 },
  { name: 'IAC',              src: '/logos/iac.png',              h: 20 },
  { name: 'Zomato',           src: '/logos/zomato.svg',           h: 14 },
  { name: 'District by Zomato', src: '/logos/district.png',       h: 20 },
  { name: 'Blinkit',          src: '/logos/blinkit.png',          h: 16 },
  { name: 'Nykaa',            src: '/logos/nykaa.png',            h: 16 },
  { name: 'Tata 1mg',         src: '/logos/tata-1mg.png',         h: 22 },
  { name: 'Urban Company',    src: '/logos/urbancompany.png',     h: 28 },
  { name: 'MyGate',           src: '/logos/mygate.png',           h: 16 },
  { name: 'Plum',             src: '/logos/plum.png',             h: 17 },
  { name: 'Pocket FM',        src: '/logos/pocket-fm.png',        h: 26 },
  { name: 'Snabbit',          src: '/logos/snabbit.png',          h: 13 },
]

// Mentor brief — source: "Beyond Campus Mentors.pdf" carousel
type MentorProof =
  | { kind: 'chips'; label: string; items: string[]; highlight?: number }
  | { kind: 'stats'; items: { value: string; label: string }[]; groups?: { label: string; items: string[]; highlight?: number }[] }
  | { kind: 'tracker'; label: string; rows: { org: string; outcome: 'Joined' | 'Offer' | 'Interview call' }[] }
  | { kind: 'path'; items: { org: string; note: string }[] }
type Mentor = {
  name: string; photo: string; role: string; meta: string; founder?: boolean; linkedin?: string
  hook: [string, string]; bio: string; proof: MentorProof; pronoun: 'him' | 'her'; talkIf: string
}
const MENTORS: Mentor[] = [
  {
    name: 'Anirudh Agarwal', photo: '/founders/anirudh.png', role: 'Associate Consultant @ Aon', meta: 'Christ University',
    founder: true, linkedin: 'https://www.linkedin.com/in/anirudh-agarwal-36591220b/',
    hook: ['When you can’t tell what’s going wrong,', 'talk to Anirudh.'],
    bio: 'His thing is diagnosis, not generic advice. Anirudh figures out exactly what’s not working in your approach, then how to fix it.',
    proof: { kind: 'chips', label: 'A few notable mentee calls, among others', items: ['Deloitte', 'EY', 'KPMG', 'BCN', 'BCG', 'FSG', 'Samagra', 'Everest Group', 'NRI'], highlight: 3 },
    pronoun: 'him', talkIf: 'you’re applying, getting nowhere, and can’t work out why.',
  },
  {
    name: 'Sanya Srivastava', photo: '/founders/sanya.png', role: 'FP&A @ Palo Alto Networks', meta: 'Christ University',
    founder: true, linkedin: 'https://www.linkedin.com/in/sanya-srivastava-bb8806273/',
    hook: ['A “no” isn’t the end of the road.', 'Find the next door.'],
    bio: 'No CA, no CFA, no MBA. Placed into a role she didn’t want, she went off-campus instead and moved into core finance. She knows how to find the right hiring manager.',
    proof: { kind: 'stats', items: [{ value: '5,000+', label: 'cold emails sent' }, { value: '300+', label: 'students mentored' }], groups: [
      { label: 'Offers', items: ['Accenture Strategy', 'Palo Alto Networks'], highlight: 2 },
      { label: 'Interview calls', items: ['FSG', 'ZS Associates', 'Everest Group', 'NRI', 'Finalta by McKinsey', 'RedSeer', 'Aon', 'BCN', 'Samagra'], highlight: 0 },
    ] },
    pronoun: 'her', talkIf: 'you’re aiming for finance or corporate roles without the “right” degree.',
  },
  {
    name: 'Aditya', photo: '/mentors/aditya.webp', role: 'BCG PPO · ex-Bain, ex-McKinsey', meta: 'IIM Ahmedabad',
    hook: ['From McKinsey to Bain', 'to a BCG PPO.'],
    bio: 'If you’re trying to break into consulting, Aditya has seen the recruiting process from more than one side.',
    proof: { kind: 'path', items: [{ org: 'McKinsey', note: 'Intern' }, { org: 'Bain', note: 'Analyst' }, { org: 'BCG', note: 'PPO' }] },
    pronoun: 'him', talkIf: 'you want to get to the depths of consulting.',
  },
  {
    name: 'Aman', photo: '/results/aman.webp', role: 'Financial Operations @ S&P Global', meta: 'Delhi University · ex-Hike',
    hook: ['Stop sending cold emails randomly.', 'Build a system around them.'],
    bio: 'Automated his cold emails and built a proper outreach database. The calls followed within about a month.',
    proof: { kind: 'tracker', label: 'From his outreach tracker', rows: [
      { org: 'S&P Global', outcome: 'Joined' },
      { org: 'Zomato · Hyperpure', outcome: 'Offer' },
      { org: 'RegisterKaro · Masters’ Union', outcome: 'Offer' },
      { org: 'RedSeer · Blinkit · Aon', outcome: 'Interview call' },
      { org: 'Google Operations Center', outcome: 'Interview call' },
    ] },
    pronoun: 'him', talkIf: 'your outreach feels random and you want a process you can run end-to-end.',
  },
  {
    name: 'Reesa Kaur', photo: '/mentors/reesa.webp', role: 'Educational Initiatives', meta: 'St. Stephen’s College',
    hook: ['The one who knows how to', 'make the approach work.'],
    bio: 'You tried an approach. It isn’t working. Reesa is the one who works out exactly what to change — and why.',
    proof: { kind: 'chips', label: 'Previously', items: ['PepsiCo', 'adidas', 'The Economic Times'] },
    pronoun: 'her', talkIf: 'the strategy isn’t working and you need to figure out what to change.',
  },
  {
    name: 'Suhani', photo: '/mentors/suhani.webp', role: 'Brand Marketing Executive @ Plum', meta: 'Symbiosis, Pune',
    hook: ['Wanted brand marketing.', 'So she went after it.'],
    bio: 'Landed brand marketing offers through cold emailing alone — from first outreach to offers in about a month.',
    proof: { kind: 'stats', items: [{ value: '4+', label: 'offers via cold email' }, { value: '~1 mo', label: 'outreach to offers' }], groups: [{ label: 'Joined · other offers & opportunities', items: ['Plum', 'Nykaa', 'Snapdeal', 'Newme Asia'] }] },
    pronoun: 'her', talkIf: 'brand marketing is the goal, especially at consumer brands.',
  },
]

const FREE_TOOLS = [
  { icon: '🔥', title: 'AI Resume Roast', desc: 'Why recruiters ignore your resume, line by line. ~30 seconds.', href: '/resources/resume-roast', tag: 'Most popular' },
  { icon: '🎯', title: 'Job Tracker', desc: 'Kanban for applications, follow-up nudges, fresher job feed, AI outreach writer.', href: '/job-tracker', tag: 'Free' },
  { icon: '🧮', title: 'Apti: Aptitude Practice', desc: '10 adaptive questions a day and a readiness score for every company you target.', href: '/aptitude', tag: 'Free' },
  { icon: '📬', title: 'Email Tracker', desc: 'Know the moment a recruiter opens your email. Works with your Gmail.', href: '/read-receipts', tag: 'Free' },
  { icon: '✉️', title: 'Cold Email Pack', desc: 'The exact emails our students used to get replies from hiring managers.', href: '/resources/cold-email-pack', tag: '50 templates' },
  { icon: '💬', title: 'LinkedIn Scripts', desc: 'Word-for-word DMs that turn strangers into referrals.', href: '/resources/linkedin-scripts', tag: '20 scripts' },
  { icon: '📄', title: 'Resume Builder', desc: 'ATS-safe templates that survive the 6-second scan.', href: '/resources/resume-builder', tag: 'Free' },
  { icon: '📊', title: 'Excel Interview Prep', desc: 'The Excel tests analyst and finance roles screen with.', href: '/resources/excel-interview-prep', tag: 'Free' },
  { icon: '🛠️', title: 'Career Toolkit', desc: 'Role-by-role guides: consulting, finance, marketing, BD, ops, Founder’s Office.', href: '/resources/career-toolkit', tag: '15 roles' },
  { icon: '📚', title: 'Career Guides', desc: 'Off-campus playbooks: cold emails, consulting without an IIM, Founder’s Office.', href: '/guides', tag: 'Free' },
  { icon: '⏳', title: '20 Years in 60 Minutes', desc: 'A career life-simulator: 35 choices, 32 endings. Where are you headed?', href: '/20years', tag: 'New' },
]

const STEPS = [
  { no: '01', title: 'Diagnose', text: 'A mentor looks at your resume, LinkedIn and what you’ve tried, and finds what’s actually blocking you.' },
  { no: '02', title: 'Rebuild', text: 'Resume and profiles rewritten for the roles you want, plus a target list of companies and real people to reach.' },
  { no: '03', title: 'Reach out', text: 'Cold emails and LinkedIn DMs drafted with your mentor. Most students see 25+ replies in their first two weeks.' },
  { no: '04', title: 'Convert', text: 'Weekly 1:1s, mock interviews for your real calls, and accountability until an offer is signed.' },
]

const FAQS = [
  { q: 'Is this a recorded course or live sessions?', a: 'Everything is live — no pre-recorded lectures. The 1:1 session is a live video call you schedule at your convenience. The cohort has weekly live sessions with your mentor.' },
  { q: "I'm from a tier-2 or tier-3 college. Will this actually work for me?", a: "Most of our students are from tier-2 and tier-3 colleges. Off-campus hiring is about strategy, not your college name. The tactics we teach are built specifically for students who don't get recruiters walking onto campus." },
  { q: 'What kind of roles do your students get placed in?', a: "Consulting and finance are the most common. We also see a lot of placements in Founder's Office roles at startups, and in marketing, operations, and BD at fast-growing companies." },
  { q: 'How long will it take to see results?', a: 'Most students get their first meaningful signal — a reply, a LinkedIn intro, or an interview call — within two weeks. By week four, most have at least one active conversation going.' },
  { q: 'How much does it cost?', a: 'The 1:1 strategy session is ₹549. Cohort fees are shared when you fill the enrollment form — one-time payment, no subscriptions. And if you take the strategy session first, the full ₹549 is credited toward any cohort you join within 30 days, so trying us costs you nothing extra.' },
  { q: 'How is this different from watching YouTube videos or buying a course?', a: 'Personalization and accountability. We review your resume, build your specific target list, and stay with you until something moves. No generic content.' },
  { q: "What if I've been scammed by a placement program before?", a: "That's a fair concern — there are a lot of programs that over-promise. We keep all our free resources fully open so you can see exactly how we think before spending anything, and you can always book a free 15-minute call first. If you want a deeper test, the ₹549 strategy session is fully credited toward a cohort if you join within 30 days — so testing us costs nothing extra." },
  { q: 'Is my payment secure?', a: 'Yes — payments go through Razorpay. We never store card details.' },
]

const COMPARE: { label: string; yt: string; bc: string; c: string }[] = [
  { label: 'Personalized strategy', yt: '✗ Generic videos', bc: '✓ Built for your goal', c: '✗ Pre-scripted' },
  { label: 'Resume reviewed by a human', yt: '✗ Never', bc: '✓ Every week', c: '△ AI tools only' },
  { label: 'Cold emails written with you', yt: '✗ DIY in the dark', bc: '✓ Drafted with mentor', c: '△ Generic templates' },
  { label: 'Warm intros to hiring managers', yt: '✗ None', bc: '✓ Mentor-driven', c: '✗ None' },
  { label: 'Weekly accountability', yt: '✗ No one’s watching', bc: '✓ Until you’re placed', c: '✗ You + a video' },
  { label: 'Total investment', yt: 'Free*', bc: 'One-time fee', c: '₹5K–₹50K' },
]

const initials = (n: string) => n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()

const Label = ({ no, children }: { no: string; children: string }) => (
  <div className="lp-label" data-reveal>
    <span className="lp-label-no">{no}</span>
    <span className="lp-label-rule" />
    <span>{children}</span>
  </div>
)

const MentorCard = ({ m, i }: { m: Mentor; i: number }) => (
  <article className="lp-mentor" data-reveal style={{ transitionDelay: `${(i % 3) * 0.06}s` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Image src={m.photo} alt={m.name} width={64} height={64} quality={85} className="lp-mentor-photo" />
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="lp-mentor-name">{m.name}</span>
          {m.linkedin && (
            <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="lp-li">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
            </a>
          )}
        </div>
        <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 3 }}>{m.role}</div>
        <div className="lp-muted" style={{ fontSize: 12.5, marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {m.meta}{m.founder && <span className="lp-pill lp-pill-ink" style={{ fontSize: 10, padding: '2px 8px' }}>Co-founder</span>}
        </div>
      </div>
    </div>

    <h3 className="lp-mentor-hook">{m.hook[0]} <span>{m.hook[1]}</span></h3>
    <p className="lp-muted" style={{ fontSize: 14.5, lineHeight: 1.65, margin: '0 0 20px' }}>{m.bio}</p>

    <div style={{ marginBottom: 20 }}>
      {m.proof.kind === 'chips' && (
        <>
          <div className="lp-mini">{m.proof.label}</div>
          <div className="lp-chips">{m.proof.items.map((c, j) => <span key={c} className={j < (m.proof.kind === 'chips' ? m.proof.highlight ?? 1 : 1) ? 'on' : ''}>{c}</span>)}</div>
        </>
      )}
      {m.proof.kind === 'stats' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: m.proof.groups ? 16 : 0 }}>
            {m.proof.items.map(s => (
              <div key={s.label} className="lp-box">
                <div className="lp-display" style={{ fontSize: 26, lineHeight: 1 }}>{s.value}</div>
                <div className="lp-muted" style={{ fontSize: 12, marginTop: 5 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {m.proof.groups?.map((g, gi) => (
            <div key={g.label} style={{ marginTop: gi ? 14 : 0 }}>
              <div className="lp-mini">{g.label}</div>
              <div className="lp-chips">{g.items.map((c, j) => <span key={c} className={j < (g.highlight ?? 1) ? 'on' : ''}>{c}</span>)}</div>
            </div>
          ))}
        </>
      )}
      {m.proof.kind === 'tracker' && (
        <>
          <div className="lp-mini">{m.proof.label}</div>
          <div className="lp-tracker">
            {m.proof.rows.map(r => (
              <div key={r.org}>
                <span>{r.org}</span>
                <span className={`lp-pill ${r.outcome === 'Joined' ? 'lp-pill-accent' : r.outcome === 'Offer' ? 'lp-pill-ink' : 'lp-pill-soft'}`}>{r.outcome}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {m.proof.kind === 'path' && (
        <div className="lp-box" style={{ display: 'flex' }}>
          {m.proof.items.map((p, j, arr) => (
            <div key={p.org} style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', flexShrink: 0, border: '2px solid var(--ink)', background: j === arr.length - 1 ? 'var(--accent)' : 'transparent', borderColor: j === arr.length - 1 ? 'var(--accent)' : 'var(--ink)' }} />
                {j < arr.length - 1 && <span style={{ flex: 1, height: 1.5, background: 'var(--ink)', opacity: 0.25 }} />}
              </div>
              <div className="lp-display" style={{ fontSize: 17 }}>{p.org}</div>
              <div className="lp-muted" style={{ fontSize: 12 }}>{p.note}</div>
            </div>
          ))}
        </div>
      )}
    </div>

    <div className="lp-talk"><b>Talk to {m.pronoun} if</b> {m.talkIf}</div>
  </article>
)

export default function Home() {
  const router = useRouter()
  const [scrolled, setScrolled] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  // Popup state
  const [popupOpen, setPopupOpen] = useState(false)
  const [popupPreselect, setPopupPreselect] = useState<string | null>(null)
  const openPopup = (cohort?: string, source?: string) => {
    track('lead_popup_open', { preselect: cohort || 'none', source: source || 'unknown' })
    setPopupPreselect(cohort || null)
    setPopupOpen(true)
  }

  // GA click helper — every CTA reports what and where
  const cta = (name: string, location: string) => () => track('cta_click', { cta: name, location })

  // Hero roast widget state
  const roastInputRef = useRef<HTMLInputElement>(null)
  const [roastFile, setRoastFile] = useState<File | null>(null)
  const [roastEmail, setRoastEmail] = useState('')
  const [roastDrag, setRoastDrag] = useState(false)
  const [roastBusy, setRoastBusy] = useState(false)
  const [roastError, setRoastError] = useState<string | null>(null)

  const handleRoastFile = (f: File) => {
    setRoastError(null)
    if (f.type !== 'application/pdf') { setRoastError('Only PDF files accepted.'); return }
    if (f.size > 5 * 1024 * 1024) { setRoastError('File too large. Max 5MB.'); return }
    setRoastFile(f)
    track('roast_file_selected', { location: 'hero' })
  }

  const submitRoast = async () => {
    if (!roastFile || !roastEmail.trim() || roastBusy) return
    setRoastError(null)
    setRoastBusy(true)
    track('roast_submit', { location: 'hero' })
    try {
      const fd = new FormData()
      fd.append('file', roastFile)
      fd.append('tone', 'savage')
      fd.append('email', roastEmail.trim().toLowerCase())
      const res = await fetch('/api/resume-roast', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        track('roast_error', { location: 'hero', message: data.error })
        setRoastError(data.error || 'Something went wrong')
        setRoastBusy(false)
        return
      }
      track('roast_success', { location: 'hero' })
      router.push(`/resources/resume-roast/results/${data.id}`)
    } catch {
      setRoastError('Network error. Please try again.')
      setRoastBusy(false)
    }
  }

  // OAuth rescue: if Supabase falls back to the Site URL, the login code lands
  // here as /?code=... — forward it to the callback so the session completes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('code')) window.location.replace(`/auth/callback${window.location.search}`)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Scroll depth — fires once per threshold per pageview
  useEffect(() => {
    const fired = new Set<number>()
    const onScroll = () => {
      const doc = document.documentElement
      const depth = ((doc.scrollTop + window.innerHeight) / doc.scrollHeight) * 100
      for (const mark of [25, 50, 75, 100]) {
        if (depth >= mark && !fired.has(mark)) { fired.add(mark); track('scroll_depth', { percent: mark }) }
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Exit intent — desktop only, once per session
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

  // One observer powers every [data-reveal] element on the page
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); observer.unobserve(e.target) } }),
      { threshold: 0.1 },
    )
    document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const HERO_SLUGS = ['vyom', 'karnveer', 'ayushi', 'adya']
  const picked = HERO_SLUGS.map(s => RESULTS.find(r => r.slug === s && r.photo)).filter((r): r is (typeof RESULTS)[number] => !!r)
  const heroFaces = (picked.length === 4 ? picked : RESULTS.filter(r => r.photo)).slice(0, 4)

  return (
    <main className="lp">
      <style>{LP_CSS}</style>

      <LeadCapturePopup isOpen={popupOpen} onClose={() => setPopupOpen(false)} preselectedCohort={popupPreselect} />

      {/* ── NAV ── */}
      <nav className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
        <div className="lp-nav-in">
          <Link href="/" className="lp-logo" aria-label="Beyond Campus home">beyond campus<span>.</span></Link>
          <div className="lp-nav-links">
            <a href="#programs" className="hide-sm">Programs</a>
            <a href="#results" className="hide-sm">Results</a>
            <a href="#mentors" onClick={cta('mentors', 'nav')}>Mentors</a>
            <a href="/free" className="hide-sm">Free tools</a>
            <a href="/dashboard" className="hide-sm">Log in</a>
            <a href="/resources/resume-roast" className="lp-btn lp-btn-ink lp-btn-sm" onClick={cta('roast', 'nav')}>
              <span className="hide-xs">Free </span>resume roast
            </a>
          </div>
        </div>
      </nav>

      {/* Mobile sticky bottom CTA */}
      <div className="lp-mbar">
        <a href="/resources/resume-roast" className="lp-btn lp-btn-accent" style={{ flex: 1, maxWidth: 300, justifyContent: 'center' }} onClick={cta('roast', 'mobile_bar')}>
          Free AI resume roast →
        </a>
        <button onClick={() => openPopup('Strategy Session', 'mobile_bar')} className="lp-link">or talk to us</button>
      </div>

      {/* ── HERO ── */}
      <header className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div>
            <div className="lp-eyebrow" data-reveal>
              <span className="lp-dot" /> 300+ students · 50+ colleges · fastest offer in 12 days
            </div>
            <h1 className="lp-h1" data-reveal style={{ transitionDelay: '0.05s' }}>
              Break into top jobs <mark>without campus placements.</mark>
            </h1>
            <p className="lp-lead" data-reveal style={{ transitionDelay: '0.1s' }}>
              The off-campus system for non-tech students: cold email, LinkedIn and targeting that actually get replies.
              Live mentors who&apos;ve done it, until you have an offer.
            </p>

            {/* Exhibit A — the roast widget: zero clicks between impulse and action */}
            <div className="lp-roast" data-reveal style={{ transitionDelay: '0.15s' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
                <span className="lp-mini" style={{ margin: 0, color: 'var(--accent)' }}>Free AI resume roast</span>
                <span className="lp-muted" style={{ fontSize: 12 }}>~30 seconds · 3,200+ roasted</span>
              </div>
              <input ref={roastInputRef} type="file" accept=".pdf,application/pdf" style={{ display: 'none' }}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleRoastFile(f) }} />
              <div className={`lp-drop${roastDrag ? ' over' : ''}`}
                onClick={() => roastInputRef.current?.click()}
                onDrop={e => { e.preventDefault(); setRoastDrag(false); const f = e.dataTransfer.files[0]; if (f) handleRoastFile(f) }}
                onDragOver={e => { e.preventDefault(); setRoastDrag(true) }}
                onDragLeave={() => setRoastDrag(false)}>
                {roastFile ? (
                  <><b style={{ wordBreak: 'break-all' }}>✓ {roastFile.name}</b><span className="lp-muted" style={{ fontSize: 12.5, textDecoration: 'underline' }}>change file</span></>
                ) : (
                  <><b>Drop your resume PDF here</b><span className="lp-muted" style={{ fontSize: 13 }}>or click to browse · find out why recruiters ignore it</span></>
                )}
              </div>
              {roastFile && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <input className="lp-input" type="email" placeholder="you@college.edu: results land here too" value={roastEmail}
                    onChange={e => setRoastEmail(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') submitRoast() }} />
                  <button className="lp-btn lp-btn-accent" disabled={!roastEmail.trim() || roastBusy} onClick={submitRoast}>
                    {roastBusy ? <><span className="lp-spin" /> Roasting… 20–30s</> : 'Roast my resume →'}
                  </button>
                </div>
              )}
              {roastError && <div className="lp-error">⚠️ {roastError}</div>}
            </div>

            <div className="lp-hero-links" data-reveal style={{ transitionDelay: '0.2s' }}>
              <a href="#programs" className="lp-btn lp-btn-outline" onClick={cta('cohorts_anchor', 'hero')}>See the cohorts ↓</a>
              <button onClick={() => openPopup('Strategy Session', 'hero')} className="lp-link">Lost? Free 15-min call →</button>
            </div>
          </div>

          {/* Real students, real offers — above the fold */}
          <div className="lp-faces" data-reveal style={{ transitionDelay: '0.12s' }}>
            {heroFaces.map((r, i) => (
              <Link key={r.slug} href="/results" className={`lp-face lp-face-${i}`} onClick={cta('hero_face', 'hero')}>
                <Image src={r.photo!} alt={r.name} width={320} height={380} quality={80} priority={i < 2} />
                <div className="lp-face-tag">
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{r.name.split(' ')[0]}</div>
                  <div style={{ fontSize: 12.5, opacity: 0.85 }}>{r.role ? `${r.role} · ` : ''}{r.company}</div>
                </div>
              </Link>
            ))}
            <div className="lp-sticker">✓ placed<br />off-campus</div>
          </div>
        </div>

        <div className="lp-wrap" style={{ marginTop: 56 }}>
          <div className="lp-mini" style={{ textAlign: 'center', marginBottom: 18 }}>Our students got shortlisted at</div>
          <div className="lp-logos" data-reveal>
            {COMPANY_LOGOS.map(c => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={c.name} src={c.src} alt={c.name} title={c.name} style={{ height: Math.round(c.h * 1.2) }} />
            ))}
          </div>
        </div>
      </header>

      {/* ── 01 RESULTS ── */}
      <section id="results" className="lp-section">
        <div className="lp-wrap">
          <Label no="01">The receipts</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>Real names. Real offers.<br /><span className="lp-accent-text">No referrals.</span></h2>
            <Link href="/results" className="lp-link lp-link-strong" onClick={cta('see_all_results', 'receipts')}>See all placements →</Link>
          </div>
          <div className="lp-results">
            {RESULTS.slice(0, 6).map((r, i) => (
              <div key={r.slug} className="lp-result" data-reveal style={{ transitionDelay: `${(i % 3) * 0.06}s` }}>
                <div className="lp-result-photo">
                  {r.photo
                    ? <Image src={r.photo} alt={r.name} width={400} height={300} quality={80} />
                    : <div className="lp-initials">{initials(r.name)}</div>}
                  <span className="lp-pill lp-pill-accent lp-result-badge">✓ {r.badge || `Placed${r.daysToOffer ? ` in ${r.daysToOffer} days` : ''}`}</span>
                </div>
                <div style={{ padding: '16px 18px 18px' }}>
                  <div className="lp-display" style={{ fontSize: 19 }}>{r.name}</div>
                  {r.college && <div className="lp-muted" style={{ fontSize: 12.5 }}>{r.college}</div>}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                    {r.companyLogo
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={r.companyLogo} alt={r.company} className="lp-ink-logo" style={{ height: Math.round((r.logoH || 20) * 0.75) }} />
                      : <b>{r.company}</b>}
                    {r.role && <span style={{ fontSize: 13.5, fontWeight: 600 }}>{r.role}</span>}
                  </div>
                  {r.alsoOffers && <div className="lp-muted" style={{ fontSize: 12.5, marginTop: 6 }}>Also offered: {r.alsoOffers}</div>}
                  {r.quote && <p style={{ fontSize: 14, lineHeight: 1.6, marginTop: 10 }}>&ldquo;{r.quote.length > 140 ? `${r.quote.slice(0, 137).trimEnd()}…` : r.quote}&rdquo;</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 02 THE PROBLEM ── */}
      <section className="lp-section lp-section-alt">
        <div className="lp-wrap">
          <Label no="02">The math nobody shows you</Label>
          <h2 className="lp-h2" data-reveal style={{ maxWidth: 760 }}>
            You&apos;re not failing. You&apos;re playing a game <span className="lp-accent-text">designed for someone else.</span>
          </h2>
          <div className="lp-odds">
            {[
              { n: '50:1', k: 'applications per reply', t: 'The off-campus default when you apply like everyone else.' },
              { n: '0', k: 'recruiters who tell you why', t: 'Your resume gets ignored and nobody tells you why. Silence is the only feedback.' },
              { n: '6 mo', k: 'spent guessing', t: 'Rewriting the resume, watching videos, applying into the void, with nothing moving.' },
            ].map((o, i) => (
              <div key={o.n} className="lp-odd" data-reveal style={{ transitionDelay: `${i * 0.06}s` }}>
                <div className="lp-big">{o.n}</div>
                <div style={{ fontWeight: 700, fontSize: 15, margin: '4px 0 8px' }}>{o.k}</div>
                <p className="lp-muted" style={{ fontSize: 14.5, lineHeight: 1.6 }}>{o.t}</p>
              </div>
            ))}
          </div>
          <p className="lp-pull" data-reveal>
            This isn&apos;t a talent problem. It&apos;s a distribution problem: your work never reaches a human who can say yes.
            <b> That&apos;s the part we fix.</b>
          </p>
        </div>
      </section>

      {/* ── 03 HOW IT WORKS ── */}
      <section className="lp-section">
        <div className="lp-wrap">
          <Label no="03">How it works</Label>
          <h2 className="lp-h2" data-reveal>Same effort. <span className="lp-accent-text">Different system.</span></h2>
          <div className="lp-steps">
            {STEPS.map((s, i) => (
              <div key={s.no} className="lp-step" data-reveal style={{ transitionDelay: `${i * 0.06}s` }}>
                <div className="lp-step-no">{s.no}</div>
                <div className="lp-display" style={{ fontSize: 22, margin: '14px 0 8px' }}>{s.title}</div>
                <p className="lp-muted" style={{ fontSize: 14.5, lineHeight: 1.6 }}>{s.text}</p>
              </div>
            ))}
          </div>
          <div className="lp-stats" data-reveal>
            <div><div className="lp-big">12 days</div><div className="lp-muted">fastest offer so far</div></div>
            <div><div className="lp-big">300+</div><div className="lp-muted">students across 50+ colleges</div></div>
            <div><div className="lp-big">25+</div><div className="lp-muted">replies in the first 2 weeks, for most students</div></div>
            <div><div className="lp-big">100%</div><div className="lp-muted">live sessions, never recorded</div></div>
          </div>
        </div>
      </section>

      {/* ── 04 MENTORS ── */}
      <section id="mentors" className="lp-section lp-section-alt">
        <div className="lp-wrap">
          <Label no="04">The mentors</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>Mentors who&apos;ve <span className="lp-accent-text">done it themselves.</span></h2>
            <p className="lp-muted" data-reveal style={{ maxWidth: 380, fontSize: 15.5, lineHeight: 1.6 }}>
              No professors, no career coaches who&apos;ve never applied. Pick the one whose story looks most like yours.
            </p>
          </div>
          <div className="lp-mentors">
            {MENTORS.map((m, i) => <MentorCard key={m.name} m={m} i={i} />)}
          </div>
          <p className="lp-quote" data-reveal>&ldquo;We built this because the system wasn&apos;t built for us. Now it&apos;s built for you.&rdquo;</p>
        </div>
      </section>

      {/* ── 05 PROGRAMS ── */}
      <section id="programs" className="lp-section">
        <div className="lp-wrap">
          <Label no="05">Work with us</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>Two ways to <span className="lp-accent-text">work with us.</span></h2>
            <p className="lp-muted" data-reveal style={{ maxWidth: 380, fontSize: 15.5, lineHeight: 1.6 }}>
              Both are live, with real mentors. One-time payment, no subscriptions. Batches stay small so every resume gets a weekly human review.
            </p>
          </div>

          <div className="lp-programs">
            <div className="lp-program" data-reveal>
              <div className="lp-mini">Internship Cohort · 4 weeks</div>
              <div className="lp-display" style={{ fontSize: 30, margin: '6px 0 8px' }}>Internship Cohort</div>
              <p className="lp-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>A 4-week live program to land your first off-campus internship in consulting, finance, or startups.</p>
              <ul className="lp-list">
                {['Weekly live sessions with your mentor', 'Resume and LinkedIn profile review', 'Cold email templates and targeting strategy', 'Target company list for your goals', 'Interview preparation and mock rounds'].map(f => <li key={f}>{f}</li>)}
              </ul>
              <a href="/summer" className="lp-btn lp-btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={cta('internship_cohort', 'programs')}>Explore Internship Cohort →</a>
            </div>
            <div className="lp-program lp-program-feature" data-reveal style={{ transitionDelay: '0.08s' }}>
              <span className="lp-pill lp-pill-accent" style={{ position: 'absolute', top: 18, right: 18 }}>Most popular</span>
              <div className="lp-mini" style={{ color: 'rgba(255,255,255,0.6)' }}>Placement Cohort · until placed</div>
              <div className="lp-display" style={{ fontSize: 30, margin: '6px 0 8px' }}>Placement Cohort</div>
              <p style={{ fontSize: 15, lineHeight: 1.6, opacity: 0.75 }}>An extended program with weekly accountability, live sessions, and mentor support until you&apos;re placed.</p>
              <ul className="lp-list">
                {['Everything in the Internship Cohort', 'Company-specific targeting and prep', 'Resume and LinkedIn reviewed every week', 'Direct introductions at target companies', 'Support until you have an offer', 'Longer mentorship engagement'].map(f => <li key={f}>{f}</li>)}
              </ul>
              <a href="/cohort" className="lp-btn lp-btn-accent" style={{ width: '100%', justifyContent: 'center' }} onClick={cta('placement_cohort', 'programs')}>Explore Placement Cohort →</a>
            </div>
          </div>

          <p className="lp-muted" data-reveal style={{ textAlign: 'center', fontSize: 14.5, lineHeight: 1.7, marginTop: 26 }}>
            Not sure which fits?{' '}
            <button onClick={() => openPopup('Strategy Session', 'programs')} className="lp-link lp-link-strong">Talk to us free</button>
            {' '}or{' '}
            <a href="/book" onClick={cta('strategy_session', 'programs')} className="lp-link lp-link-strong">book a 1:1 strategy call, ₹549</a>
            {' '}(fully credited toward your cohort if you join within 30 days).
          </p>

          <div className="lp-compare" data-reveal>
            <table>
              <thead>
                <tr>
                  <th />
                  <th>Watching YouTube</th>
                  <th className="bc">Beyond Campus</th>
                  <th>Pre-recorded courses</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(r => (
                  <tr key={r.label}>
                    <td className="lbl">{r.label}</td>
                    <td>{r.yt}</td>
                    <td className="bc">{r.bc}</td>
                    <td>{r.c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="lp-muted" style={{ textAlign: 'center', fontSize: 12.5, marginTop: 10 }}>* Free to watch. Not free to spend 6 months figuring it out alone.</p>
        </div>
      </section>

      {/* ── 06 FREE TOOLS ── */}
      <section className="lp-section lp-section-alt">
        <div className="lp-wrap">
          <Label no="06">The free arsenal</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>Don&apos;t trust us yet? <span className="lp-accent-text">Smart.</span><br />Start with the free stuff.</h2>
            <a href="/free" className="lp-link lp-link-strong">See all free resources →</a>
          </div>
          <div className="lp-tools">
            {FREE_TOOLS.map((t, i) => (
              <a key={t.href} href={t.href} className={`lp-tool${i === 0 ? ' lp-tool-feature' : ''}`} data-reveal style={{ transitionDelay: `${(i % 4) * 0.04}s` }} onClick={cta(t.title, 'free_tools')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 24 }}>{t.icon}</span>
                  <span className={`lp-pill ${i === 0 ? 'lp-pill-accent' : 'lp-pill-soft'}`}>{t.tag}</span>
                </div>
                <div className="lp-display" style={{ fontSize: 18, margin: '14px 0 6px' }}>{t.title}</div>
                <p style={{ fontSize: 14, lineHeight: 1.55, opacity: 0.7 }}>{t.desc}</p>
                <span className="lp-tool-go">Open →</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── 07 FAQ ── */}
      <section className="lp-section">
        <div className="lp-wrap lp-faq-grid">
          <div>
            <Label no="07">Questions we always get</Label>
            <h2 className="lp-h2" data-reveal>Asked and <span className="lp-accent-text">answered.</span></h2>
            <p className="lp-muted" style={{ fontSize: 15, lineHeight: 1.6, marginTop: 14 }}>
              Still unsure? <button onClick={() => openPopup('Strategy Session', 'faq')} className="lp-link lp-link-strong">Book a free 15-min call</button>.
            </p>
          </div>
          <div className="lp-faq">
            {FAQS.map((f, i) => (
              <div key={f.q} className={`lp-faq-item${openFaq === i ? ' open' : ''}`}>
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i}>
                  <span>{f.q}</span><span className="lp-faq-plus">+</span>
                </button>
                <div className="lp-faq-a"><p>{f.a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="lp-final">
        <div className="lp-wrap" style={{ textAlign: 'center' }}>
          <h2 className="lp-h2" data-reveal style={{ color: 'var(--paper)', maxWidth: 760, margin: '0 auto' }}>
            Your next offer is one email away from <mark>being sent.</mark>
          </h2>
          <p data-reveal style={{ fontSize: 17, lineHeight: 1.65, maxWidth: 540, margin: '18px auto 32px', opacity: 0.75 }}>
            Most students who follow the system see 25+ cold email replies in their first 2 weeks. Yours could start this week.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }} data-reveal>
            <a href="/cohort" className="lp-btn lp-btn-accent lp-btn-lg" onClick={cta('placement_cohort', 'final_cta')}>Explore Placement Cohort →</a>
            <a href="/resources/resume-roast" className="lp-btn lp-btn-ghost-light lp-btn-lg" onClick={cta('roast', 'final_cta')}>Not ready? Free resume roast</a>
          </div>
          <button onClick={() => openPopup('Strategy Session', 'final_cta')} className="lp-link" style={{ color: 'rgba(246,242,234,0.6)', marginTop: 20 }}>
            Not sure which fits? Free 15-min call →
          </button>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 28, flexWrap: 'wrap' }}>
            <div>
              <div className="lp-logo" style={{ color: 'var(--paper)', fontSize: 24 }}>beyond campus<span>.</span></div>
              <p style={{ fontSize: 14, opacity: 0.55, marginTop: 8, maxWidth: 320, lineHeight: 1.6 }}>Off-campus careers for non-tech students. Breaking campus barriers since 2026.</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a href="/summer" className="lp-btn lp-btn-ghost-light" onClick={cta('internship_cohort', 'footer')}>Internship Cohort</a>
              <a href="/cohort" className="lp-btn lp-btn-accent" onClick={cta('placement_cohort', 'footer')}>Placement Cohort →</a>
            </div>
          </div>
          <div className="lp-footer-links">
            {[
              { label: 'Curated Jobs Feed', href: '/jobs' },
              { label: 'Career Guides', href: '/guides' },
              { label: 'Free Resume Roast', href: '/resources/resume-roast' },
              { label: 'Job Tracker', href: '/job-tracker' },
              { label: 'Free Email Tracker', href: '/read-receipts' },
              { label: 'Aptitude Practice', href: '/aptitude' },
              { label: 'Consulting Casebooks', href: '/resources/consulting' },
              { label: 'Student Results', href: '/results' },
            ].map(l => <a key={l.href} href={l.href}>{l.label}</a>)}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingTop: 20, borderTop: '1px solid rgba(246,242,234,0.12)', fontSize: 13, opacity: 0.5 }}>
            <span>© {new Date().getFullYear()} Beyond Campus. All rights reserved.</span>
            <span>beyond-campus.in</span>
          </div>
        </div>
      </footer>
    </main>
  )
}

const LP_CSS = `
  .lp {
    --paper:#F6F2EA; --paper2:#EEE7DA; --card:#FFFCF6; --ink:#16130F; --ink2:#5A5348; --line:rgba(22,19,15,0.12);
    --accent:#FF5A1F; --accent-soft:#FFE2D4; --display:var(--font-display), 'Schibsted Grotesk', system-ui, sans-serif;
    --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif; --mono:var(--font-geist-mono), ui-monospace, monospace;
    background:var(--paper); color:var(--ink); font-family:var(--body); overflow-x:clip; -webkit-font-smoothing:antialiased;
  }
  .lp *, .lp *::before, .lp *::after { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  .lp a { color:inherit; text-decoration:none; }
  .lp ::selection { background:var(--accent); color:#fff; }
  .lp-wrap { max-width:1180px; margin:0 auto; padding:0 24px; }
  .lp-muted { color:var(--ink2); }
  .lp-display { font-family:var(--display); font-weight:800; letter-spacing:-0.02em; line-height:1.15; }
  .lp-accent-text { color:var(--accent); }

  [data-reveal] { opacity:0; transform:translateY(18px); transition:opacity .6s cubic-bezier(.2,.6,.2,1), transform .6s cubic-bezier(.2,.6,.2,1); }
  [data-reveal].in { opacity:1; transform:none; }
  @media (prefers-reduced-motion: reduce) { [data-reveal] { opacity:1; transform:none; transition:none; } }

  /* nav */
  .lp-nav { position:fixed; top:0; left:0; right:0; z-index:100; transition:background .25s, border-color .25s; border-bottom:1px solid transparent; }
  .lp-nav.scrolled { background:rgba(246,242,234,0.9); backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); border-color:var(--line); }
  .lp-nav-in { max-width:1180px; margin:0 auto; padding:16px 24px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
  .lp-logo { font-family:var(--display); font-weight:900; font-size:21px; letter-spacing:-0.04em; color:var(--ink); white-space:nowrap; }
  .lp-logo span { color:var(--accent); }
  .lp-nav-links { display:flex; align-items:center; gap:24px; font-size:14.5px; font-weight:600; }
  .lp-nav-links > a:not(.lp-btn):hover { color:var(--accent); }
  @media (max-width:900px) { .hide-sm { display:none; } .lp-nav-links { gap:14px; } }
  @media (max-width:420px) { .hide-xs { display:none; } }

  /* buttons + links */
  .lp-btn { display:inline-flex; align-items:center; gap:8px; padding:13px 22px; border-radius:12px; font-weight:700; font-size:15px; font-family:var(--body);
    cursor:pointer; border:1.5px solid transparent; transition:transform .15s, background .15s, box-shadow .15s; white-space:nowrap; }
  .lp-btn:hover { transform:translateY(-1px); }
  .lp-btn:disabled { opacity:.5; cursor:not-allowed; transform:none; }
  .lp-btn-sm { padding:9px 15px; font-size:14px; border-radius:10px; }
  .lp-btn-lg { padding:16px 28px; font-size:16px; }
  .lp-btn-ink { background:var(--ink); color:var(--paper) !important; }
  .lp-btn-ink:hover { box-shadow:3px 3px 0 var(--accent); }
  .lp-btn-accent { background:var(--accent); color:#fff !important; }
  .lp-btn-accent:hover:not(:disabled) { box-shadow:3px 3px 0 var(--ink); }
  .lp-btn-outline { background:transparent; border-color:var(--ink); color:var(--ink); }
  .lp-btn-outline:hover { background:var(--ink); color:var(--paper) !important; }
  .lp-btn-ghost-light { background:transparent; border-color:rgba(246,242,234,0.35); color:var(--paper) !important; }
  .lp-btn-ghost-light:hover { border-color:var(--paper); }
  .lp-link { background:none; border:none; font:inherit; color:var(--ink); cursor:pointer; font-weight:600; text-decoration:underline; text-underline-offset:4px; text-decoration-thickness:1.5px; }
  .lp-link:hover { color:var(--accent); }
  .lp-link-strong { font-weight:700; text-decoration-color:var(--accent); }

  /* pills, labels */
  .lp-pill { display:inline-block; font-size:11px; font-weight:700; padding:4px 10px; border-radius:100px; white-space:nowrap; letter-spacing:.01em; }
  .lp-pill-accent { background:var(--accent); color:#fff; }
  .lp-pill-ink { background:var(--ink); color:var(--paper); }
  .lp-pill-soft { background:var(--paper2); color:var(--ink2); }
  .lp-mini { font-family:var(--mono); font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:var(--ink2); margin-bottom:10px; }
  .lp-label { display:flex; align-items:center; gap:14px; font-family:var(--mono); font-size:12px; letter-spacing:.16em; text-transform:uppercase; color:var(--ink2); margin-bottom:22px; }
  .lp-label-no { color:var(--accent); font-weight:600; }
  .lp-label-rule { width:44px; height:1.5px; background:var(--ink); opacity:.3; }

  /* type */
  .lp-h1 { font-family:var(--display); font-weight:900; font-size:clamp(40px, 5.3vw, 72px); line-height:1; letter-spacing:-0.045em; margin:18px 0 22px; }
  .lp-h1 mark, .lp-final mark { background:none; color:inherit; background-image:linear-gradient(var(--accent), var(--accent)); background-repeat:no-repeat;
    background-size:100% 0.16em; background-position:0 90%; padding:0 2px; }
  .lp-h2 { font-family:var(--display); font-weight:800; font-size:clamp(32px, 4.4vw, 54px); line-height:1.04; letter-spacing:-0.035em; }
  .lp-lead { font-size:clamp(17px, 1.6vw, 19.5px); line-height:1.6; color:var(--ink2); max-width:560px; }
  .lp-big { font-family:var(--display); font-weight:900; font-size:clamp(40px, 5vw, 60px); line-height:1; letter-spacing:-0.04em; }

  /* hero */
  .lp-hero { padding:128px 0 72px; }
  .lp-hero-grid { display:grid; grid-template-columns:minmax(0, 1.1fr) minmax(0, 0.9fr); gap:56px; align-items:center; }
  @media (max-width:960px) { .lp-hero-grid { grid-template-columns:1fr; gap:40px; } }
  .lp-eyebrow { display:inline-flex; align-items:center; gap:10px; padding:7px 14px; border:1px solid var(--line); border-radius:100px; background:var(--card); font-size:13px; font-weight:600; }
  .lp-dot { width:8px; height:8px; border-radius:50%; background:var(--accent); box-shadow:0 0 0 4px var(--accent-soft); }
  .lp-roast { margin-top:28px; max-width:560px; background:var(--card); border:1.5px solid var(--ink); border-radius:18px; padding:18px; box-shadow:6px 6px 0 var(--ink); }
  .lp-drop { border:1.5px dashed rgba(22,19,15,0.35); border-radius:12px; padding:20px 16px; display:flex; flex-direction:column; align-items:center; gap:4px; text-align:center; cursor:pointer; transition:background .15s, border-color .15s; font-size:15px; }
  .lp-drop:hover, .lp-drop.over { border-color:var(--accent); background:var(--accent-soft); }
  .lp-input { flex:1 1 220px; min-width:0; padding:12px 14px; border-radius:10px; border:1.5px solid var(--line); background:#fff; font:inherit; font-size:14.5px; color:var(--ink); outline:none; }
  .lp-input:focus { border-color:var(--ink); }
  .lp-error { margin-top:10px; padding:9px 12px; border-radius:10px; background:#FDE7E7; color:#9F1C1C; font-size:13.5px; font-weight:600; }
  .lp-spin { width:14px; height:14px; border:2px solid rgba(255,255,255,.4); border-top-color:#fff; border-radius:50%; display:inline-block; animation:lpspin .8s linear infinite; }
  @keyframes lpspin { to { transform:rotate(360deg); } }
  .lp-hero-links { display:flex; align-items:center; gap:18px; flex-wrap:wrap; margin-top:22px; }

  .lp-faces { position:relative; display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  .lp-face { position:relative; display:block; border-radius:18px; overflow:hidden; border:1.5px solid var(--ink); background:var(--paper2); aspect-ratio:4/5; box-shadow:5px 5px 0 var(--ink); transition:transform .2s; }
  .lp-face:hover { transform:translate(-2px,-2px); }
  .lp-face img { width:100%; height:100%; object-fit:cover; display:block; filter:saturate(0.95); }
  .lp-face-1, .lp-face-3 { transform:translateY(28px); }
  .lp-face-1:hover, .lp-face-3:hover { transform:translate(-2px, 26px); }
  .lp-face-tag { position:absolute; left:10px; right:10px; bottom:10px; padding:9px 11px; border-radius:11px; background:rgba(246,242,234,0.94); color:var(--ink); line-height:1.3; }
  .lp-sticker { position:absolute; top:-18px; right:-10px; width:96px; height:96px; border-radius:50%; background:var(--accent); color:#fff; font-family:var(--display); font-weight:800;
    font-size:13.5px; line-height:1.15; display:flex; align-items:center; justify-content:center; text-align:center; transform:rotate(12deg); box-shadow:3px 3px 0 var(--ink); }
  @media (max-width:560px) { .lp-faces { gap:10px; } .lp-face-tag { font-size:12px; padding:7px 9px; } .lp-sticker { width:76px; height:76px; font-size:11.5px; right:-4px; } }

  .lp-logos { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:20px 38px; max-width:1040px; margin:0 auto; }
  .lp-logos img, .lp-ink-logo { filter:brightness(0); opacity:.55; width:auto; max-width:130px; object-fit:contain; transition:opacity .2s; }
  .lp-logos img:hover { opacity:.95; }
  @media (max-width:560px) { .lp-logos { gap:14px 24px; } .lp-logos img { max-width:92px; transform:scale(.85); } }

  /* sections */
  .lp-section { padding:104px 0; border-top:1px solid var(--line); }
  .lp-section-alt { background:var(--paper2); }
  .lp-head { display:flex; justify-content:space-between; align-items:flex-end; gap:24px; flex-wrap:wrap; margin-bottom:44px; }
  @media (max-width:640px) { .lp-section { padding:72px 0; } }

  /* results */
  .lp-results { display:grid; grid-template-columns:repeat(3, 1fr); gap:18px; }
  @media (max-width:960px) { .lp-results { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:600px) { .lp-results { grid-template-columns:1fr; } }
  .lp-result { background:var(--card); border:1px solid var(--line); border-radius:18px; overflow:hidden; transition:transform .2s, box-shadow .2s; }
  .lp-result:hover { transform:translateY(-3px); box-shadow:0 14px 34px -18px rgba(22,19,15,0.35); }
  .lp-result-photo { position:relative; aspect-ratio:4/3; background:var(--paper2); }
  .lp-result-photo img { width:100%; height:100%; object-fit:cover; object-position:center 25%; display:block; }
  .lp-result-badge { position:absolute; left:12px; top:12px; }
  .lp-initials { width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-family:var(--display); font-weight:900; font-size:54px; color:var(--ink2); }

  /* problem */
  .lp-odds { display:grid; grid-template-columns:repeat(3, 1fr); gap:0; margin-top:44px; border-top:1.5px solid var(--ink); }
  .lp-odd { padding:28px 28px 8px 0; }
  .lp-odd + .lp-odd { padding-left:28px; border-left:1px solid var(--line); }
  @media (max-width:820px) { .lp-odds { grid-template-columns:1fr; } .lp-odd + .lp-odd { padding-left:0; border-left:none; border-top:1px solid var(--line); } }
  .lp-pull { margin-top:44px; font-family:var(--display); font-weight:600; font-size:clamp(20px, 2.4vw, 27px); line-height:1.4; max-width:820px; letter-spacing:-0.015em; padding-left:20px; border-left:4px solid var(--accent); }

  /* steps */
  .lp-steps { display:grid; grid-template-columns:repeat(4, 1fr); gap:16px; margin-top:44px; }
  @media (max-width:960px) { .lp-steps { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:560px) { .lp-steps { grid-template-columns:1fr; } }
  .lp-step { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:24px; }
  .lp-step-no { width:42px; height:42px; border-radius:12px; background:var(--ink); color:var(--paper); font-family:var(--mono); font-weight:600; font-size:14px; display:flex; align-items:center; justify-content:center; }
  .lp-step:nth-child(4) .lp-step-no { background:var(--accent); }
  .lp-stats { display:grid; grid-template-columns:repeat(4, 1fr); gap:24px; margin-top:44px; padding-top:32px; border-top:1.5px solid var(--ink); }
  .lp-stats .lp-muted { font-size:14px; margin-top:6px; line-height:1.45; }
  @media (max-width:820px) { .lp-stats { grid-template-columns:1fr 1fr; } }

  /* mentors */
  .lp-mentors { display:grid; grid-template-columns:repeat(3, 1fr); gap:16px; }
  @media (max-width:1020px) { .lp-mentors { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:660px) { .lp-mentors { grid-template-columns:1fr; } }
  .lp-mentor { background:var(--card); border:1px solid var(--line); border-radius:20px; padding:24px; display:flex; flex-direction:column; }
  .lp-mentor-photo { width:64px; height:64px; border-radius:50%; object-fit:cover; border:2px solid var(--ink); flex-shrink:0; }
  .lp-mentor-name { font-family:var(--display); font-weight:800; font-size:19px; letter-spacing:-0.02em; }
  .lp-li { display:inline-flex; color:var(--ink2); }
  .lp-li:hover { color:var(--accent); }
  .lp-mentor-hook { font-family:var(--display); font-weight:700; font-size:19px; line-height:1.3; letter-spacing:-0.015em; margin:20px 0 10px; }
  .lp-mentor-hook span { color:var(--accent); }
  .lp-chips { display:flex; flex-wrap:wrap; gap:6px; }
  .lp-chips span { padding:4px 11px; border-radius:100px; font-size:12.5px; font-weight:600; border:1px solid var(--line); background:var(--paper); }
  .lp-chips span.on { background:var(--ink); color:var(--paper); border-color:var(--ink); }
  .lp-box { padding:13px 14px; border-radius:14px; background:var(--paper); border:1px solid var(--line); }
  .lp-tracker { border:1px solid var(--line); border-radius:14px; overflow:hidden; background:var(--paper); }
  .lp-tracker > div { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:8px 12px; font-size:13px; font-weight:600; }
  .lp-tracker > div + div { border-top:1px solid var(--line); }
  .lp-talk { margin-top:auto; padding:13px 15px; border-radius:14px; background:var(--accent-soft); font-size:14px; line-height:1.55; }
  .lp-talk b { display:block; font-family:var(--display); font-size:14px; margin-bottom:2px; }
  .lp-quote { text-align:center; font-family:var(--display); font-weight:700; font-size:clamp(21px, 2.8vw, 30px); letter-spacing:-0.02em; line-height:1.35; max-width:720px; margin:64px auto 0; }

  /* programs */
  .lp-programs { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
  @media (max-width:820px) { .lp-programs { grid-template-columns:1fr; } }
  .lp-program { position:relative; background:var(--card); border:1.5px solid var(--ink); border-radius:22px; padding:30px; display:flex; flex-direction:column; }
  .lp-program-feature { background:var(--ink); color:var(--paper); box-shadow:7px 7px 0 var(--accent); }
  .lp-list { list-style:none; display:flex; flex-direction:column; gap:10px; margin:22px 0 26px; font-size:15px; }
  .lp-list li { position:relative; padding-left:26px; line-height:1.45; }
  .lp-list li::before { content:'✓'; position:absolute; left:0; top:0; color:var(--accent); font-weight:900; }
  .lp-program .lp-btn { margin-top:auto; }
  .lp-compare { margin-top:44px; overflow-x:auto; border:1px solid var(--line); border-radius:18px; background:var(--card); }
  .lp-compare table { width:100%; min-width:720px; border-collapse:collapse; font-size:14px; }
  .lp-compare th, .lp-compare td { padding:15px 16px; text-align:center; border-bottom:1px solid var(--line); }
  .lp-compare tr:last-child td { border-bottom:none; }
  .lp-compare th { font-family:var(--display); font-weight:700; font-size:15px; color:var(--ink2); }
  .lp-compare .lbl { text-align:left; font-weight:700; }
  .lp-compare .bc { background:var(--accent-soft); color:var(--ink); font-weight:700; }
  .lp-compare th.bc { background:var(--accent); color:#fff; }

  /* tools */
  .lp-tools { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; }
  @media (max-width:1020px) { .lp-tools { grid-template-columns:repeat(3, 1fr); } }
  @media (max-width:760px) { .lp-tools { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:480px) { .lp-tools { grid-template-columns:1fr; } }
  .lp-tool { background:var(--card); border:1px solid var(--line); border-radius:16px; padding:20px; display:flex; flex-direction:column; transition:transform .15s, border-color .15s, box-shadow .15s; }
  .lp-tool:hover { transform:translate(-2px,-2px); border-color:var(--ink); box-shadow:4px 4px 0 var(--ink); }
  .lp a.lp-tool-feature { grid-row:span 2; background:var(--ink); color:var(--paper); border-color:var(--ink); }
  .lp a.lp-tool-feature:hover { box-shadow:4px 4px 0 var(--accent); }
  .lp-tool-feature .lp-display { font-size:26px !important; }
  .lp-tool-go { margin-top:auto; padding-top:14px; font-weight:700; font-size:14px; color:var(--accent); }
  @media (max-width:480px) { .lp-tool-feature { grid-row:auto; } }

  /* faq */
  .lp-faq-grid { display:grid; grid-template-columns:minmax(0, 0.8fr) minmax(0, 1.2fr); gap:56px; }
  @media (max-width:860px) { .lp-faq-grid { grid-template-columns:1fr; gap:28px; } }
  .lp-faq { border-top:1.5px solid var(--ink); }
  .lp-faq-item { border-bottom:1px solid var(--line); }
  .lp-faq-item button { width:100%; display:flex; justify-content:space-between; align-items:center; gap:16px; padding:20px 0; background:none; border:none; cursor:pointer;
    font:inherit; font-size:16.5px; font-weight:700; text-align:left; color:var(--ink); }
  .lp-faq-plus { font-size:24px; line-height:1; color:var(--accent); transition:transform .25s; flex-shrink:0; }
  .lp-faq-item.open .lp-faq-plus { transform:rotate(45deg); }
  .lp-faq-a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .3s ease; }
  .lp-faq-item.open .lp-faq-a { grid-template-rows:1fr; }
  .lp-faq-a p { overflow:hidden; color:var(--ink2); font-size:15.5px; line-height:1.7; }
  .lp-faq-item.open .lp-faq-a p { padding-bottom:20px; }

  /* final + footer */
  .lp-final { background:var(--ink); color:var(--paper); padding:110px 0; }
  .lp-footer { background:var(--ink); color:var(--paper); padding:56px 0 32px; border-top:1px solid rgba(246,242,234,0.12); }
  .lp-footer-links { display:flex; flex-wrap:wrap; gap:12px 26px; margin:36px 0 28px; font-size:14px; }
  .lp-footer-links a { opacity:.65; }
  .lp-footer-links a:hover { opacity:1; color:var(--accent); }

  /* mobile bottom bar */
  .lp-mbar { display:none; position:fixed; left:0; right:0; bottom:0; z-index:90; padding:10px 16px; gap:12px; align-items:center; justify-content:center;
    background:rgba(246,242,234,0.96); backdrop-filter:blur(12px); border-top:1px solid var(--line); }
  @media (max-width:768px) { .lp-mbar { display:flex; } .lp-footer { padding-bottom:96px; } }
`
