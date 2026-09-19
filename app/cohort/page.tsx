'use client'

import { useState, useEffect, useRef } from 'react'
import LeadCapturePopup from '@/app/components/LeadCapturePopup'
import { NoiseOverlay } from '@/app/components/SiteChrome'
import { FAQS } from './faqs'
import { ENROLL_FORM_URL } from '@/lib/enroll'

const TESTIMONIALS = [
  {
    name: 'Sowmya Bhaskaran',
    role: 'MBA - Business Analytics, Golden Gate University',
    img: '',
    text: "I've had an incredible experience with Cohort 1. The level of genuine support, guidance, and encouragement provided throughout the journey is truly rare to find. Thank you for sharing such valuable resources and creating such a supportive learning environment. Wishing you and the entire team all the very best!!",
  },
  {
    name: 'Ayush Shukla',
    role: 'International Trade & Investment, IAC | DU26',
    img: 'https://media.licdn.com/dms/image/v2/D5603AQHDTU70u0TiMQ/profile-displayphoto-scale_100_100/B56ZtrmV.CIcAg-/0/1767036773813',
    text: "Have been in touch with Anirudh for the past 5 months, and the way he hypes me up is just awesome. He has more confidence in me than I have on myself. I highly recommend everyone to go ahead and register for the next cohort. Best of luck Anirudh and Everyone!!",
  },
  {
    name: 'Ayushi Kacholiya',
    role: 'Cohort 1 Alumna',
    img: 'https://media.licdn.com/dms/image/v2/D5603AQFimaxueYJ6Jw/profile-displayphoto-scale_100_100/B56Z4OGHHBIkAc-/0/1778352944209',
    text: "Highly recommend joining the cohort. Sanya and Anirudh's one on one sessions have not just built confidence — their guidance has helped in leaving no doors unopened. They've helped in identifying problems in depth and corrected them through the right resources. Priceless guidance! 🙌",
  },
  {
    name: 'Aman Sharma',
    role: 'B.Com (H), PGDAV Delhi University',
    img: 'https://media.licdn.com/dms/image/v2/D5603AQG09ryi4vWwlg/profile-displayphoto-shrink_100_100/profile-displayphoto-shrink_100_100/0/1714215007950',
    text: "Anirudh and Sanya bring a wealth of experience and provide incredibly practical advice throughout the process. Would highly recommend this to anyone looking to land off-campus internships or full-time opportunities.",
  },
  {
    name: 'Reesa Kaur',
    role: 'PepsiCo | Ex-adidas, Economic Times',
    img: 'https://media.licdn.com/dms/image/v2/D5603AQEhrK_zF18Rsw/profile-displayphoto-scale_100_100/B56Z6LvOPmKwAc-/0/1780460873476',
    text: "Had an amazing experience with Cohort 1. The depth of guidance here is genuinely hard to find elsewhere. Wishing you all the very best!",
  },
  {
    name: 'Adya Pandey',
    role: 'LSR | Economics Hons | McKinsey Forward',
    img: 'https://media.licdn.com/dms/image/v2/D5603AQEEubUS3_Cb3g/profile-displayphoto-scale_100_100/B56Znso5VyJkAc-/0/1760611770938',
    text: "6 months back, texting Anirudh to just rant about placements and stuff — and here he is with a crazy helpful cohort. Do join guys. All the best! :)",
  },
  {
    name: 'Vanshika Khetan',
    role: 'Blume Ventures | Ex-KPMG, Adani',
    img: 'https://media.licdn.com/dms/image/v2/D5603AQE94XfaI4DJQg/profile-displayphoto-scale_100_100/B56Zy5weqyJQAg-/0/1772643021213',
    text: "Can't ask for a better mentor!! Best hypeman out there :) Do join the cohort guys!",
  },
  {
    name: 'Karthik R H',
    role: 'Student, Podar International School',
    img: '',
    text: "Incredible Cohort 💯 Definitely a worthwhile investment. I have known Anirudh bhaiya for months — he is always on the tips of his toes to help out people. 100% recommend. #BeyondCampus",
  },
]

const INCLUSIONS = [
  { icon: '📅', t: '8 Weekly Live Sessions', d: 'Direct mentor access every week — no pre-recorded lectures' },
  { icon: '📧', t: '50+ Cold Email Templates', d: 'Proven across consulting, finance, Founder\'s Office, and BD' },
  { icon: '💼', t: 'Resume Rewrite', d: 'ATS-optimized for business roles, reviewed by a human' },
  { icon: '🔗', t: 'LinkedIn DM Scripts', d: 'Word-for-word messages for HRs, founders, and alumni' },
  { icon: '🎯', t: 'Personalized Company List', d: '30-50 companies built around your background and city' },
  { icon: '👥', t: 'Private WhatsApp Community', d: 'Students, alumni, and mentors in one active group' },
  { icon: '📱', t: 'Direct WhatsApp Support', d: 'Reach your mentor between sessions — no waiting' },
  { icon: '🔄', t: 'Lifetime Resource Access', d: 'All templates and guides, updated regularly' },
  { icon: '🤝', t: 'Warm Introductions', d: 'Direct intros to people at your target companies' },
]

export default function CohortPage() {
  const [scrollY, setScrollY] = useState(0)
  const [showSticky, setShowSticky] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [popupOpen, setPopupOpen] = useState(false)
  const heroRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => {
      setScrollY(window.scrollY)
      const heroBottom = heroRef.current ? heroRef.current.getBoundingClientRect().bottom : 0
      setShowSticky(heroBottom < 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <main style={{ background: '#0B0B0F', color: '#fff', fontFamily: 'var(--sans)', minHeight: '100vh', overflowX: 'hidden' }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%{background-position:-400% center}100%{background-position:400% center}}
        @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,0.5)}70%{box-shadow:0 0 0 6px rgba(34,197,94,0)}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes slideUp{from{opacity:0;transform:translateY(100%)}to{opacity:1;transform:translateY(0)}}
        .grad{background:linear-gradient(135deg,#4F7CFF,#7B61FF,#00D2FF);background-size:300% auto;-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:shimmer 5s linear infinite}
        .btn-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:16px 36px;border-radius:100px;background:linear-gradient(135deg,#4F7CFF,#7B61FF);color:white;font-weight:800;font-size:16px;cursor:pointer;border:none;font-family:var(--sans);box-shadow:0 0 40px rgba(79,124,255,0.4);transition:all 0.25s;text-decoration:none}
        .btn-primary:hover{transform:translateY(-2px);box-shadow:0 0 56px rgba(79,124,255,0.55)}
        .btn-primary:disabled{opacity:0.6;cursor:not-allowed;transform:none}
        .btn-outline{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:15px 32px;border-radius:100px;background:transparent;color:rgba(255,255,255,0.8);font-weight:600;font-size:15px;cursor:pointer;border:1.5px solid rgba(255,255,255,0.18);font-family:var(--sans);transition:all 0.25s;text-decoration:none}
        .btn-outline:hover{background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.35);transform:translateY(-1px)}
        .inc-card{background:#111827;border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:20px;transition:all 0.3s}
        .inc-card:hover{border-color:rgba(79,124,255,0.35);transform:translateY(-3px)}
        .faq-item{background:#111827;border:1px solid rgba(255,255,255,0.07);border-radius:14px;overflow:hidden;transition:border-color 0.3s}
        .faq-item.open{border-color:rgba(79,124,255,0.3)}
        .faq-btn{width:100%;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;background:transparent;border:none;cursor:pointer;text-align:left;gap:14px;color:white;font-family:var(--sans);font-size:14px;font-weight:600;line-height:1.5}
        .faq-plus{font-size:20px;color:#4F7CFF;flex-shrink:0;transition:transform 0.3s}
        .faq-plus.open{transform:rotate(45deg)}
        .faq-body{overflow:hidden;transition:max-height 0.3s ease}
        .mobile-sticky{position:fixed;bottom:0;left:0;right:0;z-index:200;padding:12px 16px;background:rgba(11,11,15,0.97);backdrop-filter:blur(20px);border-top:1px solid rgba(255,255,255,0.07);animation:slideUp 0.3s ease;display:flex;gap:10px}
        .tcard{background:#111827;border:1px solid rgba(255,255,255,0.07);border-radius:18px;padding:24px;display:flex;flex-direction:column;gap:16px;transition:border-color 0.3s,transform 0.3s}
        .tcard:hover{border-color:rgba(79,124,255,0.3);transform:translateY(-3px)}
        .tscroll{display:flex;gap:16px;overflow-x:auto;padding-bottom:8px;scrollbar-width:none;-ms-overflow-style:none}
        .tscroll::-webkit-scrollbar{display:none}
        @media(min-width:769px){.mobile-sticky{display:none!important}.grid-3{grid-template-columns:repeat(3,1fr)!important}.tscroll{display:grid;grid-template-columns:repeat(2,1fr);overflow-x:visible}}
        @media(max-width:768px){.cta-row{flex-direction:column!important}.tcard{min-width:280px}}
      `}</style>

      <NoiseOverlay />

      {/* NAV */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: scrollY > 40 ? '13px 32px' : '18px 32px', background: scrollY > 40 ? 'rgba(11,11,15,0.92)' : 'transparent', backdropFilter: scrollY > 40 ? 'blur(20px)' : 'none', borderBottom: scrollY > 40 ? '1px solid rgba(255,255,255,0.06)' : 'none', transition: 'all 0.3s', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <a href="/" style={{ fontFamily: 'var(--serif)', fontSize: 20, letterSpacing: -0.5, color: 'white' }}>
          Beyond<span style={{ color: '#4F7CFF' }}>Campus</span>
        </a>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <a href="/book" style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>Book Session</a>
          <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ padding: '9px 22px', fontSize: 13 }}>
            Enroll Now
          </a>
        </div>
      </nav>

      {/* HERO */}
      <section ref={heroRef} style={{ minHeight: '88vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '120px 24px 80px', textAlign: 'center', position: 'relative', overflow: 'hidden', animation: 'fadeUp 0.7s ease both' }}>
        <div style={{ position: 'absolute', width: 800, height: 800, borderRadius: '50%', background: 'radial-gradient(circle,rgba(79,124,255,0.11),transparent 65%)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: 700 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.28)', borderRadius: 100, padding: '7px 16px', fontSize: 13, fontWeight: 700, color: '#4ade80', marginBottom: 26 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block', animation: 'pulse 2s ease-in-out infinite' }} />
            Enrollment Open · Placement Cohort
          </div>

          <h1 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(38px,6vw,66px)', lineHeight: 1.05, letterSpacing: -2, marginBottom: 20 }}>
            Get Placed in 8 Weeks.<br />
            <span className="grad">No Campus Required.</span>
          </h1>

          <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.52)', lineHeight: 1.8, maxWidth: 500, margin: '0 auto 32px' }}>
            Live sessions, proven outreach strategies, and direct mentor support — built for non-tech students going off-campus.
          </p>

          <div className="cta-row" style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 28 }}>
            <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ fontSize: 17, padding: '17px 40px' }}>
              Apply to Enroll →
            </a>
            <button onClick={() => setPopupOpen(true)} className="btn-outline">
              Talk to a Mentor First
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 20px', justifyContent: 'center' }}>
            {['300+ students placed', '50+ colleges', 'Results in 2 weeks'].map((item, i) => (
              <span key={item} style={{ fontSize: 12, color: 'rgba(255,255,255,0.33)', display: 'flex', alignItems: 'center', gap: 6 }}>
                {i > 0 && <span style={{ color: 'rgba(255,255,255,0.1)' }}>·</span>}{item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* WHAT'S INCLUDED */}
      <section style={{ padding: '72px 24px', background: 'rgba(255,255,255,0.013)' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: '#4F7CFF', display: 'block', marginBottom: 10 }}>WHAT'S INCLUDED</span>
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(24px,4vw,38px)', lineHeight: 1.15 }}>Everything you need to get placed</h2>
          </div>
          <div className="grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
            {INCLUSIONS.map((inc, i) => (
              <div key={i} className="inc-card">
                <div style={{ fontSize: 22, marginBottom: 10 }}>{inc.icon}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 5 }}>{inc.t}</div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>{inc.d}</div>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <a href="/program" style={{ fontSize: 13, color: '#4F7CFF', fontWeight: 600, textDecoration: 'none', borderBottom: '1px solid rgba(79,124,255,0.35)', paddingBottom: 2 }}>
              See the full 8-week curriculum →
            </a>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{ padding: '72px 24px' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: '#4F7CFF', display: 'block', marginBottom: 10 }}>WHAT COHORT 1 SAYS</span>
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(24px,4vw,38px)', lineHeight: 1.15 }}>Real words from real students</h2>
          </div>
          <div className="tscroll">
            {TESTIMONIALS.map((t, i) => {
              const initials = t.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
              const colors = ['#4F7CFF','#7B61FF','#00D2FF','#22c55e','#f59e0b','#ec4899','#14b8a6','#8b5cf6']
              const color = colors[i % colors.length]
              return (
                <div key={i} className="tcard">
                  <div style={{ fontSize: 20, color: '#4F7CFF', lineHeight: 1 }}>"</div>
                  <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.72)', lineHeight: 1.8, margin: 0, flex: 1 }}>{t.text}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                    {t.img ? (
                      <img src={t.img} alt={t.name} width={40} height={40} style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1.5px solid rgba(255,255,255,0.1)' }} />
                    ) : (
                      <div style={{ width: 40, height: 40, borderRadius: '50%', background: color + '22', border: `1.5px solid ${color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color, flexShrink: 0 }}>{initials}</div>
                    )}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'white' }}>{t.name}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>{t.role}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* WHAT YOU GET */}
      <section style={{ padding: '72px 24px', maxWidth: 560, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: '#4F7CFF', display: 'block', marginBottom: 10 }}>WHAT YOU GET</span>
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(24px,4vw,38px)', lineHeight: 1.15 }}>Everything in the cohort.</h2>
        </div>

        <div style={{ background: '#111827', border: '1.5px solid rgba(79,124,255,0.38)', borderRadius: 26, padding: '36px 32px', position: 'relative', boxShadow: '0 0 0 1px rgba(79,124,255,0.1),0 20px 72px rgba(79,124,255,0.16)' }}>
          <div style={{ position: 'absolute', top: -1, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(135deg,#4F7CFF,#7B61FF)', borderRadius: '0 0 10px 10px', padding: '5px 18px', fontSize: 10, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
            Placement Cohort
          </div>
          <div style={{ marginTop: 26 }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.28)', marginBottom: 26 }}>8 weeks · Lifetime access to every resource</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
              {['8 weekly live sessions', '50+ cold email templates', 'Resume rewrite by a mentor', 'LinkedIn DM scripts', 'Personalized company target list', 'Private WhatsApp community + direct support', 'Lifetime resource access', 'Warm introductions to target companies'].map((f, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>
                  <span style={{ color: '#4F7CFF', fontWeight: 700, flexShrink: 0 }}>✓</span>{f}
                </div>
              ))}
            </div>

            <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ width: '100%', padding: '17px', fontSize: 16 }}>
              Apply to Enroll →
            </a>
            <div style={{ textAlign: 'center', marginTop: 10, fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>Takes 2 minutes · We reply on WhatsApp within a day</div>
            <div style={{ textAlign: 'center', marginTop: 12, padding: '9px 14px', background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, fontSize: 12, color: '#6ee7b7', lineHeight: 1.6 }}>
              Took the ₹549 strategy call in the last 30 days? It&apos;s fully credited toward your cohort seat —
              just mention it in the form.
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', marginBottom: 10 }}>Not sure if this is right for you?</p>
          <button onClick={() => setPopupOpen(true)} className="btn-outline" style={{ fontSize: 13, padding: '11px 26px' }}>
            Talk to a Mentor First — it's free
          </button>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ padding: '72px 24px', background: 'rgba(255,255,255,0.013)' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 3, textTransform: 'uppercase', color: '#4F7CFF', display: 'block', marginBottom: 10 }}>FAQ</span>
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(22px,3.5vw,34px)', lineHeight: 1.2 }}>Common questions</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {FAQS.map((faq, i) => (
              <div key={i} className={`faq-item${openFaq === i ? ' open' : ''}`}>
                <button className="faq-btn" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span style={{ color: openFaq === i ? 'white' : 'rgba(255,255,255,0.78)' }}>{faq.q}</span>
                  <span className={`faq-plus${openFaq === i ? ' open' : ''}`}>+</span>
                </button>
                <div className="faq-body" style={{ maxHeight: openFaq === i ? 200 : 0 }}>
                  <div style={{ padding: '0 22px 20px', fontSize: 14, color: 'rgba(255,255,255,0.48)', lineHeight: 1.8 }}>{faq.a}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section style={{ padding: '88px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: 520, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(28px,5vw,46px)', lineHeight: 1.1, letterSpacing: -1.5, marginBottom: 16 }}>
            Your next offer is one<br />
            <span className="grad">strategy away.</span>
          </h2>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.4)', lineHeight: 1.8, marginBottom: 32 }}>
            Every week without a system is a week someone else is sending the cold email you didn't.
          </p>
          <div className="cta-row" style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ padding: '17px 40px', fontSize: 16 }}>
              Apply to Enroll →
            </a>
            <button onClick={() => setPopupOpen(true)} className="btn-outline" style={{ padding: '16px 32px', fontSize: 15 }}>
              Talk to a Mentor First
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '24px', textAlign: 'center', fontSize: 12, color: 'rgba(255,255,255,0.18)' }}>
        © {new Date().getFullYear()} Beyond Campus · <a href="/" style={{ color: 'rgba(255,255,255,0.28)' }}>beyond-campus.in</a>
      </div>

      {/* MOBILE STICKY */}
      {showSticky && (
        <div className="mobile-sticky">
          <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ flex: 1, padding: '13px', fontSize: 14 }}>
            Enroll Now
          </a>
          <button onClick={() => setPopupOpen(true)} className="btn-outline" style={{ flexShrink: 0, fontSize: 13, padding: '12px 18px', whiteSpace: 'nowrap' }}>
            Ask a Mentor
          </button>
        </div>
      )}

      <LeadCapturePopup isOpen={popupOpen} onClose={() => setPopupOpen(false)} preselectedCohort="Placement Cohort" />
    </main>
  )
}
