'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import LeadCapturePopup from '@/app/components/LeadCapturePopup'
import LinkedInPosts from '@/app/components/LinkedInPosts'
import { BrandFooter, BrandNav, BrandStyles, Label, useReveal } from '@/app/components/brand'
import { track } from '@/lib/analytics'
import { RESULTS, type StudentResult } from '@/lib/results'

/*
  Results wall. Reader: someone checking whether this works for people like them. Order:
  headline proof with three real offers up front → "pick the role you want" filter so they see
  matched proof, not a generic list → the wall (verifiable: names, photos, LinkedIn links,
  their own words) → what everyone on the wall did (the mechanism, so results feel repeatable)
  → live feed of newly reported offers (recency) → one clear next step: a free call.
  Headcounts stay off: the wall grows, and speed and company calibre say more than a count.
*/

type TrackId = 'finance' | 'fo' | 'consult' | 'marketing' | 'ops' | 'hr'
const TRACKS: { id: TrackId; label: string; want: string }[] = [
  { id: 'finance', label: 'Finance & banking', want: 'a finance or banking role' },
  { id: 'fo', label: "Founder's Office", want: "a Founder's Office role" },
  { id: 'consult', label: 'Consulting & strategy', want: 'a consulting or strategy role' },
  { id: 'marketing', label: 'Marketing & growth', want: 'a marketing or growth role' },
  { id: 'ops', label: 'Ops & programs', want: 'an operations or program role' },
  { id: 'hr', label: 'HR & people', want: 'an HR role' },
]
// Explicit so nobody lands in the wrong group; new entries fall back to their domain.
const TRACK_OF: Record<string, TrackId> = {
  karnveer: 'finance', ayushi: 'finance', susmita: 'finance', aman: 'finance', rohil: 'finance', nida: 'finance',
  vyom: 'fo', adya: 'fo',
  ayush: 'consult', jahnvi: 'consult', 'ayush-shukla': 'consult',
  suhani: 'marketing', mehul: 'marketing',
  lakshay: 'ops', vani: 'ops', aagman: 'ops', tulsi: 'ops',
  rupankar: 'hr',
}
const trackOf = (r: StudentResult): TrackId =>
  TRACK_OF[r.slug] || ({ finance: 'finance', consulting: 'consult', marketing: 'marketing' } as Record<string, TrackId>)[r.domain] || 'ops'

const HERO_STACK = ['karnveer', 'suhani', 'nida']

const PLAYBOOK = [
  { n: '01', title: 'Resume rewritten', text: 'For the roles they wanted, reviewed line by line by a person until it worked.' },
  { n: '02', title: 'A real target list', text: '30 to 50 companies that fit their background and city, with the right people at each.' },
  { n: '03', title: 'Cold outreach, daily', text: 'Emails and LinkedIn DMs to HRs, founders and team leads, checked before they went out.' },
  { n: '04', title: 'Mocks before the real thing', text: 'Practice interviews and case rounds for the exact calls they had landed.' },
]

type FreshOffer = { id: string; name: string; company: string; role: string | null; quote: string | null; date: string }

const initials = (n: string) => n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()

export default function ResultsPage() {
  const [popupOpen, setPopupOpen] = useState(false)
  const [filter, setFilter] = useState<TrackId | 'all'>('all')
  const [fresh, setFresh] = useState<FreshOffer[]>([])
  useReveal()

  useEffect(() => {
    let alive = true
    fetch('/api/placements/public').then(r => (r.ok ? r.json() : null)).then(j => { if (alive && j?.placements) setFresh(j.placements) }).catch(() => {})
    return () => { alive = false }
  }, [])

  const talk = (where: string) => { track('lead_popup_open', { source: `results_${where}`, filter }); setPopupOpen(true) }
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    RESULTS.forEach(r => { const t = trackOf(r); c[t] = (c[t] || 0) + 1 })
    return c
  }, [])
  const shown = filter === 'all' ? RESULTS : RESULTS.filter(r => trackOf(r) === filter)
  const active = TRACKS.find(t => t.id === filter)
  const stack = HERO_STACK.map(s => RESULTS.find(r => r.slug === s)).filter((r): r is StudentResult => !!r)
  const pick = (id: TrackId | 'all') => { setFilter(id); track('cta_click', { cta: 'results_filter', location: id }) }

  return (
    <main className="bc">
      <BrandStyles />
      <style>{CSS}</style>
      <LeadCapturePopup isOpen={popupOpen} onClose={() => setPopupOpen(false)} />

      <BrandNav
        links={[{ label: 'Placement Cohort', href: '/cohort' }, { label: 'Free resume review', href: '/resources/resume-roast' }]}
        cta={<button className="bc-btn bc-btn-primary bc-btn-sm" onClick={() => talk('nav')}>Book a free call</button>}
      />

      {/* HERO */}
      <header className="bc-hero" style={{ padding: '64px 0 40px' }}>
        <div className="bc-wrap rs-hero">
          <div>
            <Label live>The results wall</Label>
            <h1 className="bc-h1">Hired off‑campus. <span className="bc-mark">Every one of them.</span></h1>
            <p className="bc-lead">
              Students from BBA, BCom and economics courses who got offers at banks, consulting firms and fast-growing
              startups, without their college placement cell. Real names, real photos, their own words.
            </p>
            <div className="bc-cta-row">
              <button className="bc-btn bc-btn-primary bc-btn-lg" onClick={() => talk('hero')}>Book a free call →</button>
              <a href="#wall" className="bc-btn bc-btn-outline bc-btn-lg">See all students</a>
            </div>
          </div>

          <div className="rs-stack" aria-hidden>
            {stack.map((r, n) => (
              <div key={r.slug} className={`rs-offer rs-offer-${n}`}>
                {r.photo && <Image src={r.photo} alt="" width={52} height={52} className="rs-offer-av" />}
                <div style={{ minWidth: 0 }}>
                  <div className="rs-offer-name">{r.name}</div>
                  <div className="bc-muted" style={{ fontSize: 14 }}>{r.role}, {r.company}</div>
                </div>
                <span className="bc-chip bc-chip-green rs-offer-chip">
                  {r.daysToOffer ? `${r.daysToOffer} days` : r.badge ? r.badge.toLowerCase().replace(/^\w/, c => c.toUpperCase()) : 'Offer'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* FILTER + WALL */}
      <section id="wall" className="bc-section" style={{ paddingTop: 32 }}>
        <div className="bc-wrap">
          <div className="rs-filter-head">
            <h2 className="bc-h3">Which role do you want?</h2>
            <p className="bc-muted" style={{ fontSize: 15.5 }}>Pick one to see students who got there.</p>
          </div>
          <div className="rs-chips" role="tablist" aria-label="Filter by role">
            <button role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'on' : ''} onClick={() => pick('all')}>
              All
            </button>
            {TRACKS.filter(t => counts[t.id]).map(t => (
              <button key={t.id} role="tab" aria-selected={filter === t.id} className={filter === t.id ? 'on' : ''} onClick={() => pick(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

          {active && (
            <div className="rs-match">
              <p>
                <strong>Want {active.want}?</strong>{' '}On a free 15-minute call we&apos;ll look at where you are and tell you
                what the students below did first.
              </p>
              <button className="bc-btn bc-btn-primary" onClick={() => talk(`match_${active.id}`)}>Book a free call</button>
            </div>
          )}

          <div className="rs-wall">
            {shown.map(r => <ResultCard key={r.slug} r={r} />)}

            <button className="rs-card rs-next" onClick={() => talk('next_card')}>
              <span className="rs-next-plus" aria-hidden>+</span>
              <span className="bc-h3">You, next.</span>
              <span className="bc-muted" style={{ fontSize: 15, lineHeight: 1.55, maxWidth: 260 }}>
                Every student here started with a resume that wasn&apos;t getting replies.
              </span>
              <span style={{ fontWeight: 700, color: 'var(--brand)' }}>Book a free call →</span>
            </button>
          </div>
        </div>
      </section>

      {/* IN THEIR OWN POSTS */}
      <section className="bc-section" style={{ paddingTop: 0 }}>
        <div className="bc-wrap">
          <Label>On LinkedIn</Label>
          <h2 className="bc-h2">In their <span className="bc-mark">own posts.</span></h2>
          <p className="bc-body" style={{ marginTop: 14, marginBottom: 28 }}>Screenshots of what students posted when they got there. Tap any post to read it in full on LinkedIn.</p>
          <LinkedInPosts where="results" />
        </div>
      </section>

      {/* WHAT THEY DID */}
      <section className="bc-section bc-section-tint">
        <div className="bc-wrap">
          <Label>What everyone on this wall did</Label>
          <h2 className="bc-h2" style={{ maxWidth: 820 }}>Different colleges. <span className="bc-mark">Same four steps.</span></h2>
          <p className="bc-body" style={{ marginTop: 18 }}>
            None of these offers came from luck or a placement drive. Each student worked through the same steps with a
            mentor, every week, until the interview calls started.
          </p>
          <div className="rs-play">
            {PLAYBOOK.map(p => (
              <div key={p.n} className="bc-card rs-play-item" data-reveal>
                <span className="rs-play-n">{p.n}</span>
                <h3 style={{ fontFamily: 'var(--display)', fontSize: 22, letterSpacing: '-0.02em', margin: '14px 0 8px' }}>{p.title}</h3>
                <p className="bc-muted" style={{ fontSize: 15.5, lineHeight: 1.55 }}>{p.text}</p>
              </div>
            ))}
          </div>
          <p className="bc-fine" style={{ marginTop: 22 }}>
            This is the <Link href="/cohort" style={{ color: 'var(--brand)', fontWeight: 700 }}>Placement Cohort</Link>: 8 weeks, a mentor of your own, and help until you&apos;re placed.
          </p>
        </div>
      </section>

      {/* FRESH OFFERS */}
      {fresh.length > 0 && (
        <section className="bc-section">
          <div className="bc-wrap">
            <Label live>Just reported</Label>
            <h2 className="bc-h2">Latest offers <span className="bc-mark">from the cohort.</span></h2>
            <p className="bc-body" style={{ marginTop: 14 }}>Students report offers from their dashboard. We check each one before it shows here.</p>
            <div className="rs-fresh">
              {fresh.map(f => (
                <div key={f.id} className="bc-card rs-fresh-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span className="bc-chip bc-chip-green">Offer</span>
                    <span className="bc-muted" style={{ fontSize: 13 }}>
                      {new Date(f.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}
                    </span>
                  </div>
                  <div style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 24, letterSpacing: '-0.02em', marginTop: 14, lineHeight: 1.1 }}>{f.company}</div>
                  {f.role && <div style={{ color: 'var(--brand)', fontWeight: 700, fontSize: 15, marginTop: 4 }}>{f.role}</div>}
                  <div className="bc-muted" style={{ fontSize: 14, marginTop: 10 }}>{f.name}</div>
                  {f.quote && <p style={{ fontSize: 15, lineHeight: 1.6, marginTop: 12 }}>&ldquo;{f.quote}&rdquo;</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FINAL */}
      <section className="bc-final">
        <div className="bc-wrap">
          <h2 className="bc-final-h">Your name goes <span>up here next.</span></h2>
          <p style={{ fontSize: 18, lineHeight: 1.6, opacity: 0.85, maxWidth: 560, marginTop: 20 }}>
            Tell us where you are and the role you want. On a free 15-minute call, we&apos;ll give you a plan you can start
            this week, whether or not you join a cohort.
          </p>
          <div className="bc-cta-row">
            <button className="bc-btn bc-btn-white bc-btn-lg" onClick={() => talk('final')}>Book a free call →</button>
            <Link href="/cohort" className="bc-btn bc-btn-ghost bc-btn-lg">See the Placement Cohort</Link>
          </div>
          <p style={{ fontSize: 14, opacity: 0.75, marginTop: 18 }}>
            Not ready to talk? <Link href="/resources/resume-roast" style={{ fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3 }}>Get a free resume review</Link> first.
          </p>
        </div>
      </section>

      <BrandFooter />

      <div className="bc-mbar">
        <button className="bc-btn bc-btn-primary" style={{ flex: 1 }} onClick={() => talk('mobile_bar')}>Book a free call</button>
        <Link href="/cohort" className="bc-btn bc-btn-outline">Cohort</Link>
      </div>
    </main>
  )
}

function ResultCard({ r }: { r: StudentResult }) {
  const badge = r.badge
    ? r.badge.toLowerCase().replace(/^\w/, c => c.toUpperCase())
    : r.daysToOffer ? `Offer in ${r.daysToOffer} days` : 'Placed'
  return (
    <article className="rs-card">
      <div className="rs-card-top">
        {r.photo
          ? <Image src={r.photo} alt={r.name} width={64} height={64} className="rs-av" />
          : <span className="rs-av rs-av-i">{initials(r.name)}</span>}
        <span className="bc-chip bc-chip-green">✓ {badge}</span>
      </div>
      <h3 className="rs-name">{r.name}</h3>
      {(r.college || r.location) && (
        <div className="bc-muted" style={{ fontSize: 14 }}>{[r.college, r.location].filter(Boolean).join(' · ')}</div>
      )}
      <div className="rs-co">
        <div className="rs-company">{r.company}</div>
        {r.role && <div className="rs-role">{r.role}</div>}
        {r.alsoOffers && <div className="bc-muted" style={{ fontSize: 13.5, marginTop: 4 }}>Also offered: {r.alsoOffers}</div>}
      </div>
      {r.quote
        ? <blockquote className="rs-quote">&ldquo;{r.quote}&rdquo;</blockquote>
        : r.story && <p className="rs-story">{r.story}</p>}
      {r.linkedin && (
        <a href={r.linkedin} target="_blank" rel="noopener noreferrer" className="rs-verify">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zm1.78 13.02H3.56V9h3.56v11.45z" /></svg>
          Verify on LinkedIn
        </a>
      )}
    </article>
  )
}

const CSS = `
  .rs-hero .bc-h1 { font-size:clamp(46px, 6vw, 84px); }
  .rs-hero { display:grid; grid-template-columns:minmax(0, 1.2fr) minmax(0, 0.8fr); gap:56px; align-items:center; }
  @media (max-width:940px) { .rs-hero { grid-template-columns:1fr; gap:36px; } }

  .rs-stack { display:flex; flex-direction:column; gap:12px; }
  .rs-offer { display:flex; align-items:center; gap:14px; background:var(--card); border:1px solid var(--line); border-radius:20px; padding:14px 16px; box-shadow:0 20px 44px -28px rgba(18,18,18,0.35); }
  .rs-offer-0 { transform:rotate(-1.2deg); }
  .rs-offer-1 { transform:translateX(22px) rotate(0.8deg); }
  .rs-offer-2 { transform:rotate(-0.4deg); }
  @media (max-width:940px) { .rs-offer { transform:none !important; } .rs-stack { max-width:480px; } }
  .rs-offer-av { width:52px; height:52px; border-radius:50%; object-fit:cover; object-position:center 22%; flex-shrink:0; }
  .rs-offer-name { font-family:var(--display); font-weight:800; font-size:18px; letter-spacing:-0.02em; }
  .rs-offer-chip { margin-left:auto; flex-shrink:0; }

  .rs-filter-head { display:flex; justify-content:space-between; align-items:baseline; gap:12px; flex-wrap:wrap; }
  .rs-chips { display:flex; gap:8px; overflow-x:auto; padding:18px 0 6px; scrollbar-width:none; }
  .rs-chips::-webkit-scrollbar { display:none; }
  .rs-chips button { flex-shrink:0; display:inline-flex; align-items:center; gap:8px; padding:10px 16px; border-radius:100px; border:1.5px solid var(--line); background:var(--card);
    font:inherit; font-size:15px; font-weight:700; color:var(--ink); cursor:pointer; transition:border-color .15s, background .15s; }
  .rs-chips button:hover { border-color:var(--ink); }
  .rs-chips button span { font-size:12.5px; padding:1px 8px; border-radius:100px; background:var(--tint); color:var(--ink2); }
  .rs-chips button.on { background:var(--ink); border-color:var(--ink); color:#fff; }
  .rs-chips button.on span { background:rgba(255,255,255,0.18); color:#fff; }

  .rs-match { display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-top:14px; padding:16px 18px; border-radius:18px; background:var(--brand-soft); animation:rs-in .3s ease; }
  .rs-match p { font-size:15.5px; line-height:1.5; max-width:640px; color:var(--brand-dark); }
  @keyframes rs-in { from { opacity:0; transform:translateY(-4px) } to { opacity:1; transform:none } }

  .rs-wall { columns:3 300px; column-gap:16px; margin-top:24px; }
  .rs-card { break-inside:avoid; display:flex; flex-direction:column; width:100%; margin-bottom:16px; background:var(--card); border:1px solid var(--line); border-radius:22px; padding:22px;
    text-align:left; transition:border-color .2s, box-shadow .2s, transform .2s; animation:rs-in .35s ease; }
  .rs-card:hover { border-color:#CFC7B6; box-shadow:0 18px 40px -26px rgba(18,18,18,0.35); transform:translateY(-2px); }
  .rs-card-top { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
  .rs-av { width:64px; height:64px; border-radius:50%; object-fit:cover; object-position:center 22%; background:var(--tint); }
  .rs-av-i { display:flex; align-items:center; justify-content:center; font-family:var(--display); font-weight:800; font-size:22px; color:var(--brand-dark); background:var(--brand-soft); }
  .rs-name { font-family:var(--display); font-weight:800; font-size:24px; letter-spacing:-0.03em; margin-top:14px; line-height:1.1; }
  .rs-co { margin-top:14px; padding-top:14px; border-top:1px solid var(--line); }
  .rs-company { font-family:var(--display); font-weight:800; font-size:19px; letter-spacing:-0.02em; line-height:1.15; }
  .rs-role { font-weight:600; font-size:15px; color:var(--brand-dark); margin-top:3px; }
  .rs-quote { font-size:15.5px; line-height:1.6; margin-top:14px; padding-left:14px; border-left:3px solid var(--mark); color:var(--ink); }
  .rs-story { font-size:15px; line-height:1.55; margin-top:14px; color:var(--ink2); }
  .rs-verify { display:inline-flex; align-items:center; gap:7px; margin-top:16px; font-size:13.5px; font-weight:700; color:#0A66C2 !important; }
  .rs-verify:hover { text-decoration:underline; text-underline-offset:3px; }
  .rs-next { align-items:center; justify-content:center; text-align:center; gap:10px; min-height:260px; border:2px dashed #C9D4FF; background:#F6F8FF; cursor:pointer; font:inherit; color:inherit; }
  .rs-next-plus { width:60px; height:60px; border-radius:50%; background:var(--brand); color:#fff; display:flex; align-items:center; justify-content:center; font-size:30px; font-weight:700; margin-bottom:4px; }
  @media (prefers-reduced-motion:reduce) { .rs-card, .rs-match { animation:none; } }

  .rs-play { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; margin-top:36px; }
  @media (max-width:940px) { .rs-play { grid-template-columns:1fr 1fr; } }
  @media (max-width:520px) { .rs-play { grid-template-columns:1fr; } }
  .rs-play-item { padding:22px; }
  .rs-play-n { font-family:var(--mono); font-size:13px; font-weight:600; color:var(--brand); background:var(--brand-soft); padding:4px 9px; border-radius:8px; }

  .rs-fresh { display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:14px; margin-top:32px; }
  .rs-fresh-item { padding:20px; }
`
