'use client'

import { FaceProof } from '@/app/components/ProofKit'
import { UnlockMeter } from '@/app/components/UnlockMeter'
import { BrandStyles } from '@/app/components/brand'
import { refreshResourceAccess } from '@/lib/resourceAccess'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import UnlockPopup from '../../components/UnlockPopup'
import { INTERNSHIP_TEMPLATES } from './internshipTemplates'
import { JOB_TEMPLATES } from './jobTemplates'
import type { Template } from './types'

type PackKind = 'internship' | 'jobs'

const PACKS: Record<PackKind, { tab: string; href: string; name: string; label: string; lead: string; templates: Template[]; guide: { title: string; desc: string; href: string } }> = {
  internship: {
    tab: 'Internships',
    href: '/resources/cold-email-pack',
    name: 'Cold Email Pack',
    label: 'Free resource · Cold emails',
    lead: '50 templates students use to get replies from HRs, founders and hiring managers, off campus. Copy, fill the brackets, send.',
    templates: INTERNSHIP_TEMPLATES,
    guide: { title: 'The Full Cold Email Method', desc: "Subject lines, timing, follow-ups, and how to find any HR's email with Apollo.io.", href: '/guides/cold-email-to-hr-for-internship' },
  },
  jobs: {
    tab: 'Full-time jobs',
    href: '/resources/cold-email-pack/jobs',
    name: 'Cold Email Pack for Jobs',
    label: 'Free resource · Cold emails for jobs',
    lead: '50 templates for full-time roles: recruiters, hiring managers, founders, referrals and interview follow-ups. Copy, fill the brackets, send.',
    templates: JOB_TEMPLATES,
    guide: { title: 'How to Get an Off-Campus Placement', desc: 'The step-by-step method for landing a full-time job without campus placements.', href: '/guides/how-to-get-off-campus-placement' },
  },
}

const CATEGORY_COLORS: Record<string, { bg: string; border: string; color: string }> = {
  'HR & Talent Acquisition': { bg: '#DCE4FF', border: '#A9BCFF', color: '#2B50E8' },
  'HR & Recruiters':         { bg: '#DCE4FF', border: '#A9BCFF', color: '#2B50E8' },
  'Hiring Managers':         { bg: '#FFE2D1', border: '#F5B48F', color: '#C2410C' },
  'Founders & Leadership':   { bg: '#E8E2FF', border: '#C9BDFF', color: '#1D3AB5' },
  'Alumni & Network':        { bg: '#DDF3E6', border: '#9FD9BC', color: '#0F7A55' },
  'Alumni & Referrals':      { bg: '#DDF3E6', border: '#9FD9BC', color: '#0F7A55' },
  'Domain Specific':         { bg: '#FEF3C7', border: '#F5C66B', color: '#B45309' },
  'Follow-Ups':              { bg: '#FFE2D1', border: '#F5B48F', color: '#C2410C' },
  'Subject Lines':           { bg: '#DCE4FF', border: '#A9BCFF', color: '#2B50E8' },
}

function buildCopyText(t: Template) {
  if (t.isSubjectLine) return `Subject Line Formula #${t.id}:\n${t.body}`
  let out = `Template ${String(t.id).padStart(2, '0')} — ${t.category}\n`
  if (t.subject) out += `Subject: ${t.subject}\n\n`
  out += t.body
  return out
}

export default function ColdEmailPack({ kind }: { kind: PackKind }) {
  const pack = PACKS[kind]
  const TEMPLATES = pack.templates
  const CATEGORY_ORDER = [...new Set(TEMPLATES.map(t => t.category))]
  const FILTERS = ['All', ...CATEGORY_ORDER]
  const total = TEMPLATES.length

  const [activeFilter, setActiveFilter]   = useState('All')
  const [copiedId, setCopiedId]           = useState<string | null>(null)
  const [copiedAll, setCopiedAll]         = useState(false)
  const [emailUnlocked, setEmailUnlocked] = useState(false)
  const [fullyUnlocked, setFullyUnlocked] = useState(false)
  const [showPopup, setShowPopup]         = useState(false)

  useEffect(() => {
    const emailUnlockedVal = localStorage.getItem('coldEmailPackEmailUnlocked') === 'true'
    const fullyUnlockedVal = localStorage.getItem('resourcePackUnlocked') === 'true'
    setEmailUnlocked(emailUnlockedVal)
    setFullyUnlocked(fullyUnlockedVal)

    refreshResourceAccess().then(r => {
      if (!r) return
      setFullyUnlocked(r.full)
      if (r.signedIn) { localStorage.setItem('coldEmailPackEmailUnlocked', 'true'); setEmailUnlocked(true) }
    })
  }, [])

  const visibleCount = fullyUnlocked ? Infinity : emailUnlocked ? 4 : 2

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const copyAll = () => {
    if (!fullyUnlocked) { setShowPopup(true); return }
    const allText = TEMPLATES.map(buildCopyText).join('\n\n' + '─'.repeat(60) + '\n\n')
    navigator.clipboard.writeText(allText).catch(() => {})
    setCopiedAll(true)
    setTimeout(() => setCopiedAll(false), 2000)
  }

  const visibleTemplates = activeFilter === 'All'
    ? TEMPLATES
    : TEMPLATES.filter(t => t.category === activeFilter)

  return (
    <main className="bc" style={{ minHeight: '100vh', fontFamily: 'var(--body)' }}>
      <BrandStyles />
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        a{text-decoration:none;color:inherit}
        .pack-tabs{display:inline-flex;gap:4px;padding:4px;margin-bottom:22px;border-radius:100px;background:var(--tint);border:1px solid var(--line)}
        .pack-tab{padding:9px 20px;border-radius:100px;font-size:14px;font-weight:700;color:var(--ink2);white-space:nowrap}
        .pack-tab:hover{color:var(--ink)}
        .pack-tab.active{background:var(--ink);color:#fff}
        .filter-scroll::-webkit-scrollbar{display:none}
        .template-card{background:#FFFFFF;border:1px solid var(--line);border-radius:16px;padding:24px;transition:border-color 0.2s,box-shadow 0.2s}
        .template-card:hover{border-color:#A9BCFF;box-shadow:0 8px 32px rgba(18,18,18,0.1)}
        .copy-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid var(--line);background:var(--tint);color:var(--ink2);font-size:12px;font-weight:600;cursor:pointer;transition:all 0.15s;font-family:var(--body)}
        .copy-btn:hover{background:var(--brand-soft);border-color:#A9BCFF;color:var(--brand)}
        .copy-btn.copied{background:var(--green-soft);border-color:#9FD9BC;color:var(--green)}
        .filter-pill{padding:8px 16px;border-radius:100px;border:1px solid var(--line);background:transparent;color:var(--ink2);font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;transition:all 0.15s;font-family:var(--body)}
        .filter-pill:hover{border-color:var(--line);color:var(--ink)}
        .filter-pill.active{background:var(--brand-soft);border-color:#A9BCFF;color:var(--brand)}
        .code-block{background:var(--tint);border-radius:10px;padding:16px 18px;font-family:'Courier New',Courier,monospace;font-size:13px;line-height:1.75;color:var(--ink);white-space:pre-wrap;word-break:break-word;margin-top:14px;border:1px solid var(--line);transition:filter 0.5s ease}
        .code-block.blurred{filter:blur(4px);user-select:none;pointer-events:none}
        .section-divider{display:flex;align-items:center;gap:16px;margin:40px 0 28px}
        .section-divider-line{flex:1;height:1px;background:var(--tint)}
        .lock-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;border-radius:10px}
        .unlock-banner{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;background:var(--brand-soft);border:1px solid #A9BCFF;border-radius:10px;padding:10px 16px;margin-bottom:16px}
        .unlock-banner-btn{padding:5px 14px;border-radius:100px;background:var(--brand-soft);border:1px solid #A9BCFF;color:var(--brand);font-size:12px;font-weight:700;cursor:pointer;font-family:var(--body);flex-shrink:0}
        .unlock-banner-btn:hover{background:var(--brand-soft)}
        @media(max-width:640px){
          .top-bar-title{display:none}
          .stat-pills{flex-wrap:wrap}
        }
      `}</style>

      <UnlockPopup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        onEmailUnlock={() => setEmailUnlocked(true)}
        resourceName={pack.name}
        localStorageKey="coldEmailPack"
        showEmailOption={true}
        emailAlreadySubmitted={emailUnlocked}
      />

      {/* STICKY TOP BAR */}
      <div style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(251,248,241,0.94)', backdropFilter: 'blur(16px)', borderBottom: '1px solid var(--line)', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <a href="/" className="bc-logo" style={{ flexShrink: 0 }}><span className="bc-logo-mark">B</span>Beyond Campus</a>
        <span className="top-bar-title" style={{ fontSize: 13, fontWeight: 600, color: '#57534B', textAlign: 'center' }}>{pack.name} · {total} templates</span>
        <button
          onClick={copyAll}
          style={{ flexShrink: 0, padding: '8px 16px', borderRadius: 8, border: `1px solid ${copiedAll ? '#DDF3E6' : '#DCE4FF'}`, background: copiedAll ? '#DDF3E6' : '#DCE4FF', color: copiedAll ? '#0F7A55' : '#2B50E8', fontSize: 13, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s', fontFamily: "var(--body)", whiteSpace: 'nowrap' }}
        >
          {copiedAll ? 'Copied ✓' : fullyUnlocked ? `Copy All ${total}` : 'Unlock to Copy All'}
        </button>
      </div>

      {/* HERO */}
      <section style={{ padding: '64px 20px 48px', textAlign: 'center', maxWidth: 780, margin: '0 auto' }}>
        <div className="bc-label" style={{ justifyContent: 'center' }}><span className="bc-live" aria-hidden />{pack.label}</div>
        <h1 className="bc-h1" style={{ fontSize: 'clamp(42px,6.4vw,80px)' }}>Cold emails that <span className="bc-mark">get opened.</span></h1>
        <p className="bc-lead" style={{ margin: '0 auto 22px' }}>
          {pack.lead}
        </p>
        <nav className="pack-tabs" aria-label="Choose a template pack">
          {(Object.keys(PACKS) as PackKind[]).map(k => (
            <Link key={k} href={PACKS[k].href} className={`pack-tab${k === kind ? ' active' : ''}`} aria-current={k === kind ? 'page' : undefined}>{PACKS[k].tab}</Link>
          ))}
        </nav>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 30 }}>
          {[`${total} templates`, `${CATEGORY_ORDER.length} categories`, 'Copy-paste ready'].map(l => <span key={l} className="bc-chip bc-chip-blue">{l}</span>)}
        </div>
        <UnlockMeter
          unlocked={fullyUnlocked ? TEMPLATES.length : CATEGORY_ORDER.reduce((n, c) => n + Math.min(visibleCount, TEMPLATES.filter(t => t.category === c).length), 0)}
          total={TEMPLATES.length}
          noun="templates"
          emailStep={emailUnlocked ? undefined : CATEGORY_ORDER.reduce((n, c) => n + Math.max(0, Math.min(4, TEMPLATES.filter(t => t.category === c).length) - 2), 0)}
          onEmail={() => setShowPopup(true)}
          onPack={() => setShowPopup(true)}
          paid={fullyUnlocked}
        />
        <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center' }}><FaceProof compact /></div>
      </section>

      {/* STICKY FILTER BAR */}
      <div style={{ position: 'sticky', top: 52, zIndex: 90, background: 'rgba(251,248,241,0.94)', backdropFilter: 'blur(16px)', borderBottom: '1px solid var(--line)', padding: '0 24px' }}>
        <div className="filter-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '12px 0', WebkitOverflowScrolling: 'touch' }}>
          {FILTERS.map(f => (
            <button key={f} className={`filter-pill${activeFilter === f ? ' active' : ''}`} onClick={() => setActiveFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '40px 24px 80px' }}>
        {visibleTemplates.length > 0 && (() => {
          const groups: Record<string, Template[]> = {}
          visibleTemplates.forEach(t => {
            if (!groups[t.category]) groups[t.category] = []
            groups[t.category].push(t)
          })

          return Object.entries(groups).map(([cat, items]) => {
            const catColor = CATEGORY_COLORS[cat] ?? CATEGORY_COLORS['HR & Talent Acquisition']
            const shown = visibleCount === Infinity ? items.length : Math.min(visibleCount, items.length)
            const locked = items.length - shown

            return (
              <div key={cat}>
                {activeFilter === 'All' && (
                  <div className="section-divider">
                    <div className="section-divider-line" />
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: catColor.color, whiteSpace: 'nowrap' }}>{cat}</span>
                    <div className="section-divider-line" />
                  </div>
                )}
                {locked > 0 && (
                  <div className="unlock-banner">
                    {emailUnlocked ? (
                      <>
                        <span style={{ fontSize: 13, color: '#2B50E8', fontWeight: 600 }}>
                          Showing {shown} of {items.length} · Unlock all {total} for ₹299
                        </span>
                        <button className="unlock-banner-btn" onClick={() => setShowPopup(true)}>Unlock All →</button>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: 13, color: '#2B50E8', fontWeight: 600 }}>
                          🔒 Showing {shown} of {items.length} · Enter email to unlock {Math.min(4, items.length) - shown} more free
                        </span>
                        <button className="unlock-banner-btn" onClick={() => setShowPopup(true)}>Unlock Free →</button>
                      </>
                    )}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {items.map((t, idx) => {
                    const isLocked = visibleCount !== Infinity && idx >= visibleCount
                    const copyId = `template-${t.id}`
                    const wasCopied = copiedId === copyId
                    const copyText = buildCopyText(t)

                    return (
                      <div key={t.id} className="template-card">
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#8A8478', fontVariantNumeric: 'tabular-nums', flexShrink: 0, marginTop: 2 }}>
                            {String(t.id).padStart(2, '0')}
                          </span>
                          <div style={{ flex: 1 }}>
                            {!t.isSubjectLine && (
                              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: t.subject ? 10 : 0 }}>
                                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 100, background: catColor.bg, border: `1px solid ${catColor.border}`, color: catColor.color }}>
                                  {t.category}
                                </span>
                                {t.label && <span style={{ fontSize: 12.5, fontWeight: 600, color: '#57534B' }}>{t.label}</span>}
                              </div>
                            )}
                            {t.isSubjectLine && (
                              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 100, background: catColor.bg, border: `1px solid ${catColor.border}`, color: catColor.color }}>
                                Subject Line Formula
                              </span>
                            )}
                          </div>
                          {!isLocked && (
                            <button className={`copy-btn${wasCopied ? ' copied' : ''}`} onClick={() => copy(copyText, copyId)}>
                              {wasCopied ? 'Copied ✓' : 'Copy'}
                            </button>
                          )}
                        </div>

                        {t.subject && (
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#B45309', marginTop: 12, marginLeft: 28, lineHeight: 1.5 }}>
                            Subject: {t.subject}
                          </div>
                        )}

                        <div style={{ position: 'relative' }}>
                          {t.isSubjectLine ? (
                            <div style={{ marginTop: 14, marginLeft: 28 }}>
                              <div className={`code-block${isLocked ? ' blurred' : ''}`} style={{ fontSize: 14, fontFamily: "'Courier New',Courier,monospace" }}>
                                {t.body}
                              </div>
                            </div>
                          ) : (
                            <div className={`code-block${isLocked ? ' blurred' : ''}`} style={{ marginLeft: 0, marginTop: t.subject ? 10 : 14 }}>
                              {t.body}
                            </div>
                          )}
                          {isLocked && (
                            <div className="lock-overlay" onClick={() => setShowPopup(true)}>
                              <span style={{ fontSize: 22 }}>🔒</span>
                              <span style={{ fontSize: 13, fontWeight: 600, color: '#121212', textAlign: 'center' }}>
                                {emailUnlocked ? `Unlock all ${total} for ₹299` : 'Enter email to unlock 2 more free'}
                              </span>
                              <button
                                style={{ padding: '6px 18px', borderRadius: 100, background: '#DCE4FF', border: '1px solid #A9BCFF', color: '#2B50E8', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: "var(--body)" }}
                                onClick={e => { e.stopPropagation(); setShowPopup(true) }}
                              >
                                {emailUnlocked ? 'Unlock All →' : 'Get Access →'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })
        })()}

        {/* LinkedIn Scripts crosslink */}
        <div style={{ marginTop: 56, padding: 24, background: 'linear-gradient(135deg,var(--brand-soft),var(--brand-soft))', border: '1px solid #A9BCFF', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#2B50E8', textTransform: 'uppercase', marginBottom: 8 }}>Also Available</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#121212', marginBottom: 4 }}>20 LinkedIn DM Scripts</div>
            <div style={{ fontSize: 14, color: '#57534B' }}>Message templates for HRs, founders, alumni, and more.</div>
          </div>
          <a href="/resources/linkedin-scripts" style={{ padding: '12px 22px', borderRadius: 12, background: '#DCE4FF', border: '1px solid #A9BCFF', color: '#2B50E8', fontWeight: 700, fontSize: 14, textDecoration: 'none', flexShrink: 0, whiteSpace: 'nowrap' }}>
            View Scripts →
          </a>
        </div>

        {/* Cold email guide crosslink */}
        <div style={{ marginTop: 20, padding: 24, background: 'linear-gradient(135deg,var(--lilac),var(--lilac))', border: '1px solid #C9BDFF', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#1D3AB5', textTransform: 'uppercase', marginBottom: 8 }}>Free Guide</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#121212', marginBottom: 4 }}>{pack.guide.title}</div>
            <div style={{ fontSize: 14, color: '#57534B' }}>{pack.guide.desc}</div>
          </div>
          <Link href={pack.guide.href} style={{ padding: '12px 22px', borderRadius: 12, background: '#E8E2FF', border: '1px solid #C9BDFF', color: '#1D3AB5', fontWeight: 700, fontSize: 14, textDecoration: 'none', flexShrink: 0, whiteSpace: 'nowrap' }}>
            Read the Guide →
          </Link>
        </div>
      </div>

      {/* Next step — the tool that pairs with these templates. Also the strongest
          internal link into /read-receipts: same topic, same moment in the job hunt. */}
      <section style={{ borderTop: '1px solid var(--line)', padding: '48px 24px 0' }}>
        <div style={{ maxWidth: 600, margin: '0 auto', background: '#DCE4FF', border: '1px solid #A9BCFF', borderRadius: 18, padding: '26px 28px' }}>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#121212', marginBottom: 8 }}>📬 Sent it. Now did they read it?</div>
          <p style={{ fontSize: 14.5, color: '#57534B', lineHeight: 1.75, marginBottom: 18 }}>
            Our free <strong style={{ color: '#121212' }}>email tracker</strong> shows the exact moment a recruiter opens your cold email, and how many times they came back to it. No Chrome extension, works with your own Gmail. Knowing they opened it three times changes how you follow up.
          </p>
          <a href="/read-receipts" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 22px', borderRadius: 100, border: '1.5px solid #A9BCFF', color: '#2B50E8', fontWeight: 700, fontSize: 14 }}>
            Track my emails free →
          </a>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section style={{ borderTop: '1px solid var(--line)', padding: '64px 24px 80px', textAlign: 'center' }}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', padding: '4px 14px', background: '#DCE4FF', border: '1px solid #A9BCFF', borderRadius: 100, fontSize: 11, fontWeight: 700, letterSpacing: 1.5, color: '#2B50E8', textTransform: 'uppercase', marginBottom: 20 }}>
            Go Further
          </div>
          <h2 style={{ fontSize: 'clamp(24px,4vw,38px)', fontWeight: 800, letterSpacing: -1, lineHeight: 1.1, marginBottom: 16 }}>
            Templates get you started.<br />Strategy gets you placed.
          </h2>
          <p style={{ fontSize: 16, color: '#57534B', lineHeight: 1.8, marginBottom: 36 }}>
            The Cold Email Pack is the tool. The Beyond Campus cohort is the system — personalized strategy, mentor support, and warm introductions.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/cohort" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 28px', borderRadius: 100, background: '#2B50E8', color: 'white', fontWeight: 700, fontSize: 15, boxShadow: '0 0 32px rgba(18,18,18,0.1)', transition: 'all 0.2s' }}>
              Join the Cohort →
            </a>
            <a href="/book" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 28px', borderRadius: 100, background: 'transparent', border: '1.5px solid var(--line)', color: '#121212', fontWeight: 600, fontSize: 15, transition: 'all 0.2s' }}>
              Book a Session · ₹549
            </a>
          </div>
        </div>
      </section>
      {!fullyUnlocked && (
        <div className="bc-mbar">
          <button className="bc-btn bc-btn-primary" style={{ flex: 1 }} onClick={() => setShowPopup(true)}>Unlock everything · ₹299</button>
        </div>
      )}
    </main>
  )
}
