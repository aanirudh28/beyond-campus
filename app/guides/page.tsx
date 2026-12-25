import type { Metadata } from 'next'
import Link from 'next/link'
import { getAllGuides } from '@/lib/guides'
import { BrandStyles, BrandNav, BrandFooter, Label } from '@/app/components/brand'
import { GUIDE_CSS } from './styles'

export const metadata: Metadata = {
  title: 'Career Guides for Off-Campus Job Hunting in India | Beyond Campus',
  description:
    'In-depth, no-fluff guides for students hunting off-campus: off-campus placements and internships, cold emails that get replies, guesstimates, consulting without an IIM, Founder\'s Office roles and job application trackers.',
  alternates: { canonical: 'https://www.beyond-campus.in/guides' },
  openGraph: {
    title: 'Career Guides for Off-Campus Job Hunting in India',
    description:
      'No-fluff guides: off-campus placements, cold emails that get replies, guesstimates, consulting without an IIM, Founder\'s Office roles.',
    url: 'https://www.beyond-campus.in/guides',
  },
}

const TONES = ['gd-t-blue', 'gd-t-ink', 'gd-t-peach', 'gd-t-lilac', 'gd-t-green', 'gd-t-paper', 'gd-t-peach', 'gd-t-lilac']

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".18" /><path d="M6 10.4 8.7 13 14 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

export default function GuidesPage() {
  const guides = getAllGuides()
  const latest = guides.reduce((a, g) => (g.dateModified > a ? g.dateModified : a), '')
  const updated = latest
    ? new Date(latest + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    : ''

  return (
    <div className="bc">
      <BrandStyles />
      <style>{GUIDE_CSS}</style>
      <BrandNav
        links={[{ label: 'Jobs', href: '/jobs' }, { label: 'Free tools', href: '/free' }, { label: 'Placement Cohort', href: '/cohort' }]}
        cta={<Link href="/resources/resume-roast" className="bc-btn bc-btn-primary bc-btn-sm">Free resume roast</Link>}
      />

      <header className="bc-wrap gx-hero">
        <Label live>Field-tested · Free · {updated ? `Updated ${updated}` : 'Updated regularly'}</Label>
        <h1 className="gx-h1">Guides for the <span className="bc-mark">off-campus</span> job hunt</h1>
        <p className="bc-lead">
          The actual playbooks we run with students: the same systems behind offers at EY, Blinkit,
          Times of India and dozens of startups. Read one tonight, use it tomorrow.
        </p>
        <div className="gd-pills">
          <span className="gd-pill">{guides.length} guides</span>
          <span className="gd-pill">No sign-up</span>
          <span className="gd-pill">Templates, tables and worked examples</span>
        </div>
      </header>

      <section className="bc-wrap gx-grid" aria-label="All guides">
        {guides.map((g, i) => (
          <Link
            key={g.slug}
            href={`/guides/${g.slug}`}
            className={`gd-tile ${TONES[i % TONES.length]}${i === 0 ? ' big' : ''}`}
          >
            <div>
              <div className="gd-tile-k">{i === 0 ? 'New · ' : ''}{g.category} · {g.readMinutes} min read</div>
              <h3>{g.title}</h3>
              {i === 0 ? <p>{g.description}</p> : null}
            </div>
            <div className="gd-tile-f"><span>Read the guide</span><span aria-hidden>→</span></div>
          </Link>
        ))}
      </section>

      <section className="bc-wrap" style={{ paddingBottom: 96 }}>
        <div className="gd-room">
          <div>
            <div className="gd-room-k">Placement Cohort · Beyond Campus</div>
            <h2 className="gd-room-h">Reading is step one. <span>Let&apos;s do it together.</span></h2>
            <p>The guides give you the system. The cohort gives you a mentor who runs it with you until you have the offer.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/cohort" className="bc-btn bc-btn-white">See the Placement Cohort →</Link>
              <Link href="/free" className="bc-btn bc-btn-ghost">All free resources</Link>
            </div>
          </div>
          <ul className="gd-room-list">
            <li><Check />A personalised list of companies to target</li>
            <li><Check />A resume rebuilt for the roles you want</li>
            <li><Check />Mentor-led interview and case prep</li>
            <li><Check />Warm introductions where we have them</li>
          </ul>
        </div>
      </section>

      <BrandFooter />

      <div className="bc-mbar">
        <Link href="/resources/resume-roast" className="bc-btn bc-btn-primary" style={{ flex: 1 }}>Free resume roast</Link>
        <Link href="/cohort" className="bc-btn bc-btn-outline">Cohort</Link>
      </div>
    </div>
  )
}
