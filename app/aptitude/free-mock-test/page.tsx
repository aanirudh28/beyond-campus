import type { Metadata } from 'next'
import Link from 'next/link'
import { getPublicTopics, DOMAIN_LABELS } from '@/lib/apti-public'
import { COMPANIES } from '@/lib/apti-companies'
import { VENDORS } from '@/lib/apti-vendors'
import { MOCK_MINUTES, MOCK_QUESTIONS, MOCK_SECTIONS } from '@/lib/apti-free-mock'
import { PageShell, SiteNav, SiteFooter, HeroGlow } from '@/app/components/SiteChrome'
import { AptiStyles } from '@/app/components/apti/ui'
import MockTest from './MockTest'

// Targets "free aptitude mock test for placement", "aptitude test online free for
// students", "mock aptitude test", "aptitude questions for placement with answers".
// The test itself is the content: 15 original questions, server-rendered, with a
// full answer key on the page.

export const revalidate = 86400

const SITE = 'https://www.beyond-campus.in'
const URL = `${SITE}/aptitude/free-mock-test`
const YEAR = new Date().getFullYear()
const N = MOCK_QUESTIONS.length
const KEYS = ['A', 'B', 'C', 'D']

export const metadata: Metadata = {
  title: `Free Aptitude Mock Test for Placements ${YEAR} (with Answers)`,
  description: `Take a free ${N}-question aptitude mock test for placements in ${MOCK_MINUTES} minutes: quant, logical reasoning, verbal and data interpretation. Instant score, section breakdown and step-by-step solutions. No signup.`,
  alternates: { canonical: URL },
  keywords: [
    'free aptitude mock test for placement',
    'aptitude test online free for students',
    'mock aptitude test for placement',
    'aptitude questions for placement with answers',
    'online aptitude test free',
    'placement aptitude test practice',
  ],
  openGraph: {
    title: `Free Aptitude Mock Test for Placements (${N} questions, ${MOCK_MINUTES} min)`,
    description: 'Quant, logical, verbal and DI. Instant score and full solutions. No signup.',
    url: URL,
    siteName: 'Beyond Campus',
    type: 'website',
  },
}

const TIPS: [string, string][] = [
  ['Budget about a minute a question.', 'Most placement aptitude rounds run close to one minute per question. If a question is past 90 seconds, mark it and move on.'],
  ['Check for negative marking before you start.', 'With negative marking, skip anything you cannot narrow to two options. Without it, never leave a question blank.'],
  ['Clear sectional cutoffs, not just the total.', 'Many companies set a minimum in each section. A great quant score will not rescue a weak verbal section.'],
  ['Learn the five arithmetic workhorses.', 'Percentages, profit and loss, ratios, time and work, and time-speed-distance carry most quant marks. Master these before anything exotic.'],
  ['Read DI questions before the table.', 'Know what you are looking for, then pull only those numbers. Most DI traps are dividing by the wrong base.'],
  ['Practise on a timer, little and often.', 'Ten timed questions a day for three weeks beats one long cram session. Speed comes from repetition on the same patterns.'],
]

const FAQ: [string, string][] = [
  ['Is this aptitude mock test really free?', `Yes. The ${N}-question mock, your score and every solution are free with no signup. If you want more, Apti gives you a free adaptive practice set every day.`],
  ['How many questions are there in a placement aptitude test?', 'Most first-round tests have 40 to 60 questions in 40 to 60 minutes, split across quantitative aptitude, logical reasoning, verbal ability and sometimes data interpretation. The company table above shows the reported pattern for each recruiter.'],
  ['What is a good score in a placement aptitude test?', 'Students commonly report overall cutoffs of around 60 to 70%, often with a minimum in each section. Cutoffs vary by company and by drive, so aim to clear 70% with time to spare.'],
  ['Which topics come most often in aptitude tests?', 'Percentages, profit and loss, ratios, time and work, time-speed-distance, number series, coding-decoding, syllogisms, reading comprehension and simple data tables. This mock covers all of them.'],
  ['Is there negative marking in placement aptitude tests?', 'It depends on the company. Banks such as ICICI, HDFC and Axis often use negative marking, while many Big 4 tests do not. Check the instructions screen before you start.'],
  ['How do I prepare for an aptitude test in two weeks?', 'Take this mock to find your weak sections, then practise only those topics on a timer every day. Retake a full mock at the end of each week to check your speed.'],
  ['How do I get placed off campus?', 'Apply through official career pages, reach a recruiter or hiring manager directly, use employee referrals, and clear the aptitude round. Our off-campus placement guide walks through each step.'],
]

const TIER_LABEL: Record<string, string> = { big4: 'Big 4', consulting: 'Consulting', banking: 'Banking', fmcg: 'FMCG', newage: 'Startups and new-age' }

export default async function FreeMockTestPage() {
  const topics = await getPublicTopics() // fail-soft: links section hides if the DB is down
  const companies = COMPANIES.filter((c) => c.slug !== 'founders-office')

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Aptitude', item: `${SITE}/aptitude` },
        { '@type': 'ListItem', position: 2, name: 'Free mock test', item: URL },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Quiz',
      name: 'Free aptitude mock test for placements',
      about: MOCK_SECTIONS.map((s) => ({ '@type': 'Thing', name: s })),
      educationalLevel: 'Undergraduate',
      timeRequired: `PT${MOCK_MINUTES}M`,
      isAccessibleForFree: true,
      provider: { '@type': 'Organization', name: 'Beyond Campus', url: SITE },
      hasPart: MOCK_QUESTIONS.map((q) => ({
        '@type': 'Question',
        name: q.stem.split('\n')[0],
        eduQuestionType: 'Multiple choice',
        acceptedAnswer: { '@type': 'Answer', text: q.options[q.answer] },
        suggestedAnswer: q.options.filter((_, i) => i !== q.answer).map((o) => ({ '@type': 'Answer', text: o })),
      })),
    },
  ]

  const h2: React.CSSProperties = { fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 'clamp(24px, 3.6vw, 30px)', margin: '0 0 12px', letterSpacing: -0.4 }
  const p: React.CSSProperties = { color: 'var(--muted)', fontSize: 15.5, lineHeight: 1.75, margin: '0 0 16px' }
  const wrap: React.CSSProperties = { maxWidth: 760, margin: '0 auto' }

  return (
    <PageShell>
      <AptiStyles />
      <style>{`
        .mk-faq summary{list-style:none;cursor:pointer}
        .mk-faq summary::-webkit-details-marker{display:none}
        .mk-t{width:100%;border-collapse:collapse;font-size:14px}
        .mk-t th,.mk-t td{text-align:left;padding:11px 12px;border-bottom:1px solid rgba(255,255,255,0.07);vertical-align:top;line-height:1.5}
        .mk-t th{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted-2);font-weight:500}
        .mk-t a{color:white;font-weight:600}
        .mk-t a:hover{color:var(--blue-soft)}
        @media(max-width:640px){.mk-hide{display:none}}
      `}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteNav cta={{ label: 'Practise free →', href: '/login?next=/practice' }} />

      {/* hero */}
      <section style={{ position: 'relative', overflow: 'hidden', padding: '120px 24px 28px' }}>
        <HeroGlow />
        <div style={{ ...wrap, position: 'relative' }}>
          <p className="mono-label" style={{ marginBottom: 14, fontSize: 11 }}>
            <Link href="/aptitude" style={{ color: 'var(--blue-soft)' }}>Aptitude</Link> · Free mock test
          </p>
          <h1 style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 'clamp(32px, 5.4vw, 50px)', lineHeight: 1.12, margin: '0 0 16px', letterSpacing: -0.9 }}>
            Free aptitude mock test for placements
          </h1>
          <p style={{ ...p, fontSize: 16.5, color: 'rgba(255,255,255,0.8)' }}>
            {N} questions in {MOCK_MINUTES} minutes, in the same four sections as the first round at Big 4 firms, banks and
            consulting companies: quantitative aptitude, logical reasoning, verbal ability and data interpretation. You get
            your score, a section-by-section breakdown and a step-by-step solution for every question. No signup.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[`${N} questions`, `${MOCK_MINUTES} minutes`, '4 sections', 'Instant score', 'Full solutions', 'No signup'].map((c) => (
              <span key={c} style={{ fontSize: 13, padding: '7px 14px', borderRadius: 100, background: 'rgba(79,124,255,0.1)', border: '1px solid rgba(79,124,255,0.25)', color: 'rgba(255,255,255,0.82)' }}>{c}</span>
            ))}
          </div>
        </div>
      </section>

      {/* the test */}
      <section style={{ padding: '8px 24px 40px' }}>
        <div style={wrap}>
          <MockTest />
        </div>
      </section>

      {/* answer key, server-rendered for readers who want to study it directly */}
      <section style={{ padding: '0 24px 48px' }}>
        <div style={wrap}>
          <h2 style={h2}>Answer key and solutions</h2>
          <p style={p}>Take the test first. Then open any answer to see the working.</p>
          <div style={{ display: 'grid', gap: 8 }}>
            {MOCK_QUESTIONS.map((q, n) => (
              <details key={q.id} className="mk-faq bc-card" style={{ padding: '14px 18px' }}>
                <summary style={{ fontSize: 14.5, color: 'rgba(255,255,255,0.9)', lineHeight: 1.55 }}>
                  <span style={{ fontFamily: 'var(--mono)', color: 'var(--blue-soft)', marginRight: 8 }}>Q{n + 1}</span>
                  {q.topic}: answer {KEYS[q.answer]}{q.options[q.answer] !== KEYS[q.answer] ? ` (${q.options[q.answer]})` : ''}
                </summary>
                <p style={{ ...p, fontSize: 14.5, margin: '10px 0 0' }}>{q.solution}</p>
                {q.shortcut && <p style={{ ...p, fontSize: 14, color: 'var(--blue-soft)', margin: '6px 0 0' }}>Shortcut: {q.shortcut}</p>}
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* company patterns */}
      <section style={{ padding: '0 24px 48px' }}>
        <div style={wrap}>
          <h2 style={h2}>What placement aptitude tests look like, company by company</h2>
          <p style={p}>
            The first round differs by recruiter: the test platform, the sections and whether wrong answers cost marks.
            Patterns below are compiled from student reports and marked as estimates on each company page.
          </p>
          <div className="bc-card" style={{ padding: '4px 6px', overflowX: 'auto' }}>
            <table className="mk-t">
              <thead>
                <tr><th>Company</th><th className="mk-hide">Platform</th><th>What the test covers</th><th>Negative marking</th></tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c.slug}>
                    <td><Link href={`/aptitude/companies/${c.slug}`}>{c.name}</Link><div style={{ fontSize: 12, color: 'var(--muted-2)' }}>{TIER_LABEL[c.tier]}</div></td>
                    <td className="mk-hide" style={{ color: 'var(--muted)' }}>{c.vendor}</td>
                    <td style={{ color: 'var(--muted)' }}>{c.sectionsLine}</td>
                    <td style={{ color: c.negativeMarking ? '#FCA5A5' : 'var(--muted)' }}>{c.negativeMarking ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ ...p, fontSize: 14, marginTop: 14 }}>
            Facing a specific platform? Read how the{' '}
            {VENDORS.map((v, i) => (
              <span key={v.slug}>
                <Link href={`/aptitude/vendors/${v.slug}`} style={{ color: 'var(--blue-soft)', fontWeight: 600 }}>{v.name}</Link>
                {i < VENDORS.length - 2 ? ', ' : i === VENDORS.length - 2 ? ' and ' : ''}
              </span>
            ))}{' '}tests work.
          </p>
        </div>
      </section>

      {/* how to score higher */}
      <section style={{ padding: '0 24px 48px' }}>
        <div style={wrap}>
          <h2 style={h2}>How to score higher in a placement aptitude test</h2>
          <ol style={{ paddingLeft: 22, margin: 0, display: 'grid', gap: 12 }}>
            {TIPS.map(([t, d]) => (
              <li key={t} style={{ color: 'var(--muted)', fontSize: 15.5, lineHeight: 1.7 }}>
                <strong style={{ color: 'white' }}>{t}</strong> {d}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* practise by topic */}
      {topics.length > 0 && (
        <section style={{ padding: '0 24px 48px' }}>
          <div style={wrap}>
            <h2 style={h2}>Practise by topic</h2>
            <p style={p}>Missed a section? Each topic page has solved questions, the common traps and shortcuts.</p>
            {Object.entries(DOMAIN_LABELS).map(([d, label]) => {
              const list = topics.filter((t) => t.domain === d)
              if (list.length === 0) return null
              return (
                <div key={d} style={{ marginBottom: 16 }}>
                  <div className="mono-label" style={{ fontSize: 11, marginBottom: 8 }}>{label}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {list.map((t) => (
                      <Link key={t.slug} href={`/aptitude/${t.slug}`} className="bc-card" style={{ fontSize: 13.5, padding: '8px 15px', borderRadius: 100, color: 'rgba(255,255,255,0.85)' }}>{t.name}</Link>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section style={{ padding: '0 24px 56px' }}>
        <div style={wrap}>
          <h2 style={h2}>Questions students ask</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {FAQ.map(([q, a]) => (
              <details key={q} className="mk-faq bc-card" style={{ padding: '16px 18px' }}>
                <summary style={{ fontSize: 15.5, fontWeight: 600, color: 'white' }}>{q}</summary>
                <p style={{ ...p, fontSize: 14.5, margin: '10px 0 0' }}>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '0 24px 80px' }}>
        <div className="bc-card" style={{ ...wrap, padding: '30px 26px', textAlign: 'center', background: 'linear-gradient(180deg, rgba(79,124,255,0.12), rgba(123,97,255,0.04))' }}>
          <h2 style={{ ...h2, fontSize: 26 }}>One mock tells you where you stand. Daily practice moves it.</h2>
          <p style={{ ...p, maxWidth: 560, marginLeft: 'auto', marginRight: 'auto' }}>
            Apti gives you ten questions a day at your level, brings back the ones you got wrong, and shows a readiness score
            for each company on your list. Free.
          </p>
          <Link href="/login?next=/practice" className="btn-primary" style={{ padding: '15px 32px', fontSize: 15.5 }}>
            <span>Start free daily practice →</span>
          </Link>
        </div>
      </section>

      <SiteFooter tagline="Free adaptive aptitude practice for Indian placement tests, with every question explained." />
    </PageShell>
  )
}
