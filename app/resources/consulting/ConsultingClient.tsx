'use client'

import { BrandStyles } from '@/app/components/brand'
import { useState } from 'react'
import Link from 'next/link'
import { casebookPath, COUNT_FLOOR, type DownloadCounts } from '@/lib/casebooks'
import { getAttribution } from '@/lib/attribution'

// Real numbers only — anything under the floor is omitted rather than padded.
function DownloadStat({ total, week }: { total: number; week: number }) {
  if (total < COUNT_FLOOR) return null
  return (
    <div style={{ fontSize: 12, color: '#8A8478', fontWeight: 500 }}>
      ↓ {total.toLocaleString('en-IN')} downloads
      {week >= 5 && <span style={{ color: '#2B50E8' }}> · {week.toLocaleString('en-IN')} this week</span>}
    </div>
  )
}

const CASEBOOKS = [
  {
    id: 'iima-2025',
    title: 'IIM Ahmedabad Consult Prep Book 2025-26',
    description: 'The most comprehensive consulting prep resource from IIM-A\'s consulting club. Covers case frameworks, industry primers, and interview strategies.',
    size: '16 MB',
  },
  {
    id: 'iimb-2025',
    title: 'IIM Bangalore Casebook 2025',
    description: 'Case studies and frameworks from IIM Bangalore\'s placement cell. Strong focus on strategy, operations, and market entry cases.',
    size: '11 MB',
  },
  {
    id: 'iimc-2025',
    title: 'IIM Calcutta Casebook 2025-26',
    description: 'Curated cases from IIM Calcutta\'s consulting club — includes live case examples and interviewer notes.',
    size: '7 MB',
  },
  {
    id: 'iiml-2025',
    title: 'IIM Lucknow Casebook 2025',
    description: 'Practice cases and solved examples from IIM Lucknow. Ideal for students preparing for Big 4 and boutique consulting interviews.',
    size: '5 MB',
  },
  {
    id: 'isb-2025',
    title: 'ISB Casebook 2025',
    description: 'Case interviews and frameworks from ISB\'s consulting club. Covers profitability, market sizing, and strategic cases.',
    size: '4 MB',
  },
  {
    id: 'bitsom-2024',
    title: 'BITSoM Casebook 2023-24',
    description: 'Consulting case studies from BITS School of Management — great for students from non-IIM backgrounds targeting consulting roles.',
    size: '4 MB',
  },
  {
    id: 'case-interview-guide',
    title: 'Case Interview Guide',
    description: 'A structured guide to cracking case interviews — covers frameworks, communication tips, and common mistakes to avoid.',
    size: '12 MB',
  },
]

const GUESTIMATE = {
  id: 'srcc-guestimates',
  title: 'SRCC Guestimates Book — Volume 1-6',
  description: 'The most comprehensive guestimate resource available — 6 volumes of market sizing problems with structured solutions. Covers FMCG, tech, infrastructure, and consumer sectors. Used by students who cracked consulting roles at Big 4 and boutique firms.',
  size: '5 MB',
}

// Soft, optional email capture revealed right after a download — files still open
// instantly and ungated. Feeds the `leads` table → nurture "Leads sequence".
function LeadCapture({ resource, accent = 'blue' }: { resource: string; accent?: 'blue' | 'purple' }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const color = accent === 'purple' ? '#1D3AB5' : '#2B50E8'
  const border = accent === 'purple' ? '#E8E2FF' : '#DCE4FF'

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setState('error'); return }
    setState('sending')
    try {
      const res = await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, resource, attribution: getAttribution() }),
      })
      setState(res.ok ? 'done' : 'error')
    } catch { setState('error') }
  }

  if (state === 'done') {
    return (
      <div style={{ marginTop: 10, padding: '11px 13px', borderRadius: 10, background: '#DDF3E6', border: '1px solid #9FD9BC', fontSize: 12.5, color: '#0F7A55', fontWeight: 600, textAlign: 'center', lineHeight: 1.5 }}>
        ✓ On its way. Check your inbox for the full pack.
        <span style={{ display: 'block', marginTop: 4, color: '#57534B', fontWeight: 500 }}>
          Not there in a minute? Check spam or promotions, and mark it &ldquo;not spam&rdquo; so the weekly cases land too.
        </span>
      </div>
    )
  }

  return (
    <form onSubmit={submit} style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
      <div style={{ fontSize: 12, color: '#57534B', lineHeight: 1.4 }}>
        Want all 8 casebooks + a fresh case emailed weekly?
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="email"
          value={email}
          onChange={e => { setEmail(e.target.value); if (state === 'error') setState('idle') }}
          placeholder="you@email.com"
          style={{ flex: 1, minWidth: 0, padding: '9px 12px', borderRadius: 100, background: '#F4EFE4', border: `1px solid ${state === 'error' ? '#FDECEC' : '#E6E0D3'}`, color: '#121212', fontSize: 13, fontFamily: 'var(--body)', outline: 'none' }}
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          style={{ flexShrink: 0, padding: '9px 16px', borderRadius: 100, background: 'transparent', border: `1.5px solid ${border}`, color, fontWeight: 700, fontSize: 13, cursor: state === 'sending' ? 'wait' : 'pointer', fontFamily: 'var(--body)' }}
        >
          {state === 'sending' ? '…' : 'Send →'}
        </button>
      </div>
      {state === 'error' && <div style={{ fontSize: 11, color: '#B42318' }}>Enter a valid email address.</div>}
    </form>
  )
}

// Fire-and-forget: sendBeacon survives the new tab taking focus; fetch keepalive is the fallback.
function trackDownload(resourceName: string) {
  const body = JSON.stringify({ resourceName })
  try {
    if (navigator.sendBeacon?.('/api/track-download', new Blob([body], { type: 'application/json' }))) return
  } catch { /* fall through */ }
  fetch('/api/track-download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
}

function CasebookCard({ resource, total, week }: { resource: typeof CASEBOOKS[0]; total: number; week: number }) {
  const [showCapture, setShowCapture] = useState(false)

  const handleDownload = () => {
    // Open the file first, inside the click (instant, and never popup-blocked), then record the
    // download in the background. Awaiting the DB write first made every download wait on Supabase.
    window.open(casebookPath(resource.id), '_blank')
    trackDownload(resource.title)
    setShowCapture(true)
  }

  return (
    <div
      className="resource-card"
      style={{ background: '#FFFFFF', border: '1px solid var(--line)', borderRadius: 16, padding: 24, borderLeft: '4px solid var(--brand)', display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0, background: '#2B50E8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📄</div>
          <div style={{ flex: 1 }}>
            <div style={{ marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 100, background: '#DCE4FF', border: '1px solid #A9BCFF', color: '#2B50E8' }}>
                Casebook
              </span>
            </div>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#121212', lineHeight: 1.35, margin: 0 }}>{resource.title}</h3>
          </div>
        </div>
        <span style={{ fontSize: 11, color: '#8A8478', fontWeight: 500, flexShrink: 0, paddingTop: 2 }}>PDF · {resource.size}</span>
      </div>

      {/* Description */}
      <p style={{ fontSize: 13, color: '#57534B', lineHeight: 1.65, margin: 0 }}>{resource.description}</p>

      {/* Downloads */}
      <DownloadStat total={total} week={week} />

      {/* Button */}
      <div>
        <button
          onClick={handleDownload}
         
          className="download-btn"
          style={{ width: '100%', padding: '11px 0', borderRadius: 100, background: 'transparent', border: '1.5px solid #A9BCFF', color: '#2B50E8', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'var(--body)' }}
        >
          Download Free →
        </button>
        {showCapture
          ? <LeadCapture resource={resource.title} accent="blue" />
          : <div style={{ fontSize: 11, color: '#8A8478', textAlign: 'center', marginTop: 7 }}>No sign-up required · Opens in new tab</div>}
      </div>
    </div>
  )
}

function GuestimateFeaturedCard({ total, week }: { total: number; week: number }) {
  const [showCapture, setShowCapture] = useState(false)

  const handleDownload = () => {
    // Open the file first, inside the click (instant, and never popup-blocked), then record the
    // download in the background. Awaiting the DB write first made every download wait on Supabase.
    window.open(casebookPath(GUESTIMATE.id), '_blank')
    trackDownload(GUESTIMATE.title)
    setShowCapture(true)
  }

  return (
    <div style={{ background: 'linear-gradient(135deg,var(--lilac),var(--brand-soft))', border: '1px solid #C9BDFF', borderRadius: 20, padding: 28, borderLeft: '4px solid var(--brand-dark)', position: 'relative' }}>
      {/* Most downloaded badge */}
      <div style={{ position: 'absolute', top: 20, right: 20, background: '#E8E2FF', border: '1px solid #C9BDFF', borderRadius: 100, padding: '4px 12px', fontSize: 11, fontWeight: 700, color: '#1D3AB5', letterSpacing: 0.5 }}>
        ⭐ Most Downloaded
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, background: 'linear-gradient(135deg,var(--brand-dark),var(--brand-dark))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>📄</div>
        <div>
          <div style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 100, background: '#E8E2FF', border: '1px solid #C9BDFF', color: '#1D3AB5' }}>
              Guestimate
            </span>
          </div>
          <h3 style={{ fontSize: 19, fontWeight: 800, color: '#121212', lineHeight: 1.3, margin: 0, paddingRight: 100 }}>{GUESTIMATE.title}</h3>
        </div>
      </div>

      <p style={{ fontSize: 14, color: '#57534B', lineHeight: 1.7, marginBottom: 16 }}>{GUESTIMATE.description}</p>
      <p style={{ fontSize: 13.5, color: '#57534B', lineHeight: 1.6, margin: '-6px 0 16px' }}>
        New to guesstimates? Start with <Link href="/guides/guesstimate-questions-with-answers" style={{ color: '#2B50E8', fontWeight: 600 }}>7 solved guesstimate questions and the framework</Link>.
      </p>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <span style={{ fontSize: 12, color: '#8A8478', fontWeight: 500 }}>PDF · {GUESTIMATE.size}</span>
        <DownloadStat total={total} week={week} />
      </div>

      <button
        onClick={handleDownload}
       
        style={{ width: '100%', padding: '13px 0', borderRadius: 100, background: 'transparent', border: '1.5px solid #C9BDFF', color: '#1D3AB5', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'var(--body)', transition: 'background 0.2s' }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#E8E2FF' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
      >
        Download Free →
      </button>
      {showCapture
        ? <LeadCapture resource={GUESTIMATE.title} accent="purple" />
        : <div style={{ fontSize: 11, color: '#8A8478', textAlign: 'center', marginTop: 8 }}>No sign-up required · Opens in new tab</div>}
    </div>
  )
}

export default function ConsultingClient({ counts }: { counts: DownloadCounts }) {
  return (
    <main className="bc" style={{ minHeight: '100vh', fontFamily: 'var(--body)' }}>
      <BrandStyles />
      <style>{`
        *,*::before,*::after { box-sizing: border-box; margin: 0; padding: 0; }
        a { text-decoration: none; color: inherit; }
        .resource-card { transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s; }
        .resource-card:hover { border-color: #A9BCFF !important; box-shadow: 0 8px 32px rgba(18,18,18,0.1); transform: translateY(-2px); }
        .download-btn { transition: background 0.2s, border-color 0.2s; }
        .download-btn:hover { background: var(--brand-soft) !important; border-color: #A9BCFF !important; }
        .section-divider { display: flex; align-items: center; gap: 16px; margin: 48px 0 28px; }
        .section-divider-line { flex: 1; height: 1px; background: var(--tint); }
        @media (max-width: 640px) {
          .resource-grid { grid-template-columns: 1fr !important; }
          .stat-pills { flex-wrap: wrap; }
        }
      `}</style>

      {/* STICKY TOP BAR */}
      <div style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(251,248,241,0.94)', backdropFilter: 'blur(16px)', borderBottom: '1px solid var(--line)', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <a href="/" className="bc-logo" style={{ flexShrink: 0 }}><span className="bc-logo-mark">B</span>Beyond Campus</a>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#57534B', textAlign: 'center' }}>Consulting Resources</span>
        <a href="/free" style={{ flexShrink: 0, fontSize: 13, fontWeight: 600, color: '#57534B', display: 'flex', alignItems: 'center', gap: 6 }}>
          ← All Resources
        </a>
      </div>

      {/* HERO */}
      <section style={{ padding: '64px 24px 48px', textAlign: 'center', maxWidth: 720, margin: '0 auto' }}>
        <div style={{ display: 'inline-flex', padding: '4px 14px', background: '#DDF3E6', border: '1px solid #9FD9BC', borderRadius: 100, fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#0F7A55', textTransform: 'uppercase', marginBottom: 20 }}>
          Free Resource
        </div>
        <h1 style={{ fontSize: 'clamp(32px,5vw,52px)', fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.05, marginBottom: 16 }}>
          Consulting Resources
        </h1>
        <p style={{ fontSize: 17, color: '#57534B', lineHeight: 1.8, maxWidth: 560, margin: '0 auto 32px' }}>
          Casebooks, guestimate frameworks, and prep guides from India&apos;s top business schools — free to download.
        </p>
        <div className="stat-pills" style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          {[
            { label: '8 Casebooks', color: '#2B50E8', bg: '#DCE4FF', border: '#A9BCFF' },
            { label: '1 Guestimate Book', color: '#1D3AB5', bg: '#E8E2FF', border: '#C9BDFF' },
            { label: '100% Free', color: '#0F7A55', bg: '#DDF3E6', border: '#9FD9BC' },
          ].map(p => (
            <span key={p.label} style={{ padding: '8px 18px', borderRadius: 100, background: p.bg, border: `1px solid ${p.border}`, color: p.color, fontSize: 13, fontWeight: 700 }}>{p.label}</span>
          ))}
        </div>
      </section>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 100px' }}>

        {/* CASEBOOKS SECTION */}
        <div className="section-divider" style={{ marginTop: 0 }}>
          <div className="section-divider-line" />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: '#2B50E8', whiteSpace: 'nowrap' }}>CASEBOOKS</span>
          <div className="section-divider-line" />
        </div>

        <h2 style={{ fontSize: 'clamp(20px,3vw,26px)', fontWeight: 800, letterSpacing: -0.5, marginBottom: 24 }}>
          Practice cases from India&apos;s top consulting clubs
        </h2>

        <div className="resource-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 18, marginBottom: 56 }}>
          {CASEBOOKS.map(r => (
            <CasebookCard
              key={r.id}
              resource={r}
              total={counts.total[r.id] ?? 0}
              week={counts.week[r.id] ?? 0}
            />
          ))}
        </div>

        {/* GUESTIMATES SECTION */}
        <div className="section-divider">
          <div className="section-divider-line" />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: '#1D3AB5', whiteSpace: 'nowrap' }}>GUESTIMATES</span>
          <div className="section-divider-line" />
        </div>

        <h2 style={{ fontSize: 'clamp(20px,3vw,26px)', fontWeight: 800, letterSpacing: -0.5, marginBottom: 24 }}>
          Market sizing frameworks and practice problems
        </h2>

        <div style={{ marginBottom: 64 }}>
          <GuestimateFeaturedCard
            total={counts.total[GUESTIMATE.id] ?? 0}
            week={counts.week[GUESTIMATE.id] ?? 0}
          />
        </div>

        {/* BOTTOM CTA */}
        <div style={{ background: 'linear-gradient(135deg,var(--brand-soft),var(--lilac))', border: '1px solid #A9BCFF', borderRadius: 24, padding: '40px 36px', textAlign: 'center' }}>
          <h3 style={{ fontSize: 'clamp(20px,3vw,26px)', fontWeight: 800, letterSpacing: -0.5, marginBottom: 12 }}>
            Casebooks are step one.
          </h3>
          <p style={{ fontSize: 15, color: '#57534B', lineHeight: 1.75, maxWidth: 540, margin: '0 auto 28px' }}>
            You&apos;ve got the frameworks. Now sharpen the rest — roast your resume in 30 seconds, drill company-style aptitude, and when you&apos;re ready to actually get placed, our 8-week Placement Cohort takes you there with personalized targeting and direct introductions.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/cohort" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '13px 26px', borderRadius: 100, background: '#2B50E8', color: 'white', fontWeight: 700, fontSize: 14, boxShadow: '0 0 24px rgba(18,18,18,0.1)' }}>
              Join the Placement Cohort →
            </a>
            <a href="/resources/resume-roast" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '13px 26px', borderRadius: 100, border: '1.5px solid #A9BCFF', color: '#2B50E8', fontWeight: 700, fontSize: 14 }}>
              🔥 Roast my resume — free
            </a>
            <a href="/aptitude" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '13px 26px', borderRadius: 100, border: '1.5px solid #A9BCFF', color: '#2B50E8', fontWeight: 700, fontSize: 14 }}>
              🧮 Practice aptitude — free
            </a>
          </div>
          <p style={{ fontSize: 14, color: '#57534B', marginTop: 22 }}>
            Not sure where you fit?{' '}
            <Link href="/guides/consulting-internship-without-an-iim" style={{ color: '#2B50E8' }}>
              Read the free guide: breaking into consulting without an IIM tag →
            </Link>
          </p>
        </div>

      </div>
    </main>
  )
}
