import type { Metadata } from 'next'
import Link from 'next/link'
import { getPublicTopics, DOMAIN_LABELS } from '@/lib/apti-public'
import { COMPANIES } from '@/lib/apti-companies'
import { VENDORS } from '@/lib/apti-vendors'
import { BrandStyles, BrandNav, BrandFooter, BrandFaq, Label } from '@/app/components/brand'
import { MOCK_CSS } from './free-mock-test/styles'
import { APTI_CSS } from './styles'

export const revalidate = 86400 // daily: content rarely changes; each rebuild queries Supabase

export const metadata: Metadata = {
  title: 'Free Aptitude Practice for Placements | Apti by Beyond Campus',
  description:
    'Free aptitude preparation for placement tests: quant, logical reasoning, verbal, data interpretation and case maths. 10 questions a day at your level, full solutions, company test patterns and timed mocks. Built for Indian students.',
  keywords: [
    'aptitude questions for placements',
    'free aptitude practice',
    'aptitude test preparation online',
    'deloitte aptitude test',
    'SHL practice test',
    'aptitude test for BBA students',
    'placement aptitude preparation',
    'quantitative aptitude practice',
    'logical reasoning practice free',
  ],
  alternates: { canonical: 'https://www.beyond-campus.in/aptitude' },
  openGraph: {
    title: 'Apti: Free Aptitude Practice for Placements',
    description:
      '10 questions a day at your level, your mistakes brought back until you get them right, and a readiness score for every company you are targeting. Free.',
    url: 'https://www.beyond-campus.in/aptitude',
    siteName: 'Beyond Campus',
    type: 'website',
  },
}

const STEPS = [
  { t: 'Find your level', d: 'Answer 8 quick questions. Apti works out where you stand in quant, reasoning and case maths.', time: '2 minutes' },
  { t: 'Practise 10 a day', d: 'Each day you get 10 questions picked for your level, with a full solution and a faster method after every answer.', time: '12 minutes a day' },
  { t: 'Know when you are ready', d: 'See a readiness score for Deloitte, EY, ICICI, HUL and more, and the three topics that will raise it fastest.', time: 'Updates daily' },
]

const TILES: { cls: string; emo: string; t: string; d: string; wide?: boolean }[] = [
  { cls: 'ap-t-blue', emo: '🎯', t: 'Never too easy, never too hard', d: 'Get questions right and they get harder. Miss a few and they ease off. You always practise at the edge of what you can do.', wide: true },
  { cls: 'ap-t-peach', emo: '↺', t: 'Mistakes come back', d: 'A question you get wrong returns after 1, 3 and 7 days until you get it right.' },
  { cls: 'ap-t-green', emo: '💡', t: 'Know why you got it wrong', d: 'Every wrong option is a common mistake, explained in one line, so you stop repeating it.' },
  { cls: 'ap-t-lilac', emo: '⏱', t: 'Short mock tests', d: 'Start with a 15 minute mock, not a 60 minute exam. Each one ends with what to fix.' },
  { cls: 'ap-t-ink', emo: '📈', t: 'A score that tells the truth', d: 'Your level moves up when you get questions right and down when you miss. No fake progress.' },
]

const FAQS = [
  {
    q: 'Is it really free?',
    a: 'Yes. Every question, every solution, every mock test and every progress view is free. The only limit is the AI tutor, which can re-explain a question in your own words: 5 chats a month are free, and unlimited chats come with the ₹299 Resource Pack.',
  },
  {
    q: 'How is this different from IndiaBix or PDF question banks?',
    a: 'Question banks give you thousands of questions and no idea which ones matter for you. Apti finds your level in 8 questions, gives you practice at that level, and brings back your mistakes until you fix them. You spend 12 minutes on the right questions instead of 2 hours on random ones.',
  },
  {
    q: 'Who is it for?',
    a: 'Indian students preparing for placement and off-campus aptitude tests, especially BBA, BCom and other students aiming for consulting, finance, marketing and business roles, where the aptitude round is the first filter at companies like Deloitte, EY, ICICI and HUL.',
  },
  {
    q: 'What topics does it cover?',
    a: 'Quantitative aptitude (percentages, ratios, profit and loss, interest, time and work, speed and more), logical reasoning (series, coding, seating arrangements, blood relations, syllogisms), verbal ability (grammar, vocabulary, fill in the blanks, reading passages), data interpretation (tables, bar and line graphs, pie charts) and business case maths (market sizing, breakeven, growth, charts).',
  },
  {
    q: 'How do I start?',
    a: 'Sign in with Google or LinkedIn and answer 8 questions. In about two minutes you will know your level and your first focus area. Your first daily set starts right after.',
  },
]

const PREVIEW = [
  { k: 'A', t: '5% profit', s: 'ok' },
  { k: 'B', t: '15% profit', s: 'no' },
  { k: 'C', t: '5% loss', s: '' },
  { k: 'D', t: 'No profit, no loss', s: '' },
]

export default async function AptitudeLanding() {
  const topics = await getPublicTopics()
  const byDomain = new Map<string, typeof topics>()
  for (const t of topics) {
    const list = byDomain.get(t.domain) ?? []
    list.push(t)
    byDomain.set(t.domain, list)
  }

  return (
    <div className="bc">
      <BrandStyles />
      <style>{MOCK_CSS + APTI_CSS}</style>
      <BrandNav
        links={[
          { label: 'Free mock test', href: '/aptitude/free-mock-test' },
          { label: 'Topics', href: '#topics' },
          { label: 'Company patterns', href: '/aptitude/companies' },
        ]}
        cta={<Link href="/login?next=/practice" className="bc-btn bc-btn-primary bc-btn-sm">Start free</Link>}
      />

      {/* hero */}
      <header className="bc-wrap mp-hero">
        <div className="mp-hero-grid">
          <div>
            <Label live>Free forever · for placement tests</Label>
            <h1 className="mp-h1">Aptitude practice that <span className="bc-mark">meets you at your level</span></h1>
            <p className="bc-lead">
              10 questions a day, picked for you. Get one wrong and it comes back until you get it right.
              Made for BBA, BCom and every fresher facing an aptitude round.
            </p>
            <div className="bc-cta-row">
              <Link href="/login?next=/practice" className="bc-btn bc-btn-primary bc-btn-lg">Find my level, free →</Link>
              <Link href="/aptitude/free-mock-test" className="bc-btn bc-btn-outline bc-btn-lg">Free mock test, no signup</Link>
            </div>
            <p className="bc-fine">Sign in with Google or LinkedIn · 12 minutes a day · No payment needed</p>
          </div>
          <div className="ap-preview" aria-label="Example question from Apti">
            <div className="ap-pv-top"><span>Percentages · Question 3 of 10</span><span>0:41</span></div>
            <p className="ap-pv-q">A shopkeeper marks up 40% and then gives a 25% discount. What is his overall profit?</p>
            {PREVIEW.map((o) => (
              <div key={o.k} className={`ap-pv-o ${o.s}`}>
                <b>{o.s === 'ok' ? '✓' : o.s === 'no' ? '✕' : o.k}</b>{o.t}
                {o.s === 'ok' && <span className="tag">Correct</span>}
                {o.s === 'no' && <span className="tag">Your answer</span>}
              </div>
            ))}
            <div className="ap-pv-trap">Common mistake: you did 40 minus 25. Percentages on different bases multiply: 1.4 × 0.75 = 1.05, so 5% profit.</div>
            <div className="ap-pv-lvl"><span>Quant level</span><b>1,287 ▲ 12</b></div>
          </div>
        </div>
      </header>

      {/* how it works */}
      <section className="bc-wrap mp-sec">
        <Label>How it works</Label>
        <h2 className="mp-h2">Three steps. <span className="bc-mark">No syllabus to plan.</span></h2>
        <p className="mp-p">You don&apos;t need to decide what to study. Apti picks it for you every day.</p>
        <div className="ap-steps">
          {STEPS.map((s, i) => (
            <div key={s.t} className="ap-step">
              <span className="ap-step-n">{i + 1}</span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
              <span className="ap-time">{s.time}</span>
            </div>
          ))}
        </div>
      </section>

      {/* what makes it different */}
      <section className="bc-wrap mp-sec">
        <Label>Why it works</Label>
        <h2 className="mp-h2">Practice that remembers what you got wrong</h2>
        <div className="ap-bento" style={{ marginTop: 22 }}>
          {TILES.map((t) => (
            <div key={t.t} className={`ap-tile ${t.cls}${t.wide ? ' ap-wide' : ''}`}>
              <span className="ap-emo">{t.emo}</span>
              <h3>{t.t}</h3>
              <p>{t.d}</p>
            </div>
          ))}
          <Link href="/aptitude/companies" className="ap-tile ap-t-paper" style={{ gridColumn: "1 / -1", minHeight: 0 }}>
            <span className="ap-emo">🏢</span>
            <h3>&ldquo;Am I ready for Deloitte?&rdquo;</h3>
            <p>One readiness number per company, based on what its test actually asks. See all patterns →</p>
          </Link>
        </div>
      </section>

      {/* topics */}
      {topics.length > 0 && (
        <section id="topics" className="bc-wrap mp-sec">
          <Label>Browse by topic</Label>
          <h2 className="mp-h2">Pick a topic, try real questions free</h2>
          <p className="mp-p">Every topic page has solved questions you can answer right there, no signup.</p>
          {[...byDomain.entries()].map(([domain, list]) => (
            <div key={domain}>
              <p className="mp-dom">{DOMAIN_LABELS[domain] ?? domain}</p>
              <div className="mp-chips">
                {list.map((t) => (
                  <Link key={t.slug} href={`/aptitude/${t.slug}`} className="mp-chip">{t.name}</Link>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* companies + vendors */}
      <section className="bc-wrap mp-sec">
        <div className="ap-cols">
          <div className="ap-card">
            <Label>Company test patterns</Label>
            <h2 className="mp-h2" style={{ fontSize: 28 }}>Know what your target company tests</h2>
            <p className="mp-p" style={{ fontSize: 15 }}>Sections, time limits, negative marking and the topics each company leans on.</p>
            <div className="mp-chips">
              {COMPANIES.map((c) => (
                <Link key={c.slug} href={`/aptitude/companies/${c.slug}`} className="mp-chip">{c.name}</Link>
              ))}
            </div>
            <p className="mp-p" style={{ marginTop: 16, marginBottom: 0 }}><Link href="/aptitude/companies">All company patterns →</Link></p>
          </div>
          <div className="ap-card">
            <Label>Test platforms</Label>
            <h2 className="mp-h2" style={{ fontSize: 28 }}>Know the test platform</h2>
            <p className="mp-p" style={{ fontSize: 15 }}>AMCAT adapts and never lets you go back. eLitmus cuts marks for wrong answers. Know the rules before you sit.</p>
            <div className="mp-chips">
              {VENDORS.map((v) => (
                <Link key={v.slug} href={`/aptitude/vendors/${v.slug}`} className="mp-chip">{v.name}</Link>
              ))}
            </div>
            <p className="mp-p" style={{ marginTop: 16, marginBottom: 0 }}><Link href="/aptitude/vendors">All test platforms →</Link></p>
          </div>
        </div>
      </section>

      {/* idea */}
      <section className="bc-wrap mp-sec">
        <div className="ap-quote">
          <p>&ldquo;Most students don&apos;t fail aptitude tests because they are bad at maths. They fail because they practised randomly and never found out why they miss.&rdquo;</p>
          <span>The idea Apti is built on</span>
        </div>
      </section>

      {/* faq */}
      <section className="mp-wrap mp-sec">
        <Label>FAQ</Label>
        <h2 className="mp-h2">Questions students ask</h2>
        <BrandFaq items={FAQS} />
      </section>

      {/* final */}
      <section className="mp-wrap" style={{ paddingBottom: 96 }}>
        <div className="mp-final">
          <h2>Your first test is closer than it feels. <span>Start with 8 questions.</span></h2>
          <p>In two minutes you will know your level, your weak spots and exactly where to begin. Free.</p>
          <Link href="/login?next=/practice" className="bc-btn bc-btn-white bc-btn-lg">Find my level →</Link>
          <p style={{ marginTop: 18, fontSize: 14.5 }}>
            Applying off campus too? <Link href="/job-tracker" style={{ textDecoration: 'underline' }}>Track every application with the free Job Tracker</Link>
          </p>
        </div>
      </section>

      <BrandFooter />

      <div className="bc-mbar">
        <Link href="/login?next=/practice" className="bc-btn bc-btn-primary" style={{ flex: 1 }}>Start free</Link>
        <Link href="/aptitude/free-mock-test" className="bc-btn bc-btn-outline">Mock test</Link>
      </div>
    </div>
  )
}
