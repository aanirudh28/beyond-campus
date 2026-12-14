'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import LeadCapturePopup from '@/app/components/LeadCapturePopup'
import { BrandFaq, BrandFooter, BrandNav, BrandStyles, Label, useReveal } from '@/app/components/brand'
import { track } from '@/lib/analytics'
import { RESULTS } from '@/lib/results'
import { SESSION_TYPES } from '@/lib/sessions-shared'
import { FAQS } from './faqs'
import { ENROLL_FORM_URL } from '@/lib/enroll'

/*
  Placement Cohort sales page. Reader: a student who already knows roughly what Beyond Campus is
  and is deciding whether to apply. Order: what it is + who it's for → proof → is it for me
  (honest self-selection) → what exactly I get → what each week produces → people → how joining
  works (removes uncertainty) → objections → act. Primary action: the 2-minute enrolment form.
  Prices are deliberately not shown (see lib/enroll.ts).
*/

// What the student walks away with each week (curriculum ids come from SESSION_TYPES).
const WEEK_OUTCOMES: Record<string, string> = {
  resume: 'A resume rewritten for the roles you want, line by line.',
  profiles: 'LinkedIn and Naukri profiles recruiters can actually find.',
  outreach: 'Your first batch of cold emails and DMs, reviewed before they go out.',
  targeting: 'A list of 30 to 50 companies and the right people to contact at each.',
  guesstimate: 'Live guesstimate practice with feedback on your structure.',
  case: 'A live case interview with feedback, the way firms run them.',
  mock: 'A mock interview for a real interview call you have landed.',
  offer: 'Help comparing offers, negotiating and deciding what to accept.',
}

const INCLUDES = [
  { big: true, tone: 'blue', title: '8 weekly 1:1s', text: 'With your own mentor, live on video, at times that suit you. Plus group sessions with the cohort.' },
  { tone: 'ink', title: 'Warm introductions', text: 'Your mentor introduces you to people at target companies where possible.' },
  { tone: 'green', title: 'Your target list', text: '30 to 50 companies picked for your background, city and goals.' },
  { tone: 'peach', title: 'Resume rewrite', text: 'Reviewed by a person, every week, until it works.' },
  { tone: 'lilac', title: '50+ cold email templates', text: 'Plus word-for-word LinkedIn DM scripts for HRs, founders and alumni.' },
  { tone: 'white', title: 'WhatsApp access', text: 'Message your mentor between sessions, and join the private cohort group.' },
  { tone: 'white', title: 'Your dashboard', text: 'Track every application, book sessions, tick off action items, prep kits for real interviews.' },
  { wide: true, tone: 'white', title: 'Lifetime resources', text: 'Every template and guide stays yours, including updates.' },
]

const FOR_YOU = [
  'You are in final year or recently graduated, from BBA, BCom, economics or another non-tech course.',
  "You want consulting, finance, Founder's Office, marketing, operations or BD roles.",
  "Your college placements don't bring the companies you want.",
  'You can put in 5 to 6 hours a week on outreach and prep.',
]
const NOT_FOR_YOU = [
  'You want a guaranteed job. Nobody honest can promise that.',
  'You want recorded videos to watch at your own pace.',
  "You aren't willing to send cold emails and talk to strangers.",
]

const TESTIMONIALS = [
  { name: 'Ayushi Kacholiya', role: 'Cohort 1 · now at Citi', img: '/results/ayushi-kacholia.webp', text: "Highly recommend joining the cohort. Sanya and Anirudh's one on one sessions have not just built confidence — their guidance has helped in leaving no doors unopened. They've helped in identifying problems in depth and corrected them through the right resources. Priceless guidance!" },
  { name: 'Ayush Shukla', role: 'International Trade & Investment, IAC', img: '/results/ayush-iac.webp', text: 'Have been in touch with Anirudh for the past 5 months, and the way he hypes me up is just awesome. He has more confidence in me than I have on myself.' },
  { name: 'Sowmya Bhaskaran', role: 'MBA, Business Analytics, Golden Gate University', img: '', text: 'The level of genuine support, guidance, and encouragement provided throughout the journey is truly rare to find.' },
  { name: 'Aman Sharma', role: 'B.Com (H), PGDAV, Delhi University', img: '', text: 'Anirudh and Sanya bring a wealth of experience and provide incredibly practical advice throughout the process.' },
  { name: 'Adya Pandey', role: 'LSR, Economics · McKinsey Forward', img: '/results/adya.webp', text: '6 months back, texting Anirudh to just rant about placements and stuff — and here he is with a crazy helpful cohort. Do join guys. All the best! :)' },
  { name: 'Karthik R H', role: 'Cohort student', img: '', text: 'Incredible Cohort. Definitely a worthwhile investment. I have known Anirudh bhaiya for months — he is always on the tips of his toes to help out people. 100% recommend.' },
]

const MENTORS = [
  { name: 'Sanya Srivastava', photo: '/founders/sanya.png', role: 'FP&A, Palo Alto Networks' },
  { name: 'Anirudh Agarwal', photo: '/founders/anirudh.png', role: 'Associate Consultant, Aon' },
  { name: 'Aditya', photo: '/mentors/aditya.webp', role: 'BCG (PPO), IIM Ahmedabad' },
  { name: 'Aman', photo: '/results/aman.webp', role: 'Financial Ops, S&P Global' },
  { name: 'Reesa Kaur', photo: '/mentors/reesa.webp', role: "St. Stephen's, ex-PepsiCo" },
  { name: 'Suhani', photo: '/mentors/suhani.webp', role: 'Brand Marketing, Plum' },
]

const PROOF_SLUGS = ['karnveer', 'ayushi', 'vyom', 'nida', 'susmita', 'mehul']

const initials = (n: string) => n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()

export default function CohortPage() {
  const [popupOpen, setPopupOpen] = useState(false)
  useReveal()

  const apply = (where: string) => () => track('cta_click', { cta: 'cohort_apply', location: where })
  const talk = (where: string) => { track('lead_popup_open', { preselect: 'Placement Cohort', source: `cohort_${where}` }); setPopupOpen(true) }
  const proof = PROOF_SLUGS.map(s => RESULTS.find(r => r.slug === s)).filter((r): r is (typeof RESULTS)[number] => !!r)

  return (
    <main className="bc">
      <BrandStyles />
      <style>{CSS}</style>
      <LeadCapturePopup isOpen={popupOpen} onClose={() => setPopupOpen(false)} preselectedCohort="Placement Cohort" />

      <BrandNav
        links={[{ label: 'Who it’s for', href: '#fit' }, { label: 'What you get', href: '#get' }, { label: 'The 8 weeks', href: '#weeks' }, { label: 'FAQ', href: '#faq' }]}
        cta={<a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-primary bc-btn-sm" onClick={apply('nav')}>Apply now</a>}
      />

      {/* HERO */}
      <header className="bc-hero" style={{ padding: '64px 0 32px' }}>
        <div className="bc-wrap co-hero">
          <div>
            <Label live>Placement Cohort · enrolling now</Label>
            <h1 className="bc-h1">A mentor until <span className="bc-mark">you&apos;re placed.</span></h1>
            <p className="bc-lead">
              8 weekly 1:1s, a resume and target list built for you, and cold outreach you send with your mentor checking it.
              For BBA, BCom and other non-tech students going off-campus.
            </p>
            <div className="bc-cta-row">
              <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-primary bc-btn-lg" onClick={apply('hero')}>Apply now (2 min) →</a>
              <button className="bc-btn bc-btn-outline bc-btn-lg" onClick={() => talk('hero')}>Talk to us first</button>
            </div>
            <p className="bc-fine">One-time fee, no subscription. We reply on WhatsApp within a day with the fee and next start date.</p>
          </div>

          {/* What you get, as you'd see it */}
          <div className="co-mock" aria-hidden>
            <div className="co-mock-top">
              <Image src="/founders/sanya.png" alt="" width={96} height={96} className="co-mock-av" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="bc-muted" style={{ fontSize: 12.5 }}>Your mentor</div>
                <b>Sanya Srivastava</b>
              </div>
              <span className="bc-chip bc-chip-green">Week 4 of 8</span>
            </div>
            <div className="co-mock-next">
              <div>
                <div className="bc-muted" style={{ fontSize: 12.5 }}>Next 1:1</div>
                <b>Target list &amp; referrals</b>
                <div className="bc-muted" style={{ fontSize: 13 }}>Thursday, 7:00 PM</div>
              </div>
              <span className="bc-chip bc-chip-blue" style={{ alignSelf: 'center' }}>Join call</span>
            </div>
            <div className="co-mock-weeks">
              {SESSION_TYPES.map(t => (
                <span key={t.id} className={t.week <= 3 ? 'done' : t.week === 4 ? 'now' : ''}>{t.week <= 3 ? '✓' : t.week}</span>
              ))}
            </div>
            <div className="co-mock-row"><span>Action items</span><b>4 of 5 done</b></div>
            <div className="co-mock-row"><span>Applications tracked</span><b>38</b></div>
            <div className="co-mock-row"><span>Replies</span><b style={{ color: 'var(--green)' }}>9</b></div>
          </div>
        </div>
      </header>

      {/* PROOF */}
      <section style={{ padding: '24px 0 40px' }}>
        <div className="bc-wrap">
          <p className="co-proof-label">Students from the cohort now work at</p>
          <div className="co-proof">
            {proof.map(r => (
              <div key={r.slug} className="co-proof-item">
                {r.photo ? <Image src={r.photo} alt={r.name} width={96} height={96} /> : <span>{initials(r.name)}</span>}
                <div><b>{r.name.split(' ')[0]}</b><div className="bc-muted">{r.company}</div></div>
              </div>
            ))}
          </div>
          <p className="bc-fine" style={{ textAlign: 'center' }}>300+ students from 50+ colleges · fastest offer in 12 days · <a href="/results" className="bc-textlink">see all results</a></p>
        </div>
      </section>

      {/* FIT */}
      <section id="fit" className="bc-section bc-section-tint">
        <div className="bc-wrap">
          <Label>Who it’s for</Label>
          <h2 className="bc-h2">Is this <span className="bc-mark">for you?</span></h2>
          <p className="bc-body" style={{ marginTop: 14 }}>We keep batches small, so we would rather you know now.</p>
          <div className="co-fit">
            <div className="bc-card co-fit-yes" data-reveal>
              <div className="co-fit-h">It’s for you if</div>
              <ul>{FOR_YOU.map(t => <li key={t}>{t}</li>)}</ul>
            </div>
            <div className="bc-card co-fit-no" data-reveal>
              <div className="co-fit-h">It’s not for you if</div>
              <ul>{NOT_FOR_YOU.map(t => <li key={t}>{t}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT YOU GET */}
      <section id="get" className="bc-section">
        <div className="bc-wrap">
          <Label>What you get</Label>
          <h2 className="bc-h2">Everything you need, <span className="bc-mark">nothing to watch.</span></h2>
          <div className="co-bento">
            {INCLUDES.map(t => (
              <div key={t.title} className={`co-tile co-tile-${t.tone}${t.big ? ' big' : ''}${'wide' in t && t.wide ? ' wide' : ''}`} data-reveal>
                <div className="co-tile-title">{t.title}</div>
                <p>{t.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8 WEEKS */}
      <section id="weeks" className="bc-section bc-section-tint">
        <div className="bc-wrap">
          <Label>The 8 weeks</Label>
          <h2 className="bc-h2">What you’ll have <span className="bc-mark">each week.</span></h2>
          <p className="bc-body" style={{ marginTop: 14 }}>One goal per week. Your mentor checks it before you move on.</p>
          <ol className="co-weeks">
            {SESSION_TYPES.map(t => (
              <li key={t.id} className="co-week" data-reveal>
                <span className="co-week-no">Week {t.week}</span>
                <span className="co-week-title">{t.label}</span>
                <span className="bc-muted">{WEEK_OUTCOMES[t.id]}</span>
              </li>
            ))}
          </ol>
          <div className="co-after" data-reveal>
            <b>After week 8,</b> your mentor stays with you until you have an offer. Placed students can then help the next batch with referrals at their companies.
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bc-section">
        <div className="bc-wrap">
          <Label>From the cohort</Label>
          <h2 className="bc-h2">In their <span className="bc-mark">own words.</span></h2>
          <div className="co-quotes">
            {TESTIMONIALS.map((t, i) => (
              <figure key={t.name} className={`co-quote${i < 2 ? ` co-quote-${i === 0 ? 'blue' : 'green'}` : ''}`} data-reveal>
                <blockquote>&ldquo;{t.text}&rdquo;</blockquote>
                <figcaption>
                  {t.img
                    ? <Image src={t.img} alt={t.name} width={88} height={88} />
                    : <span className="co-quote-init">{initials(t.name)}</span>}
                  <span><b>{t.name}</b><br /><span className="bc-muted">{t.role}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* MENTORS */}
      <section className="bc-section bc-section-tint" style={{ paddingTop: 72, paddingBottom: 72 }}>
        <div className="bc-wrap">
          <div className="co-mentors-head">
            <div>
              <Label>Your mentor</Label>
              <h2 className="bc-h3" style={{ fontSize: 'clamp(28px, 3.6vw, 44px)' }}>Every mentor got hired off-campus too.</h2>
            </div>
            <Link href="/#team" className="bc-textlink">Read their stories →</Link>
          </div>
          <div className="co-mentors">
            {MENTORS.map(m => (
              <div key={m.name} className="co-mentor">
                <Image src={m.photo} alt={m.name} width={128} height={128} />
                <b>{m.name}</b>
                <span className="bc-muted">{m.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW TO JOIN */}
      <section className="bc-section">
        <div className="bc-wrap">
          <Label>How to join</Label>
          <h2 className="bc-h2">Three steps. <span className="bc-mark">No surprises.</span></h2>
          <div className="co-steps">
            {[
              { n: '1', t: 'Fill the 2-minute form', d: 'Your college, course, target roles and what you have tried so far.' },
              { n: '2', t: 'We message you within a day', d: 'On WhatsApp, with the fee, the next start date and answers to anything you ask.' },
              { n: '3', t: 'Pay once and start', d: 'You are matched with your mentor and book your Week 1 session from your dashboard.' },
            ].map(s => (
              <div key={s.n} className="bc-card co-step" data-reveal>
                <span className="co-step-n">{s.n}</span>
                <div className="bc-h3" style={{ fontSize: 22 }}>{s.t}</div>
                <p className="bc-muted">{s.d}</p>
              </div>
            ))}
          </div>
          <div className="co-join" data-reveal>
            <div>
              <b>Took the ₹549 strategy session in the last 30 days?</b>
              <p className="bc-muted" style={{ marginTop: 4 }}>The full amount is credited toward your cohort seat. Mention it in the form.</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-primary" onClick={apply('join')}>Apply now →</a>
              <button className="bc-btn bc-btn-outline" onClick={() => talk('join')}>Talk to us first</button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bc-section bc-section-tint">
        <div className="bc-wrap co-faq-grid">
          <div>
            <Label>FAQ</Label>
            <h2 className="bc-h2">Before you <span className="bc-mark">apply.</span></h2>
            <p className="bc-body" style={{ marginTop: 14 }}>
              Anything else? <button className="bc-textlink" onClick={() => talk('faq')}>Ask us on a free 15-min call</button>.
            </p>
          </div>
          <BrandFaq items={FAQS} />
        </div>
      </section>

      {/* FINAL */}
      <section className="bc-final">
        <div className="bc-wrap">
          <h2 className="bc-final-h">Apply for the <span>next batch.</span></h2>
          <p style={{ fontSize: 18, lineHeight: 1.6, opacity: 0.85, margin: '18px 0 30px', maxWidth: 560 }}>
            The form takes 2 minutes. We reply on WhatsApp within a day, and you decide after that.
          </p>
          <div className="bc-cta-row">
            <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-white bc-btn-lg" onClick={apply('final')}>Apply now →</a>
            <button className="bc-btn bc-btn-ghost bc-btn-lg" onClick={() => talk('final')}>Talk to us first</button>
          </div>
        </div>
      </section>

      <BrandFooter />

      <div className="bc-mbar">
        <a href={ENROLL_FORM_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-primary" style={{ flex: 1 }} onClick={apply('mobile_bar')}>Apply now</a>
        <button className="bc-btn bc-btn-outline" onClick={() => talk('mobile_bar')}>Talk to us</button>
      </div>
    </main>
  )
}

const CSS = `
  .co-hero { display:grid; grid-template-columns:minmax(0, 1.15fr) minmax(0, 0.85fr); gap:56px; align-items:center; }
  @media (max-width:940px) { .co-hero { grid-template-columns:1fr; gap:36px; } }
  .co-mock { background:var(--card); border:1px solid var(--line); border-radius:26px; padding:20px; box-shadow:0 24px 60px -30px rgba(18,18,18,0.35); transform:rotate(1deg); }
  @media (max-width:940px) { .co-mock { transform:none; max-width:460px; } }
  .co-mock-top { display:flex; align-items:center; gap:12px; }
  .co-mock-av { width:48px; height:48px; border-radius:50%; object-fit:cover; object-position:center 20%; }
  .co-mock-next { display:flex; justify-content:space-between; gap:12px; margin-top:14px; padding:14px 16px; border-radius:16px; background:var(--tint); }
  .co-mock-weeks { display:grid; grid-template-columns:repeat(8, 1fr); gap:6px; margin:16px 0 8px; }
  .co-mock-weeks span { height:34px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; background:var(--tint); color:var(--ink2); }
  .co-mock-weeks span.done { background:var(--green); color:#fff; }
  .co-mock-weeks span.now { background:var(--brand); color:#fff; }
  .co-mock-row { display:flex; justify-content:space-between; padding:10px 2px; border-top:1px dashed var(--line); font-size:14.5px; color:var(--ink2); }
  .co-mock-row b { color:var(--ink); }

  .co-proof-label { text-align:center; font-family:var(--mono); font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); margin-bottom:18px; }
  .co-proof { display:grid; grid-template-columns:repeat(6, 1fr); gap:10px; }
  @media (max-width:900px) { .co-proof { grid-template-columns:repeat(3, 1fr); } }
  @media (max-width:520px) { .co-proof { grid-template-columns:repeat(2, 1fr); } }
  .co-proof-item { display:flex; align-items:center; gap:10px; padding:10px; background:var(--card); border:1px solid var(--line); border-radius:16px; font-size:14px; line-height:1.3; }
  .co-proof-item img, .co-proof-item > span { width:44px; height:44px; border-radius:50%; object-fit:cover; object-position:center 25%; flex-shrink:0; background:var(--tint); display:flex; align-items:center; justify-content:center; font-weight:800; }
  .co-proof-item .bc-muted { font-size:13px; }

  .co-fit { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:32px; }
  @media (max-width:820px) { .co-fit { grid-template-columns:1fr; } }
  .co-fit > div { padding:26px; }
  .co-fit-h { font-family:var(--display); font-weight:800; font-size:24px; letter-spacing:-0.02em; margin-bottom:14px; }
  .co-fit ul { list-style:none; display:flex; flex-direction:column; gap:12px; }
  .co-fit li { position:relative; padding-left:30px; font-size:16px; line-height:1.5; }
  .co-fit-yes li::before { content:''; position:absolute; left:3px; top:5px; width:14px; height:8px; border-left:2.5px solid var(--green); border-bottom:2.5px solid var(--green); transform:rotate(-45deg); }
  .co-fit-no { background:var(--tint) !important; }
  .co-fit-no li::before { content:'×'; position:absolute; left:2px; top:-4px; font-size:22px; font-weight:700; color:#B42318; }

  .co-bento { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; margin-top:36px; }
  @media (max-width:980px) { .co-bento { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:520px) { .co-bento { grid-template-columns:1fr; } }
  .co-tile { border-radius:24px; padding:24px; min-height:190px; display:flex; flex-direction:column; gap:10px; }
  .co-tile.big { grid-column:span 2; grid-row:span 2; justify-content:flex-end; }
  .co-tile.wide { grid-column:span 2; }
  @media (max-width:520px) { .co-tile.wide { grid-column:auto; } }
  @media (max-width:520px) { .co-tile.big { grid-column:auto; grid-row:auto; } }
  .co-tile-title { font-family:var(--display); font-weight:800; font-size:24px; line-height:1.05; letter-spacing:-0.03em; }
  .co-tile.big .co-tile-title { font-size:clamp(48px, 6vw, 84px); letter-spacing:-0.05em; line-height:.95; }
  .co-tile p { font-size:15.5px; line-height:1.5; opacity:.85; }
  .co-tile.big p { font-size:19px; max-width:420px; }
  .co-tile-blue { background:var(--brand); color:#fff; }
  .co-tile-ink { background:var(--ink); color:#fff; }
  .co-tile-green { background:var(--green-soft); }
  .co-tile-peach { background:var(--peach); }
  .co-tile-lilac { background:var(--lilac); }
  .co-tile-white { background:var(--card); border:1px solid var(--line); }

  .co-weeks { list-style:none; display:grid; grid-template-columns:repeat(4, 1fr); gap:12px; margin-top:32px; }
  @media (max-width:960px) { .co-weeks { grid-template-columns:repeat(2, 1fr); } }
  @media (max-width:480px) { .co-weeks { grid-template-columns:1fr; } }
  .co-week { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:20px; display:flex; flex-direction:column; gap:6px; font-size:15px; line-height:1.5; }
  .co-week-no { font-family:var(--mono); font-size:12px; font-weight:600; color:var(--brand); letter-spacing:.06em; text-transform:uppercase; }
  .co-week-title { font-family:var(--display); font-weight:800; font-size:20px; line-height:1.15; letter-spacing:-0.02em; }
  .co-after { margin-top:16px; padding:20px 22px; border-radius:18px; background:var(--brand-soft); color:#1c2a6b; font-size:16px; line-height:1.6; }

  .co-quotes { display:grid; grid-template-columns:repeat(3, 1fr); gap:14px; margin-top:32px; }
  @media (max-width:960px) { .co-quotes { grid-template-columns:1fr 1fr; } }
  @media (max-width:620px) { .co-quotes { grid-template-columns:1fr; } }
  .co-quote { background:var(--card); border:1px solid var(--line); border-radius:24px; padding:24px; display:flex; flex-direction:column; justify-content:space-between; gap:18px; }
  .co-quote blockquote { font-size:16.5px; line-height:1.55; }
  .co-quote-blue { background:var(--brand-soft); border-color:transparent; grid-column:span 2; }
  .co-quote-green { background:var(--green-soft); border-color:transparent; }
  @media (min-width:961px) { .co-quote:last-child { grid-column:span 3; } }
  .co-quote-blue blockquote { font-family:var(--display); font-weight:700; font-size:clamp(20px, 2.2vw, 26px); line-height:1.3; letter-spacing:-0.015em; }
  @media (max-width:620px) { .co-quote-blue { grid-column:auto; } }
  .co-quote figcaption { display:flex; align-items:center; gap:12px; font-size:14px; line-height:1.35; }
  .co-quote figcaption img, .co-quote-init { width:44px; height:44px; border-radius:50%; object-fit:cover; flex-shrink:0; }
  .co-quote-init { display:flex; align-items:center; justify-content:center; background:var(--tint); font-weight:800; }

  .co-mentors-head { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; flex-wrap:wrap; margin-bottom:28px; }
  .co-mentors { display:grid; grid-template-columns:repeat(6, 1fr); gap:12px; }
  @media (max-width:900px) { .co-mentors { grid-template-columns:repeat(3, 1fr); } }
  .co-mentor { display:flex; flex-direction:column; align-items:center; text-align:center; gap:4px; padding:16px 10px; background:var(--card); border:1px solid var(--line); border-radius:20px; font-size:14px; }
  .co-mentor img { width:72px; height:72px; border-radius:50%; object-fit:cover; object-position:center 20%; margin-bottom:6px; }
  .co-mentor .bc-muted { font-size:12.5px; line-height:1.35; }

  .co-steps { display:grid; grid-template-columns:repeat(3, 1fr); gap:14px; margin-top:32px; }
  @media (max-width:820px) { .co-steps { grid-template-columns:1fr; } }
  .co-step { padding:26px; display:flex; flex-direction:column; gap:10px; }
  .co-step-n { width:40px; height:40px; border-radius:50%; background:var(--brand); color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; font-size:18px; }
  .co-step p { font-size:15.5px; line-height:1.55; }
  .co-join { margin-top:16px; display:flex; justify-content:space-between; align-items:center; gap:20px; flex-wrap:wrap; padding:22px 26px; border-radius:24px; border:1px dashed var(--ink2); }
  .co-join > div:first-child { max-width:520px; font-size:15.5px; }

  .co-faq-grid { display:grid; grid-template-columns:minmax(0, 0.85fr) minmax(0, 1.15fr); gap:56px; }
  @media (max-width:860px) { .co-faq-grid { grid-template-columns:1fr; gap:24px; } }
`
