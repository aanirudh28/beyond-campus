import type { Metadata } from 'next'
import Link from 'next/link'
import { getPublicTopics, DOMAIN_LABELS } from '@/lib/apti-public'
import { COMPANIES } from '@/lib/apti-companies'
import { VENDORS } from '@/lib/apti-vendors'
import { MOCK_MINUTES, MOCK_QUESTIONS, MOCK_SECTIONS } from '@/lib/apti-free-mock'
import { BrandStyles, BrandNav, BrandFooter, Label } from '@/app/components/brand'
import { MOCK_CSS } from './styles'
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

  return (
    <div className="bc">
      <BrandStyles />
      <style>{MOCK_CSS}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BrandNav
        links={[{ label: 'Aptitude', href: '/aptitude' }, { label: 'Guides', href: '/guides' }, { label: 'Jobs', href: '/jobs' }]}
        cta={<Link href="/login?next=/practice" className="bc-btn bc-btn-primary bc-btn-sm">Practise free daily</Link>}
      />

      {/* hero */}
      <header className="bc-wrap mp-hero">
        <nav className="mp-crumbs" aria-label="Breadcrumb"><Link href="/aptitude">Aptitude</Link><span>/</span><span>Free mock test</span></nav>
        <div className="mp-hero-grid">
          <div>
            <Label live>Free · No signup · Updated for {YEAR}</Label>
            <h1 className="mp-h1">Free aptitude <span className="bc-mark">mock test</span> for placements</h1>
            <p className="bc-lead">
              {N} questions in {MOCK_MINUTES} minutes, in the same four sections as the first round at Big 4 firms, banks and
              consulting companies. You get your score, a section-by-section breakdown and a step-by-step solution for every question.
            </p>
            <div className="bc-cta-row">
              <a href="#test" className="bc-btn bc-btn-primary bc-btn-lg">Start the test ↓</a>
              <a href="#answers" className="bc-btn bc-btn-outline bc-btn-lg">See the answer key</a>
            </div>
          </div>
          <aside className="mp-glance" aria-label="Test at a glance">
            <div className="mp-glance-grid">
              <div className="mp-glance-cell"><div className="mp-glance-v">{N}</div><div className="mp-glance-l">questions</div></div>
              <div className="mp-glance-cell"><div className="mp-glance-v">{MOCK_MINUTES} min</div><div className="mp-glance-l">real timer</div></div>
              <div className="mp-glance-cell"><div className="mp-glance-v">{MOCK_SECTIONS.length}</div><div className="mp-glance-l">sections</div></div>
              <div className="mp-glance-cell"><div className="mp-glance-v">100%</div><div className="mp-glance-l">solutions shown</div></div>
            </div>
            <div className="mp-glance-f"><span className="bc-live" aria-hidden />{MOCK_SECTIONS.join(' · ')}</div>
          </aside>
        </div>
      </header>

      {/* the test */}
      <section id="test" className="mp-wrap" style={{ paddingBottom: 56, scrollMarginTop: 80 }}>
        <MockTest />
      </section>

      {/* answer key, server-rendered for readers who want to study it directly */}
      <section id="answers" className="mp-wrap mp-sec" style={{ scrollMarginTop: 80 }}>
        <Label>Answer key</Label>
        <h2 className="mp-h2">Answers and solutions</h2>
        <p className="mp-p">Take the test first. Then open any answer to see the working.</p>
        <div className="mp-acc">
          {MOCK_QUESTIONS.map((q, n) => (
            <details key={q.id}>
              <summary>
                <span><span className="mp-q">Q{n + 1}</span>{q.topic}: answer {KEYS[q.answer]}{q.options[q.answer] !== KEYS[q.answer] ? ` (${q.options[q.answer]})` : ''}</span>
              </summary>
              <div className="mp-acc-b">
                <p>{q.solution}</p>
                {q.shortcut && <p className="sc">Shortcut: {q.shortcut}</p>}
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* company patterns */}
      <section className="mp-wrap mp-sec">
        <Label>Company by company</Label>
        <h2 className="mp-h2">What placement aptitude tests look like</h2>
        <p className="mp-p">
          The first round differs by recruiter: the test platform, the sections and whether wrong answers cost marks.
          Patterns below are compiled from student reports and marked as estimates on each company page.
        </p>
        <div className="mp-table">
          <table>
            <thead>
              <tr><th>Company</th><th className="mp-hide">Platform</th><th>What the test covers</th><th>Negative marking</th></tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.slug}>
                  <td><Link href={`/aptitude/companies/${c.slug}`}>{c.name}</Link><div className="tier">{TIER_LABEL[c.tier]}</div></td>
                  <td className="mp-hide">{c.vendor}</td>
                  <td>{c.sectionsLine}</td>
                  <td><span className={`mp-neg ${c.negativeMarking ? 'y' : 'n'}`}>{c.negativeMarking ? 'Yes' : 'No'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mp-p" style={{ fontSize: 15, marginTop: 16 }}>
          Facing a specific platform? Read how the{' '}
          {VENDORS.map((v, i) => (
            <span key={v.slug}>
              <Link href={`/aptitude/vendors/${v.slug}`}>{v.name}</Link>
              {i < VENDORS.length - 2 ? ', ' : i === VENDORS.length - 2 ? ' and ' : ''}
            </span>
          ))}{' '}tests work.
        </p>
      </section>

      {/* how to score higher */}
      <section className="mp-wrap mp-sec">
        <Label>Strategy</Label>
        <h2 className="mp-h2">How to score higher in a placement aptitude test</h2>
        <div className="mp-tips">
          {TIPS.map(([t, d], i) => (
            <div key={t} className="mp-tip">
              <span className="mp-tip-n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* practise by topic */}
      {topics.length > 0 && (
        <section className="mp-wrap mp-sec">
          <Label>Practise by topic</Label>
          <h2 className="mp-h2">Fix the sections you missed</h2>
          <p className="mp-p">Each topic page has solved questions, the common traps and shortcuts.</p>
          {Object.entries(DOMAIN_LABELS).map(([d, label]) => {
            const list = topics.filter((t) => t.domain === d)
            if (list.length === 0) return null
            return (
              <div key={d}>
                <div className="mp-dom">{label}</div>
                <div className="mp-chips">
                  {list.map((t) => <Link key={t.slug} href={`/aptitude/${t.slug}`} className="mp-chip">{t.name}</Link>)}
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* FAQ */}
      <section className="mp-wrap mp-sec">
        <Label>FAQ</Label>
        <h2 className="mp-h2">Questions students ask</h2>
        <div className="mp-acc">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary><span>{q}</span></summary>
              <div className="mp-acc-b"><p>{a}</p></div>
            </details>
          ))}
        </div>
        <p className="mp-p" style={{ marginTop: 18 }}>
          Applying off campus? Read <Link href="/guides/how-to-get-off-campus-placement">how to get an off-campus placement</Link>, step by step.
        </p>
      </section>

      {/* CTA */}
      <section className="mp-wrap" style={{ paddingBottom: 96 }}>
        <div className="mp-final">
          <h2>One mock tells you where you stand. <span>Daily practice moves it.</span></h2>
          <p>
            Apti gives you ten questions a day at your level, brings back the ones you got wrong, and shows a readiness score
            for each company on your list. Free.
          </p>
          <Link href="/login?next=/practice" className="bc-btn bc-btn-white bc-btn-lg">Start free daily practice →</Link>
        </div>
      </section>

      <BrandFooter />

      <div className="bc-mbar">
        <a href="#test" className="bc-btn bc-btn-primary" style={{ flex: 1 }}>Take the mock</a>
        <Link href="/login?next=/practice" className="bc-btn bc-btn-outline">Daily practice</Link>
      </div>
    </div>
  )
}
