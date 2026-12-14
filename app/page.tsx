'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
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
const firstName = (n: string) => n.split(' ')[0]

// Who appears where — nobody shows up twice on the page.
const GRID_COUNT = 6                                 // "the receipts" grid = RESULTS[0..5]
const HERO_SLUGS = ['nida', 'mehul', 'vani']         // hero polaroids: different students from the grid
const STRIP_SKIP = new Set(['aman'])                 // Aman already appears as a mentor

/* ── hand-drawn bits (inline SVG, so they scale and stay crisp) ── */
const Arrow = ({ flip = false, style }: { flip?: boolean; style?: CSSProperties }) => (
  <svg width="70" height="46" viewBox="0 0 70 46" fill="none" aria-hidden style={{ transform: flip ? 'scaleX(-1)' : undefined, ...style }}>
    <path d="M4 6 C 20 30, 40 38, 62 34" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M52 27 L 63 34 L 53 41" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Star = ({ size = 22, color = 'var(--accent)', style }: { size?: number; color?: string; style?: CSSProperties }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={style}>
    <path d="M12 2 C 13 8, 16 11, 22 12 C 16 13, 13 16, 12 22 C 11 16, 8 13, 2 12 C 8 11, 11 8, 12 2 Z" fill={color} />
  </svg>
)

const Label = ({ children }: { children: string }) => (
  <div className="lp-label" data-reveal><Star size={16} /> {children}</div>
)

const Photo = ({ src, alt, size }: { src?: string; alt: string; size: number }) =>
  src
    ? <Image src={src} alt={alt} width={size * 2} height={size * 2} quality={80} className="lp-ph" style={{ width: size, height: size }} />
    : <span className="lp-ph lp-ph-empty" style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials(alt)}</span>

const MentorCard = ({ m, i }: { m: Mentor; i: number }) => (
  <article className="lp-mentor" data-reveal style={{ transitionDelay: `${(i % 3) * 0.06}s`, ['--tilt' as string]: `${[-1.2, 0.8, -0.6][i % 3]}deg` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <div className="lp-polaroid-sm"><Photo src={m.photo} alt={m.name} size={66} /></div>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span className="lp-mentor-name">{m.name}</span>
          {m.linkedin && (
            <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="lp-li">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
            </a>
          )}
        </div>
        <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>{m.role}</div>
        <div className="lp-muted" style={{ fontSize: 12.5, marginTop: 2 }}>{m.meta}{m.founder ? ' · co-founder' : ''}</div>
      </div>
    </div>

    <h3 className="lp-mentor-hook">{m.hook[0]} <span>{m.hook[1]}</span></h3>
    <p className="lp-muted" style={{ fontSize: 14.5, lineHeight: 1.65, margin: '0 0 18px' }}>{m.bio}</p>

    <div style={{ marginBottom: 20 }}>
      {m.proof.kind === 'chips' && (
        <>
          <div className="lp-mini">{m.proof.label}</div>
          <div className="lp-chips">{m.proof.items.map((c, j) => <span key={c} className={j < (m.proof.kind === 'chips' ? m.proof.highlight ?? 1 : 1) ? 'on' : ''}>{c}</span>)}</div>
        </>
      )}
      {m.proof.kind === 'stats' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: m.proof.groups ? 14 : 0 }}>
            {m.proof.items.map(s => (
              <div key={s.label} className="lp-box">
                <div className="lp-display" style={{ fontSize: 26, lineHeight: 1 }}>{s.value}</div>
                <div className="lp-muted" style={{ fontSize: 12, marginTop: 5 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {m.proof.groups?.map((g, gi) => (
            <div key={g.label} style={{ marginTop: gi ? 12 : 0 }}>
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
                <span className={`lp-pill ${r.outcome === 'Joined' ? 'lp-pill-accent' : r.outcome === 'Offer' ? 'lp-pill-ink' : 'lp-pill-soft'}`}>{r.outcome.toLowerCase()}</span>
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
                <span style={{ width: 11, height: 11, borderRadius: '50%', flexShrink: 0, border: '2px solid var(--ink)', background: j === arr.length - 1 ? 'var(--accent)' : 'var(--card)' }} />
                {j < arr.length - 1 && <span style={{ flex: 1, borderTop: '2px dashed var(--ink)', opacity: 0.35 }} />}
              </div>
              <div className="lp-display" style={{ fontSize: 17 }}>{p.org}</div>
              <div className="lp-muted" style={{ fontSize: 12 }}>{p.note}</div>
            </div>
          ))}
        </div>
      )}
    </div>

    <div className="lp-talk"><span className="lp-hand">talk to {m.pronoun} if…</span> {m.talkIf}</div>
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

  const grid = RESULTS.slice(0, GRID_COUNT)
  const gridSlugs = new Set(grid.map(r => r.slug))
  const heroPeople = HERO_SLUGS
    .map(s => RESULTS.find(r => r.slug === s && r.photo && !gridSlugs.has(r.slug)))
    .filter((r): r is (typeof RESULTS)[number] => !!r)
  const heroSlugs = new Set(heroPeople.map(r => r.slug))
  const strip = RESULTS.filter(r => r.photo && !gridSlugs.has(r.slug) && !heroSlugs.has(r.slug) && !STRIP_SKIP.has(r.slug))

  return (
    <main className="lp">
      <style>{LP_CSS}</style>

      <LeadCapturePopup isOpen={popupOpen} onClose={() => setPopupOpen(false)} preselectedCohort={popupPreselect} />

      {/* ── NAV ── */}
      <nav className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
        <div className="lp-nav-in">
          <Link href="/" className="lp-logo" aria-label="Beyond Campus home">beyond<span>campus</span></Link>
          <div className="lp-nav-links">
            <a href="#programs" className="hide-sm">programs</a>
            <a href="#results" className="hide-sm">results</a>
            <a href="#mentors" onClick={cta('mentors', 'nav')}>mentors</a>
            <a href="/free" className="hide-sm">free tools</a>
            <a href="/dashboard" className="hide-sm">log in</a>
            <a href="/dashboard" className="show-xs">log in</a>
            <a href="/resources/resume-roast" className="lp-btn lp-btn-accent lp-btn-sm hide-xs" onClick={cta('roast', 'nav')}>
              roast my resume
            </a>
          </div>
        </div>
      </nav>

      {/* Mobile sticky bottom CTA */}
      <div className="lp-mbar">
        <a href="/resources/resume-roast" className="lp-btn lp-btn-accent" style={{ flex: 1, maxWidth: 300, justifyContent: 'center' }} onClick={cta('roast', 'mobile_bar')}>
          free resume roast 🔥
        </a>
        <button onClick={() => openPopup('Strategy Session', 'mobile_bar')} className="lp-link">or talk to us</button>
      </div>

      {/* ── HERO ── */}
      <header className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <div className="lp-eyebrow" data-reveal>
              <span className="lp-dot" /> 300+ students · 50+ colleges · fastest offer: 12 days
            </div>
            <h1 className="lp-h1" data-reveal style={{ transitionDelay: '0.05s' }}>
              break into top jobs <span className="lp-hl">without campus placements</span>
            </h1>
            <div className="lp-hand-note" data-reveal style={{ transitionDelay: '0.1s' }}>
              <Arrow style={{ marginTop: -6 }} />
              <span>yes, even from a tier-3 college.<br />no referrals. no IIM tag.</span>
            </div>
            <p className="lp-lead" data-reveal style={{ transitionDelay: '0.12s' }}>
              Cold emails, LinkedIn and targeting that actually get replies, with mentors who&apos;ve done it
              and stay with you until there&apos;s an offer letter.
            </p>

            {/* Exhibit A — the roast widget: zero clicks between impulse and action */}
            <div className="lp-roast" data-reveal style={{ transitionDelay: '0.16s' }}>
              <span className="lp-tape" style={{ left: 26, transform: 'rotate(-6deg)' }} />
              <span className="lp-tape" style={{ right: 26, transform: 'rotate(5deg)' }} />
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
                <span className="lp-display" style={{ fontSize: 20 }}>free AI resume roast 🔥</span>
                <span className="lp-muted" style={{ fontSize: 12.5 }}>~30 sec · 3,200+ roasted</span>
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
                  <><b>drop your resume PDF here</b><span className="lp-muted" style={{ fontSize: 13 }}>or tap to browse · find out why recruiters ignore it</span></>
                )}
              </div>
              {roastFile && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <input className="lp-input" type="email" placeholder="you@college.edu (results land here too)" value={roastEmail}
                    onChange={e => setRoastEmail(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') submitRoast() }} />
                  <button className="lp-btn lp-btn-accent" disabled={!roastEmail.trim() || roastBusy} onClick={submitRoast}>
                    {roastBusy ? <><span className="lp-spin" /> roasting… 20–30s</> : 'roast it →'}
                  </button>
                </div>
              )}
              {roastError && <div className="lp-error">⚠️ {roastError}</div>}
            </div>

            <div className="lp-hero-links" data-reveal style={{ transitionDelay: '0.2s' }}>
              <a href="#programs" className="lp-btn lp-btn-outline" onClick={cta('cohorts_anchor', 'hero')}>see the cohorts ↓</a>
              <button onClick={() => openPopup('Strategy Session', 'hero')} className="lp-link">lost? free 15-min call →</button>
            </div>
          </div>

          {/* The offer wall — a corkboard of real students (different people from the grid below) */}
          <div className="lp-board" data-reveal style={{ transitionDelay: '0.1s' }} aria-label="Students placed through Beyond Campus">
            <div className="lp-board-title lp-hand">the offer wall ✦</div>
            {heroPeople.map((r, i) => (
              <Link key={r.slug} href="/results" className={`lp-polaroid lp-polaroid-${i}`} onClick={cta('hero_face', 'hero')}>
                <span className="lp-pin" />
                <div className="lp-polaroid-img">
                  <Image src={r.photo!} alt={r.name} width={360} height={360} quality={80} priority={i < 2} />
                </div>
                <div className="lp-polaroid-cap">
                  <span className="lp-hand" style={{ fontSize: 22 }}>{firstName(r.name)}</span>
                  <span>{r.role ? `${r.role} · ` : ''}<b>{r.company}</b></span>
                </div>
              </Link>
            ))}
            <div className="lp-sticky lp-sticky-yellow lp-board-note1">
              <span className="lp-hand" style={{ fontSize: 26, lineHeight: 1 }}>25+ replies</span>
              <span style={{ fontSize: 12.5 }}>in the first 2 weeks, for most students</span>
            </div>
            <div className="lp-sticky lp-sticky-pink lp-board-note2">
              <span className="lp-hand" style={{ fontSize: 24, lineHeight: 1.05 }}>offer in<br />12 days 🎉</span>
            </div>
          </div>
        </div>

        <div className="lp-wrap" style={{ marginTop: 64 }}>
          <div className="lp-hand" style={{ textAlign: 'center', fontSize: 24, marginBottom: 14 }}>our students got shortlisted at ↓</div>
          <div className="lp-logos" data-reveal>
            {COMPANY_LOGOS.map(c => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={c.name} src={c.src} alt={c.name} title={c.name} style={{ height: Math.round(c.h * 1.15) }} />
            ))}
          </div>
        </div>
      </header>

      {/* ── RESULTS ── */}
      <section id="results" className="lp-section">
        <div className="lp-wrap">
          <Label>the receipts</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>real names. real offers. <span className="lp-hl">zero referrals.</span></h2>
            <Link href="/results" className="lp-link" onClick={cta('see_all_results', 'receipts')}>see every placement →</Link>
          </div>
          <div className="lp-results">
            {grid.map((r, i) => (
              <div key={r.slug} className="lp-result" data-reveal style={{ transitionDelay: `${(i % 3) * 0.06}s` }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div className="lp-polaroid-sm"><Photo src={r.photo} alt={r.name} size={84} /></div>
                  <div style={{ minWidth: 0 }}>
                    <div className="lp-display" style={{ fontSize: 20 }}>{r.name}</div>
                    {r.college && <div className="lp-muted" style={{ fontSize: 12.5 }}>{r.college}</div>}
                    <span className="lp-pill lp-pill-green" style={{ marginTop: 8 }}>✓ {(r.badge || `placed${r.daysToOffer ? ` in ${r.daysToOffer} days` : ''}`).toLowerCase()}</span>
                  </div>
                </div>
                <div className="lp-result-co">
                  {r.companyLogo
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={r.companyLogo} alt={r.company} className="lp-ink-logo" style={{ height: Math.round((r.logoH || 20) * 0.75) }} />
                    : <b>{r.company}</b>}
                  {r.role && <span style={{ fontSize: 13.5, fontWeight: 600 }}>{r.role}</span>}
                </div>
                {r.alsoOffers && <div className="lp-muted" style={{ fontSize: 12.5, marginTop: 6 }}>also offered: {r.alsoOffers}</div>}
                {r.quote && <p className="lp-result-quote">&ldquo;{r.quote.length > 150 ? `${r.quote.slice(0, 147).trimEnd()}…` : r.quote}&rdquo;</p>}
              </div>
            ))}
          </div>

          {strip.length > 0 && (
            <div className="lp-strip" data-reveal>
              <span className="lp-hand" style={{ fontSize: 22, flexShrink: 0 }}>+ more on the wall →</span>
              <div className="lp-strip-row">
                {strip.slice(0, 8).map(r => (
                  <Link key={r.slug} href="/results" className="lp-strip-item" title={`${r.name} · ${r.company}`}>
                    <Photo src={r.photo} alt={r.name} size={40} />
                    <span><b>{firstName(r.name)}</b><br />{r.company}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── THE PROBLEM ── */}
      <section className="lp-section lp-section-alt">
        <div className="lp-wrap">
          <Label>the math nobody shows you</Label>
          <h2 className="lp-h2" data-reveal style={{ maxWidth: 820 }}>
            you&apos;re not failing. you&apos;re playing a game <span className="lp-hl">designed for someone else.</span>
          </h2>
          <div className="lp-notes">
            {[
              { n: '50 : 1', k: 'applications per reply', t: 'the off-campus default when you apply like everyone else.', c: 'yellow', r: -2.2 },
              { n: '0', k: 'recruiters who tell you why', t: 'your resume gets ignored. silence is the only feedback.', c: 'pink', r: 1.6 },
              { n: '6 months', k: 'spent guessing', t: 'rewriting, watching videos, applying into the void.', c: 'blue', r: -1.1 },
            ].map((o, i) => (
              <div key={o.n} className={`lp-sticky lp-sticky-${o.c} lp-note`} data-reveal style={{ transitionDelay: `${i * 0.07}s`, ['--tilt' as string]: `${o.r}deg` }}>
                <span className="lp-tape" style={{ left: '50%', marginLeft: -40, top: -12 }} />
                <div className="lp-hand" style={{ fontSize: 'clamp(46px, 5vw, 62px)', lineHeight: 1 }}>{o.n}</div>
                <div style={{ fontWeight: 700, fontSize: 16, margin: '8px 0 6px' }}>{o.k}</div>
                <p style={{ fontSize: 14.5, lineHeight: 1.55, opacity: 0.75 }}>{o.t}</p>
              </div>
            ))}
          </div>
          <p className="lp-pull" data-reveal>
            it isn&apos;t a talent problem. it&apos;s a <i>distribution</i> problem: your work never reaches a human who can say yes.
            <span className="lp-hand" style={{ display: 'block', fontSize: 30, color: 'var(--accent)', marginTop: 8 }}>that&apos;s the part we fix ↓</span>
          </p>
        </div>
      </section>

      {/* ── HOW IT WORKS — the road from day 1 to the offer letter ── */}
      <section className="lp-section">
        <div className="lp-wrap">
          <Label>how it works</Label>
          <h2 className="lp-h2" data-reveal style={{ textAlign: 'center', margin: '0 auto' }}>from day 1 to <span className="lp-hl">offer letter</span></h2>
          <div className="lp-road">
            <svg className="lp-road-line" viewBox="0 0 200 1000" preserveAspectRatio="none" aria-hidden>
              <path d="M100 0 C 170 120, 30 230, 100 350 S 170 590, 100 700 S 30 900, 100 1000" stroke="var(--road)" strokeWidth="26" fill="none" strokeLinecap="round" />
              <path d="M100 0 C 170 120, 30 230, 100 350 S 170 590, 100 700 S 30 900, 100 1000" stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="2 12" fill="none" strokeLinecap="round" opacity="0.6" />
            </svg>
            <div className="lp-road-start lp-hand">day 1</div>
            {STEPS.map((s, i) => (
              <div key={s.no} className={`lp-stop${i % 2 ? ' right' : ''}`} data-reveal>
                <div className="lp-stop-icon">{['🔍', '✍️', '📨', '🤝'][i]}<span>{i + 1}</span></div>
                <div className="lp-stop-text">
                  <div className="lp-display" style={{ fontSize: 28 }}>{s.title.toLowerCase()}</div>
                  <p className="lp-muted" style={{ fontSize: 16, lineHeight: 1.6, marginTop: 6 }}>{s.text}</p>
                </div>
              </div>
            ))}
            <div className="lp-road-end"><span style={{ fontSize: 30 }}>🏁</span><span className="lp-hand" style={{ fontSize: 26 }}>offer letter</span></div>
          </div>
          <div className="lp-stats" data-reveal>
            <div><div className="lp-big">12 days</div><div className="lp-muted">fastest offer so far</div></div>
            <div><div className="lp-big">300+</div><div className="lp-muted">students across 50+ colleges</div></div>
            <div><div className="lp-big">25+</div><div className="lp-muted">replies in the first 2 weeks, for most</div></div>
            <div><div className="lp-big">100%</div><div className="lp-muted">live sessions, never recorded</div></div>
          </div>
        </div>
      </section>

      {/* ── MENTORS ── */}
      <section id="mentors" className="lp-section lp-section-alt">
        <div className="lp-wrap">
          <Label>the mentors</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>mentors who&apos;ve <span className="lp-hl">done it themselves</span></h2>
            <p className="lp-muted" data-reveal style={{ maxWidth: 380, fontSize: 15.5, lineHeight: 1.6 }}>
              No professors, no career coaches who&apos;ve never applied. Pick the one whose story looks most like yours.
            </p>
          </div>
          <div className="lp-mentors">
            {MENTORS.map((m, i) => <MentorCard key={m.name} m={m} i={i} />)}
          </div>
          <p className="lp-quote" data-reveal>
            <span className="lp-hand" style={{ fontSize: 'clamp(28px, 3.4vw, 40px)' }}>&ldquo;we built this because the system wasn&apos;t built for us. now it&apos;s built for you.&rdquo;</span>
            <span className="lp-muted" style={{ display: 'block', fontSize: 14, marginTop: 8 }}>Anirudh &amp; Sanya, co-founders</span>
          </p>
        </div>
      </section>

      {/* ── PROGRAMS ── */}
      <section id="programs" className="lp-section">
        <div className="lp-wrap">
          <Label>work with us</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>two ways to <span className="lp-hl">work with us</span></h2>
            <p className="lp-muted" data-reveal style={{ maxWidth: 380, fontSize: 15.5, lineHeight: 1.6 }}>
              Both are live, with real mentors. One-time payment, no subscriptions. Small batches, so every resume gets a weekly human review.
            </p>
          </div>

          <div className="lp-programs">
            <div className="lp-program" data-reveal style={{ ['--tilt' as string]: '-0.8deg' }}>
              <div className="lp-hand" style={{ fontSize: 22, color: 'var(--ink2)' }}>4 weeks, live</div>
              <div className="lp-display" style={{ fontSize: 32, margin: '2px 0 8px' }}>internship cohort</div>
              <p className="lp-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>A 4-week live program to land your first off-campus internship in consulting, finance, or startups.</p>
              <ul className="lp-list">
                {['Weekly live sessions with your mentor', 'Resume and LinkedIn profile review', 'Cold email templates and targeting strategy', 'Target company list for your goals', 'Interview preparation and mock rounds'].map(f => <li key={f}>{f}</li>)}
              </ul>
              <a href="/summer" className="lp-btn lp-btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={cta('internship_cohort', 'programs')}>explore internship cohort →</a>
            </div>
            <div className="lp-program lp-program-feature" data-reveal style={{ transitionDelay: '0.08s', ['--tilt' as string]: '0.8deg' }}>
              <div className="lp-badge-burst lp-hand">most<br />popular!</div>
              <div className="lp-hand" style={{ fontSize: 22, color: 'var(--accent)' }}>until you&apos;re placed</div>
              <div className="lp-display" style={{ fontSize: 32, margin: '2px 0 8px' }}>placement cohort</div>
              <p className="lp-muted" style={{ fontSize: 15, lineHeight: 1.6 }}>An extended program with weekly accountability, live sessions, and mentor support until you&apos;re placed.</p>
              <ul className="lp-list">
                {['Everything in the Internship Cohort', 'Company-specific targeting and prep', 'Resume and LinkedIn reviewed every week', 'Direct introductions at target companies', 'Support until you have an offer', 'Longer mentorship engagement'].map(f => <li key={f}>{f}</li>)}
              </ul>
              <a href="/cohort" className="lp-btn lp-btn-accent" style={{ width: '100%', justifyContent: 'center' }} onClick={cta('placement_cohort', 'programs')}>explore placement cohort →</a>
            </div>
          </div>

          <p className="lp-muted" data-reveal style={{ textAlign: 'center', fontSize: 15, lineHeight: 1.7, marginTop: 30 }}>
            not sure which fits?{' '}
            <button onClick={() => openPopup('Strategy Session', 'programs')} className="lp-link">talk to us free</button>
            {' '}or{' '}
            <a href="/book" onClick={cta('strategy_session', 'programs')} className="lp-link">book a 1:1 strategy call, ₹549</a>
            {' '}(fully credited toward your cohort if you join within 30 days).
          </p>

          <div className="lp-compare" data-reveal>
            <table>
              <thead>
                <tr><th /><th>watching YouTube</th><th className="bc">Beyond Campus</th><th>pre-recorded courses</th></tr>
              </thead>
              <tbody>
                {COMPARE.map(r => (
                  <tr key={r.label}><td className="lbl">{r.label}</td><td>{r.yt}</td><td className="bc">{r.bc}</td><td>{r.c}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="lp-muted" style={{ textAlign: 'center', fontSize: 12.5, marginTop: 10 }}>* free to watch. not free to spend 6 months figuring it out alone.</p>
        </div>
      </section>

      {/* ── FREE TOOLS ── */}
      <section className="lp-section lp-section-alt">
        <div className="lp-wrap">
          <Label>the free arsenal</Label>
          <div className="lp-head">
            <h2 className="lp-h2" data-reveal>don&apos;t trust us yet? <span className="lp-hl">smart.</span><br />start with the free stuff.</h2>
            <a href="/free" className="lp-link">see all free resources →</a>
          </div>
          <div className="lp-tools">
            {FREE_TOOLS.map((t, i) => (
              <a key={t.href} href={t.href} className={`lp-tool${i === 0 ? ' lp-tool-feature' : ''}`} data-reveal style={{ transitionDelay: `${(i % 4) * 0.04}s` }} onClick={cta(t.title, 'free_tools')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span className="lp-tool-icon">{t.icon}</span>
                  <span className={`lp-pill ${i === 0 ? 'lp-pill-accent' : 'lp-pill-soft'}`}>{t.tag.toLowerCase()}</span>
                </div>
                <div className="lp-display" style={{ fontSize: i === 0 ? 28 : 19, margin: '14px 0 6px' }}>{t.title}</div>
                <p style={{ fontSize: 14, lineHeight: 1.55, opacity: 0.75 }}>{t.desc}</p>
                {i === 0 && <div className="lp-hand" style={{ fontSize: 24, marginTop: 14, color: 'var(--accent)' }}>avg score: 51/100 😬</div>}
                <span className="lp-tool-go">open →</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="lp-section">
        <div className="lp-wrap lp-faq-grid">
          <div>
            <Label>questions we always get</Label>
            <h2 className="lp-h2" data-reveal>asked &amp; <span className="lp-hl">answered</span></h2>
            <p className="lp-muted" style={{ fontSize: 15, lineHeight: 1.6, marginTop: 16 }}>
              still unsure? <button onClick={() => openPopup('Strategy Session', 'faq')} className="lp-link">book a free 15-min call</button>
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
        <div className="lp-wrap" style={{ textAlign: 'center', position: 'relative' }}>
          <Star size={34} color="var(--yellow)" style={{ position: 'absolute', left: '8%', top: -10 }} />
          <Star size={22} color="var(--pink)" style={{ position: 'absolute', right: '10%', top: 30 }} />
          <h2 className="lp-h2" data-reveal style={{ maxWidth: 800, margin: '0 auto' }}>
            your next offer is one email away from <span className="lp-hl">being sent.</span>
          </h2>
          <p data-reveal style={{ fontSize: 17, lineHeight: 1.65, maxWidth: 540, margin: '18px auto 32px', opacity: 0.8 }}>
            Most students who follow the system see 25+ cold email replies in their first 2 weeks. Yours could start this week.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }} data-reveal>
            <a href="/cohort" className="lp-btn lp-btn-accent lp-btn-lg" onClick={cta('placement_cohort', 'final_cta')}>explore placement cohort →</a>
            <a href="/resources/resume-roast" className="lp-btn lp-btn-outline lp-btn-lg" onClick={cta('roast', 'final_cta')}>not ready? free resume roast</a>
          </div>
          <div style={{ marginTop: 18 }}>
            <button onClick={() => openPopup('Strategy Session', 'final_cta')} className="lp-link">not sure which fits? free 15-min call →</button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 28, flexWrap: 'wrap' }}>
            <div>
              <div className="lp-logo" style={{ fontSize: 26 }}>beyond<span>campus</span></div>
              <p className="lp-hand" style={{ fontSize: 22, opacity: 0.8, marginTop: 4 }}>breaking campus barriers since 2026</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a href="/summer" className="lp-btn lp-btn-outline-light" onClick={cta('internship_cohort', 'footer')}>internship cohort</a>
              <a href="/cohort" className="lp-btn lp-btn-accent" onClick={cta('placement_cohort', 'footer')}>placement cohort →</a>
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
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', paddingTop: 20, borderTop: '1px solid rgba(255,250,240,0.15)', fontSize: 13, opacity: 0.55 }}>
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
    --cream:#FFF8EC; --cream2:#FCEFD9; --card:#FFFDF8; --ink:#1F1A15; --ink2:#5F564B; --line:rgba(31,26,21,0.14);
    --accent:#F2602B; --accent-soft:#FFE1D1; --yellow:#FFE36E; --pink:#FFC9D6; --blue:#CFE6FF; --green:#D8F2C9; --road:#F6E3BF;
    --display:var(--font-display), 'Fraunces', Georgia, serif; --hand:var(--font-hand), 'Caveat', cursive;
    --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif;
    background:var(--cream); color:var(--ink); font-family:var(--body); overflow-x:clip; -webkit-font-smoothing:antialiased;
  }
  .lp *, .lp *::before, .lp *::after { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  .lp a { color:inherit; text-decoration:none; }
  .lp ::selection { background:var(--yellow); color:var(--ink); }
  .lp-wrap { max-width:1180px; margin:0 auto; padding:0 24px; }
  .lp-muted { color:var(--ink2); }
  .lp-display { font-family:var(--display); font-weight:700; font-variation-settings:'SOFT' 100, 'WONK' 1, 'opsz' 72; letter-spacing:-0.015em; line-height:1.1; }
  .lp-hand { font-family:var(--hand); font-weight:600; }

  [data-reveal] { opacity:0; transform:translateY(16px) rotate(var(--tilt, 0deg)); transition:opacity .6s cubic-bezier(.2,.6,.2,1), transform .6s cubic-bezier(.2,.6,.2,1); }
  [data-reveal].in { opacity:1; transform:rotate(var(--tilt, 0deg)); }
  @media (prefers-reduced-motion: reduce) { [data-reveal] { opacity:1; transform:rotate(var(--tilt, 0deg)); transition:none; } }

  /* nav — floating rounded bar */
  .lp-nav { position:fixed; top:12px; left:0; right:0; z-index:100; padding:0 16px; }
  .lp-nav-in { max-width:1140px; margin:0 auto; padding:10px 12px 10px 22px; display:flex; align-items:center; justify-content:space-between; gap:16px;
    background:rgba(255,253,248,0.92); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); border:2px solid var(--ink); border-radius:18px; transition:box-shadow .2s; }
  .lp-nav.scrolled .lp-nav-in { box-shadow:4px 4px 0 var(--ink); }
  .lp-logo { font-family:var(--display); font-weight:800; font-variation-settings:'SOFT' 100, 'WONK' 1; font-size:22px; letter-spacing:-0.02em; color:var(--ink); white-space:nowrap; }
  .lp-logo span { color:var(--accent); font-style:italic; margin-left:2px; }
  .lp-nav-links { display:flex; align-items:center; gap:22px; font-size:15px; font-weight:600; }
  .lp-nav-links > a:not(.lp-btn):hover { color:var(--accent); }
  .show-xs { display:none; }
  @media (max-width:900px) { .hide-sm { display:none; } .lp-nav-links { gap:14px; } }
  @media (max-width:560px) { .hide-xs { display:none !important; } .show-xs { display:inline; } .lp-nav-in { padding:10px 16px; } }

  /* buttons + links */
  .lp-btn { display:inline-flex; align-items:center; gap:8px; padding:13px 22px; border-radius:100px; font-weight:700; font-size:15px; font-family:var(--body);
    cursor:pointer; border:2px solid var(--ink); transition:transform .15s, box-shadow .15s, background .15s; white-space:nowrap; }
  .lp-btn:hover { transform:translate(-2px,-2px); box-shadow:3px 3px 0 var(--ink); }
  .lp-btn:disabled { opacity:.5; cursor:not-allowed; transform:none; box-shadow:none; }
  .lp-btn-sm { padding:9px 16px; font-size:14px; }
  .lp-btn-lg { padding:16px 28px; font-size:16px; }
  .lp-btn-accent { background:var(--accent); color:#fff !important; }
  .lp-btn-outline { background:var(--card); color:var(--ink); }
  .lp-btn-outline-light { background:transparent; color:var(--cream) !important; border-color:rgba(255,248,236,0.5); }
  .lp-btn-outline-light:hover { box-shadow:3px 3px 0 var(--accent); }
  .lp-link { background:none; border:none; font:inherit; color:var(--ink); cursor:pointer; font-weight:700;
    text-decoration:underline; text-decoration-color:var(--accent); text-decoration-thickness:2.5px; text-underline-offset:5px; }
  .lp-link:hover { color:var(--accent); }

  /* pills, labels */
  .lp-pill { display:inline-block; font-size:11.5px; font-weight:700; padding:4px 11px; border-radius:100px; white-space:nowrap; border:1.5px solid var(--ink); }
  .lp-pill-accent { background:var(--accent); color:#fff; }
  .lp-pill-ink { background:var(--ink); color:var(--cream); }
  .lp-pill-soft { background:var(--cream2); color:var(--ink); }
  .lp-pill-green { background:var(--green); color:var(--ink); }
  .lp-mini { font-size:12px; font-weight:700; color:var(--ink2); margin-bottom:8px; }
  .lp-label { display:inline-flex; align-items:center; gap:8px; font-family:var(--hand); font-weight:700; font-size:26px; color:var(--accent); margin-bottom:10px; transform:rotate(-1.5deg); }

  /* type */
  .lp-h1 { font-family:var(--display); font-weight:800; font-variation-settings:'SOFT' 100, 'WONK' 1, 'opsz' 144; font-size:clamp(44px, 5.8vw, 80px); line-height:1.02; letter-spacing:-0.03em; margin:20px 0 6px; }
  .lp-h2 { font-family:var(--display); font-weight:800; font-variation-settings:'SOFT' 100, 'WONK' 1, 'opsz' 144; font-size:clamp(34px, 4.4vw, 56px); line-height:1.06; letter-spacing:-0.025em; }
  .lp-hl { background:linear-gradient(transparent 52%, var(--yellow) 52%, var(--yellow) 92%, transparent 92%); padding:0 4px; margin:0 -4px; -webkit-box-decoration-break:clone; box-decoration-break:clone; }
  .lp-lead { font-size:clamp(17px, 1.5vw, 19px); line-height:1.6; color:var(--ink2); max-width:540px; margin-top:14px; }
  .lp-big { font-family:var(--display); font-weight:800; font-variation-settings:'SOFT' 100, 'WONK' 1; font-size:clamp(38px, 4.4vw, 54px); line-height:1; letter-spacing:-0.02em; }

  /* hero */
  .lp-hero { padding:130px 0 70px; background:
      radial-gradient(900px 420px at 85% 10%, rgba(255,227,110,0.35), transparent 70%),
      radial-gradient(700px 400px at 0% 100%, rgba(207,230,255,0.55), transparent 70%), var(--cream); }
  .lp-hero-grid { display:grid; grid-template-columns:minmax(0, 1.05fr) minmax(0, 0.95fr); gap:48px; align-items:center; }
  @media (max-width:980px) { .lp-hero-grid { grid-template-columns:1fr; gap:40px; } }
  .lp-eyebrow { display:inline-flex; align-items:center; gap:10px; padding:7px 15px; border:2px solid var(--ink); border-radius:100px; background:var(--card); font-size:13.5px; font-weight:700; }
  .lp-dot { width:9px; height:9px; border-radius:50%; background:var(--accent); }
  .lp-hand-note { display:flex; align-items:flex-start; gap:6px; font-family:var(--hand); font-weight:600; font-size:24px; line-height:1.1; color:var(--ink2); margin:6px 0 0 40px; }
  .lp-roast { position:relative; margin-top:26px; max-width:540px; background:var(--card); border:2px solid var(--ink); border-radius:20px; padding:20px; box-shadow:6px 6px 0 var(--ink); }
  .lp-tape { position:absolute; top:-12px; width:80px; height:24px; background:rgba(255,227,110,0.8); border:1px solid rgba(31,26,21,0.08); }
  .lp-drop { border:2px dashed rgba(31,26,21,0.4); border-radius:14px; padding:18px 14px; display:flex; flex-direction:column; align-items:center; gap:3px; text-align:center; cursor:pointer; transition:background .15s, border-color .15s; font-size:15px; }
  .lp-drop:hover, .lp-drop.over { border-color:var(--accent); background:var(--accent-soft); }
  .lp-input { flex:1 1 220px; min-width:0; padding:12px 14px; border-radius:12px; border:2px solid var(--line); background:#fff; font:inherit; font-size:14.5px; color:var(--ink); outline:none; }
  .lp-input:focus { border-color:var(--ink); }
  .lp-error { margin-top:10px; padding:9px 12px; border-radius:10px; background:#FDE7E7; color:#9F1C1C; font-size:13.5px; font-weight:600; }
  .lp-spin { width:14px; height:14px; border:2px solid rgba(255,255,255,.4); border-top-color:#fff; border-radius:50%; display:inline-block; animation:lpspin .8s linear infinite; }
  @keyframes lpspin { to { transform:rotate(360deg); } }
  .lp-hero-links { display:flex; align-items:center; gap:18px; flex-wrap:wrap; margin-top:24px; }

  /* the offer wall (corkboard) */
  .lp-board { position:relative; height:640px; border-radius:26px; border:2px solid var(--ink); box-shadow:8px 8px 0 var(--ink);
    background:#E2B97F radial-gradient(rgba(120,72,24,0.22) 1.2px, transparent 1.4px) 0 0/14px 14px; }
  .lp-board-title { position:absolute; top:16px; left:22px; font-size:30px; color:var(--ink); background:var(--card); padding:2px 14px; border:2px solid var(--ink); border-radius:10px; transform:rotate(-2deg); z-index:5; }
  .lp-polaroid { position:absolute; width:40%; background:#fff; padding:10px 10px 12px; border-radius:6px; box-shadow:0 10px 22px -8px rgba(31,26,21,0.5); transition:transform .2s; z-index:2; }
  .lp-polaroid:hover { z-index:6; }
  .lp-polaroid-0 { top:78px; left:6%; transform:rotate(-5deg); }
  .lp-polaroid-1 { top:58px; right:6%; transform:rotate(4deg); }
  .lp-polaroid-2 { top:338px; left:30%; transform:rotate(-1.5deg); z-index:3; }
  .lp-polaroid-0:hover { transform:rotate(-2deg) scale(1.03); }
  .lp-polaroid-1:hover { transform:rotate(1deg) scale(1.03); }
  .lp-polaroid-2:hover { transform:rotate(0deg) scale(1.03); }
  .lp-polaroid-img { aspect-ratio:1/1; overflow:hidden; border-radius:3px; background:var(--cream2); }
  .lp-polaroid-img img { width:100%; height:100%; object-fit:cover; object-position:center 30%; display:block; }
  .lp-polaroid-cap { display:flex; flex-direction:column; padding-top:8px; font-size:12.5px; line-height:1.3; min-height:52px; }
  .lp-pin { position:absolute; top:-8px; left:50%; margin-left:-9px; width:18px; height:18px; border-radius:50%; background:radial-gradient(circle at 35% 35%, #ff9a7a, var(--accent) 60%, #b33a12);
    box-shadow:0 3px 4px rgba(0,0,0,0.3); z-index:3; }
  .lp-sticky { padding:16px 16px 18px; border:1.5px solid rgba(31,26,21,0.18); box-shadow:0 12px 20px -10px rgba(31,26,21,0.45); border-radius:3px; position:relative; }
  .lp-sticky-yellow { background:var(--yellow); }
  .lp-sticky-pink { background:var(--pink); }
  .lp-sticky-blue { background:var(--blue); }
  .lp-board-note1 { position:absolute; right:4%; bottom:40px; width:25%; transform:rotate(4deg); display:flex; flex-direction:column; gap:4px; z-index:4; }
  .lp-board-note2 { position:absolute; left:4%; bottom:56px; width:23%; transform:rotate(-6deg); z-index:4; }
  @media (max-width:560px) {
    .lp-board { height:560px; }
    .lp-board-title { font-size:24px; top:12px; left:14px; }
    .lp-polaroid { width:44%; padding:7px 7px 9px; }
    .lp-polaroid-0 { top:64px; left:4%; }
    .lp-polaroid-1 { top:50px; right:4%; }
    .lp-polaroid-2 { top:300px; left:28%; }
    .lp-polaroid-cap { font-size:11.5px; min-height:44px; }
    .lp-polaroid-cap .lp-hand { font-size:19px !important; }
    .lp-board-note1 { width:27%; right:2%; bottom:26px; padding:9px; }
    .lp-board-note1 .lp-hand { font-size:19px !important; }
    .lp-board-note1 span:last-child { font-size:10.5px !important; }
    .lp-board-note2 { width:25%; left:2%; bottom:40px; padding:9px; }
    .lp-board-note2 .lp-hand { font-size:18px !important; }
    .lp-hand-note { font-size:21px; margin-left:20px; }
  }

  .lp-logos { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:20px 36px; max-width:1060px; margin:0 auto; }
  .lp-logos img, .lp-ink-logo { filter:brightness(0); opacity:.6; width:auto; max-width:130px; object-fit:contain; }
  .lp-logos img:hover { opacity:1; }
  @media (max-width:560px) { .lp-logos { gap:14px 22px; } .lp-logos img { max-width:90px; transform:scale(.85); } }

  /* sections */
  .lp-section { padding:100px 0; }
  .lp-section-alt { background:var(--cream2); border-top:2px dashed rgba(31,26,21,0.15); border-bottom:2px dashed rgba(31,26,21,0.15); }
  .lp-head { display:flex; justify-content:space-between; align-items:flex-end; gap:24px; flex-wrap:wrap; margin-bottom:44px; }
  @media (max-width:640px) { .lp-section { padding:70px 0; } }

  /* photos — always square, always fitted */
  .lp-ph { display:block; border-radius:12px; object-fit:cover; object-position:center 30%; flex-shrink:0; background:var(--cream2); }
  .lp-ph-empty { display:flex; align-items:center; justify-content:center; font-family:var(--display); font-weight:800; color:var(--ink2); }
  .lp-polaroid-sm { background:#fff; padding:5px 5px 9px; border-radius:6px; border:1.5px solid var(--ink); transform:rotate(-3deg); flex-shrink:0; box-shadow:3px 3px 0 var(--ink); }
  .lp-polaroid-sm .lp-ph { border-radius:3px; }

  /* results */
  .lp-results { display:grid; grid-template-columns:repeat(3, 1fr); gap:20px; }
  @media (max-width:980px) { .lp-results { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:620px) { .lp-results { grid-template-columns:1fr; } }
  .lp-result { background:var(--card); border:2px solid var(--ink); border-radius:20px; padding:20px; transition:transform .15s, box-shadow .15s; }
  .lp-result:hover { transform:translate(-2px,-2px); box-shadow:5px 5px 0 var(--ink); }
  .lp-result-co { display:flex; align-items:center; gap:10px; margin-top:16px; padding-top:14px; border-top:1.5px dashed var(--line); flex-wrap:wrap; }
  .lp-result-quote { font-family:var(--hand); font-weight:500; font-size:20px; line-height:1.25; margin-top:12px; color:var(--ink); }
  .lp-strip { display:flex; align-items:center; gap:18px; margin-top:28px; padding:14px 18px; border:2px dashed rgba(31,26,21,0.3); border-radius:18px; flex-wrap:wrap; }
  .lp-strip-row { display:flex; gap:10px; flex-wrap:wrap; }
  .lp-strip-item { display:flex; align-items:center; gap:8px; padding:5px 12px 5px 5px; background:var(--card); border:1.5px solid var(--ink); border-radius:100px; font-size:12px; line-height:1.2; }
  .lp-strip-item .lp-ph { border-radius:50%; }

  /* problem — sticky notes */
  .lp-notes { display:grid; grid-template-columns:repeat(3, 1fr); gap:28px; margin-top:52px; }
  @media (max-width:860px) { .lp-notes { grid-template-columns:1fr; max-width:420px; } }
  .lp-note { padding:28px 24px 26px; min-height:230px; }
  .lp-pull { margin-top:56px; font-family:var(--display); font-weight:600; font-variation-settings:'SOFT' 100, 'opsz' 48; font-size:clamp(21px, 2.4vw, 28px); line-height:1.4; max-width:840px; }

  /* road */
  .lp-road { position:relative; max-width:980px; margin:40px auto 0; padding:56px 0 64px; }
  .lp-road-line { position:absolute; left:50%; top:20px; bottom:40px; width:200px; height:calc(100% - 60px); transform:translateX(-50%); }
  .lp-road-start { position:relative; text-align:center; font-size:26px; margin-bottom:24px; }
  .lp-road-end { position:relative; display:flex; flex-direction:column; align-items:center; gap:2px; margin-top:10px; }
  .lp-stop { position:relative; display:grid; grid-template-columns:1fr 92px 1fr; align-items:center; gap:28px; margin:22px 0 54px; }
  .lp-stop-icon { grid-column:2; position:relative; width:84px; height:84px; margin:0 auto; border-radius:22px; background:var(--card); border:2px solid var(--ink); box-shadow:4px 4px 0 var(--ink);
    display:flex; align-items:center; justify-content:center; font-size:34px; transform:rotate(-4deg); }
  .lp-stop-icon span { position:absolute; top:-10px; right:-10px; width:28px; height:28px; border-radius:50%; background:var(--accent); color:#fff; font-size:14px; font-weight:800; display:flex; align-items:center; justify-content:center; border:2px solid var(--ink); }
  .lp-stop-text { grid-column:1; grid-row:1; text-align:right; }
  .lp-stop.right .lp-stop-text { grid-column:3; text-align:left; }
  .lp-stop.right .lp-stop-icon { transform:rotate(4deg); }
  @media (max-width:760px) {
    .lp-road-line { left:46px; transform:none; width:80px; }
    .lp-road-start, .lp-road-end { text-align:left; align-items:flex-start; padding-left:40px; }
    .lp-stop { grid-template-columns:84px 1fr; gap:18px; }
    .lp-stop-icon, .lp-stop.right .lp-stop-icon { grid-column:1; width:72px; height:72px; font-size:28px; }
    .lp-stop-text, .lp-stop.right .lp-stop-text { grid-column:2; grid-row:1; text-align:left; }
  }
  .lp-stats { display:grid; grid-template-columns:repeat(4, 1fr); gap:20px; margin-top:20px; }
  .lp-stats > div { background:var(--card); border:2px solid var(--ink); border-radius:18px; padding:20px; }
  .lp-stats > div:nth-child(odd) { transform:rotate(-1deg); }
  .lp-stats > div:nth-child(even) { transform:rotate(1deg); }
  .lp-stats .lp-muted { font-size:14px; margin-top:6px; line-height:1.45; }
  @media (max-width:820px) { .lp-stats { grid-template-columns:1fr 1fr; } }

  /* mentors */
  .lp-mentors { display:grid; grid-template-columns:repeat(3, 1fr); gap:22px; }
  @media (max-width:1020px) { .lp-mentors { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:660px) { .lp-mentors { grid-template-columns:1fr; } }
  .lp-mentor { background:var(--card); border:2px solid var(--ink); border-radius:20px; padding:22px; display:flex; flex-direction:column; box-shadow:5px 5px 0 var(--ink); }
  .lp-mentor-name { font-family:var(--display); font-weight:800; font-variation-settings:'SOFT' 100, 'WONK' 1; font-size:20px; }
  .lp-li { display:inline-flex; color:var(--ink2); }
  .lp-li:hover { color:var(--accent); }
  .lp-mentor-hook { font-family:var(--display); font-weight:700; font-variation-settings:'SOFT' 100, 'opsz' 36; font-size:20px; line-height:1.3; margin:18px 0 8px; }
  .lp-mentor-hook span { background:linear-gradient(transparent 58%, var(--yellow) 58%); }
  .lp-chips { display:flex; flex-wrap:wrap; gap:6px; }
  .lp-chips span { padding:4px 11px; border-radius:100px; font-size:12.5px; font-weight:600; border:1.5px solid var(--line); background:var(--cream); }
  .lp-chips span.on { background:var(--ink); color:var(--cream); border-color:var(--ink); }
  .lp-box { padding:12px 14px; border-radius:14px; background:var(--cream); border:1.5px solid var(--line); }
  .lp-tracker { border:1.5px solid var(--line); border-radius:14px; overflow:hidden; background:var(--cream); }
  .lp-tracker > div { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:8px 12px; font-size:13px; font-weight:600; }
  .lp-tracker > div + div { border-top:1.5px dashed var(--line); }
  .lp-talk { margin-top:auto; padding:12px 14px; border-radius:14px; background:var(--yellow); border:1.5px solid rgba(31,26,21,0.15); font-size:14px; line-height:1.5; transform:rotate(-0.6deg); }
  .lp-talk .lp-hand { display:block; font-size:22px; line-height:1; margin-bottom:2px; }
  .lp-quote { text-align:center; max-width:780px; margin:70px auto 0; line-height:1.2; }

  /* programs */
  .lp-programs { display:grid; grid-template-columns:1fr 1fr; gap:26px; }
  @media (max-width:820px) { .lp-programs { grid-template-columns:1fr; } }
  .lp-program { position:relative; background:var(--card); border:2px solid var(--ink); border-radius:24px; padding:30px; display:flex; flex-direction:column; box-shadow:6px 6px 0 var(--ink); }
  .lp-program-feature { background:#FFF3E9; box-shadow:8px 8px 0 var(--accent); }
  .lp-badge-burst { position:absolute; top:-26px; right:-14px; width:92px; height:92px; border-radius:50%; background:var(--yellow); border:2px solid var(--ink);
    display:flex; align-items:center; justify-content:center; text-align:center; font-size:21px; line-height:0.95; transform:rotate(12deg); }
  .lp-list { list-style:none; display:flex; flex-direction:column; gap:10px; margin:20px 0 26px; font-size:15px; }
  .lp-list li { position:relative; padding-left:28px; line-height:1.45; }
  .lp-list li::before { content:'✓'; position:absolute; left:0; top:-1px; width:20px; height:20px; border-radius:50%; background:var(--green); border:1.5px solid var(--ink); font-size:11px; font-weight:900; display:flex; align-items:center; justify-content:center; }
  .lp-program .lp-btn { margin-top:auto; }
  .lp-compare { margin-top:44px; overflow-x:auto; border:2px solid var(--ink); border-radius:20px; background:var(--card); }
  .lp-compare table { width:100%; min-width:720px; border-collapse:collapse; font-size:14px; }
  .lp-compare th, .lp-compare td { padding:15px 16px; text-align:center; border-bottom:1.5px dashed var(--line); }
  .lp-compare tr:last-child td { border-bottom:none; }
  .lp-compare th { font-family:var(--display); font-weight:700; font-size:16px; color:var(--ink2); }
  .lp-compare .lbl { text-align:left; font-weight:700; }
  .lp-compare .bc { background:#FFF3E9; color:var(--ink); font-weight:700; }
  .lp-compare th.bc { background:var(--accent); color:#fff; }

  /* tools */
  .lp-tools { display:grid; grid-template-columns:repeat(4, 1fr); gap:16px; }
  @media (max-width:1020px) { .lp-tools { grid-template-columns:repeat(3, 1fr); } }
  @media (max-width:760px) { .lp-tools { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:480px) { .lp-tools { grid-template-columns:1fr; } }
  .lp-tool { background:var(--card); border:2px solid var(--ink); border-radius:18px; padding:18px; display:flex; flex-direction:column; transition:transform .15s, box-shadow .15s; }
  .lp-tool:hover { transform:translate(-2px,-2px) rotate(-0.5deg); box-shadow:5px 5px 0 var(--ink); }
  .lp-tool-icon { width:44px; height:44px; border-radius:12px; background:var(--cream2); border:1.5px solid var(--ink); display:flex; align-items:center; justify-content:center; font-size:22px; }
  .lp a.lp-tool-feature { grid-row:span 2; background:var(--yellow); }
  .lp-tool-go { margin-top:auto; padding-top:14px; font-weight:800; font-size:14px; color:var(--accent); }
  @media (max-width:480px) { .lp a.lp-tool-feature { grid-row:auto; } }

  /* faq */
  .lp-faq-grid { display:grid; grid-template-columns:minmax(0, 0.8fr) minmax(0, 1.2fr); gap:56px; }
  @media (max-width:860px) { .lp-faq-grid { grid-template-columns:1fr; gap:28px; } }
  .lp-faq { display:flex; flex-direction:column; gap:10px; }
  .lp-faq-item { background:var(--card); border:2px solid var(--ink); border-radius:16px; overflow:hidden; transition:box-shadow .15s; }
  .lp-faq-item.open { box-shadow:4px 4px 0 var(--ink); }
  .lp-faq-item button { width:100%; display:flex; justify-content:space-between; align-items:center; gap:16px; padding:17px 20px; background:none; border:none; cursor:pointer;
    font:inherit; font-size:16px; font-weight:700; text-align:left; color:var(--ink); }
  .lp-faq-plus { width:30px; height:30px; border-radius:50%; border:2px solid var(--ink); display:flex; align-items:center; justify-content:center; font-size:20px; line-height:1;
    transition:transform .25s, background .2s; flex-shrink:0; }
  .lp-faq-item.open .lp-faq-plus { transform:rotate(45deg); background:var(--yellow); }
  .lp-faq-a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .3s ease; }
  .lp-faq-item.open .lp-faq-a { grid-template-rows:1fr; }
  .lp-faq-a p { overflow:hidden; color:var(--ink2); font-size:15.5px; line-height:1.7; padding:0 20px; }
  .lp-faq-item.open .lp-faq-a p { padding-bottom:18px; }

  /* final + footer */
  .lp-final { padding:110px 0; background:var(--blue); border-top:2px solid var(--ink); }
  .lp-footer { background:var(--ink); color:var(--cream); padding:56px 0 32px; }
  .lp-footer .lp-logo { color:var(--cream); }
  .lp-footer-links { display:flex; flex-wrap:wrap; gap:12px 26px; margin:36px 0 28px; font-size:14px; }
  .lp-footer-links a { opacity:.7; }
  .lp-footer-links a:hover { opacity:1; color:var(--accent); }

  /* mobile bottom bar */
  .lp-mbar { display:none; position:fixed; left:0; right:0; bottom:0; z-index:90; padding:10px 16px; gap:12px; align-items:center; justify-content:center;
    background:rgba(255,248,236,0.96); backdrop-filter:blur(12px); border-top:2px solid var(--ink); }
  @media (max-width:768px) { .lp-mbar { display:flex; } .lp-footer { padding-bottom:96px; } }
`
