import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { marked } from 'marked'
import { getAllGuides, getGuide, type Guide } from '@/lib/guides'
import { BrandStyles, BrandNav, BrandFooter, Label } from '@/app/components/brand'
import { GUIDE_CSS } from '../styles'
import { GuideProgress, GuideToc, type TocItem } from '../GuideChrome'

export function generateStaticParams() {
  return getAllGuides().map(g => ({ slug: g.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const guide = getGuide((await params).slug)
  if (!guide) return {}
  const url = `https://www.beyond-campus.in/guides/${guide.slug}`
  return {
    title: `${guide.seoTitle} | Beyond Campus`,
    description: guide.description,
    alternates: { canonical: url },
    openGraph: {
      title: guide.seoTitle,
      description: guide.description,
      url,
      type: 'article',
    },
  }
}

/* ---------- per-guide conversion settings ---------- */

interface Nudge { icon: string; kicker: string; title: string; body: string; href: string; label: string }
interface Extras { mark?: string; nudge: Nudge; internship?: boolean }

const ROAST: Nudge = {
  icon: '🔥', kicker: 'Free · 60 seconds', title: 'Is your resume getting you shortlisted?',
  body: 'Upload it and get an honest, line-by-line review before you send another application.',
  href: '/resources/resume-roast', label: 'Roast my resume',
}
const MOCK: Nudge = {
  icon: '⏱️', kicker: 'Free · 20 minutes', title: 'Take the free placement aptitude mock test',
  body: '15 questions, a real timer, your score by section and full solutions.',
  href: '/aptitude/free-mock-test', label: 'Start the mock',
}

const EXTRAS: Record<string, Extras> = {
  'cold-email-to-hr-for-internship': {
    mark: 'Get Replies',
    nudge: { icon: '👀', kicker: 'Free tool', title: 'Know when the recruiter opens your email', body: 'Track opens on your cold emails in Gmail, free and with no extension.', href: '/read-receipts', label: 'Track my emails' },
    internship: true,
  },
  'consulting-internship-without-an-iim': {
    mark: 'Without an IIM Tag',
    nudge: { icon: '📚', kicker: 'Free · PDF', title: 'Get the IIM casebooks and the SRCC guesstimates book', body: 'The exact books consulting candidates prepare from, free to download.', href: '/resources/consulting', label: 'Get the casebooks' },
  },
  'founders-office-roles-for-freshers': {
    mark: "Founder's Office",
    nudge: { icon: '🚀', kicker: 'Live openings', title: "See today's Founder's Office roles for freshers", body: 'Curated, entry-level and open to students in India.', href: '/jobs/founders-office', label: 'See the roles' },
  },
  'guesstimate-questions-with-answers': {
    mark: 'with Answers',
    nudge: { icon: '📘', kicker: 'Free · PDF', title: 'Practise with the SRCC Guesstimates Book', body: 'Six volumes of solved guesstimates, plus the IIM casebooks for full cases.', href: '/resources/consulting', label: 'Download free' },
  },
  'how-to-know-if-someone-read-your-email': {
    mark: 'Read Your Email',
    nudge: { icon: '👀', kicker: 'Free tool', title: 'Track your next email in 30 seconds', body: 'See when it is opened. Free, and nothing to install.', href: '/read-receipts', label: 'Try it free' },
    internship: true,
  },
  'job-application-tracker': {
    mark: 'Job Application Tracker',
    nudge: { icon: '✅', kicker: 'Free · unlimited', title: 'Prefer an app to a spreadsheet?', body: 'The Beyond Campus tracker reminds you who to follow up with, every morning.', href: '/job-tracker', label: 'Open the tracker' },
  },
  'how-to-get-an-off-campus-internship-in-india': {
    mark: 'Off-Campus Internship',
    nudge: ROAST,
    internship: true,
  },
  'how-to-get-off-campus-placement': {
    mark: 'Off-Campus Placement',
    nudge: MOCK,
  },
}

/* ---------- html helpers ---------- */

const decode = (s: string) =>
  s.replace(/&#39;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const plain = (s: string) => decode(s.replace(/<[^>]+>/g, '')).trim()
const slugify = (s: string) =>
  plain(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)

function prepare(html: string) {
  // 1. Lift the opening paragraph into the "short answer" card.
  let lead = ''
  const m = html.match(/^\s*<p>([\s\S]*?)<\/p>\s*/)
  if (m) {
    lead = m[1]
    html = html.slice(m[0].length)
  }
  // 2. Anchor every h2 so the contents list can link to it.
  const toc: TocItem[] = []
  const seen = new Set<string>()
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner: string) => {
    let id = slugify(inner) || 'section'
    while (seen.has(id)) id += '-2'
    seen.add(id)
    toc.push({ id, text: plain(inner) })
    return `<h2 id="${id}">${inner}</h2>`
  })
  // 3. Tables scroll sideways on phones instead of squashing.
  html = html.replace(/<table>/g, '<div class="gd-table"><table>').replace(/<\/table>/g, '</table></div>')
  // 4. Split around the middle section for the in-article nudge.
  let first = html
  let second = ''
  if (toc.length >= 4) {
    const target = toc[Math.floor(toc.length / 2)].id
    const at = html.indexOf(`<h2 id="${target}">`)
    if (at > 0) {
      first = html.slice(0, at)
      second = html.slice(at)
    }
  }
  return { lead, toc, first, second }
}

function Title({ guide, mark }: { guide: Guide; mark?: string }) {
  const at = mark ? guide.title.indexOf(mark) : -1
  if (!mark || at < 0) return <>{guide.title}</>
  return (
    <>
      {guide.title.slice(0, at)}
      <span className="bc-mark">{mark}</span>
      {guide.title.slice(at + mark.length)}
    </>
  )
}

const Check = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".18" /><path d="M6 10.4 8.7 13 14 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

const TILE_TONES = ['gd-t-blue', 'gd-t-peach', 'gd-t-ink']

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = getGuide((await params).slug)
  if (!guide) notFound()

  const extras: Extras = EXTRAS[guide.slug] ?? { nudge: ROAST }
  const nudge = extras.nudge
  const html = await marked.parse(guide.md)
  const { lead, toc, first, second } = prepare(html)
  const others = getAllGuides().filter(g => g.slug !== guide.slug).slice(0, 3)
  const url = `https://www.beyond-campus.in/guides/${guide.slug}`
  const updated = new Date(guide.dateModified + 'T00:00:00Z').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
  const isDefinition = /^\s*<strong>/.test(lead)
  const cohort = extras.internship
    ? { href: '/summer', name: 'Internship Cohort' }
    : { href: '/cohort', name: 'Placement Cohort' }

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    datePublished: guide.datePublished,
    dateModified: guide.dateModified,
    mainEntityOfPage: url,
    image: 'https://www.beyond-campus.in/opengraph-image',
    author: { '@type': 'Person', name: 'Anirudh Agarwal', url: 'https://www.beyond-campus.in' },
    publisher: {
      '@type': 'Organization',
      name: 'Beyond Campus',
      url: 'https://www.beyond-campus.in',
      logo: { '@type': 'ImageObject', url: 'https://www.beyond-campus.in/icon.svg' },
    },
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Guides', item: 'https://www.beyond-campus.in/guides' },
      { '@type': 'ListItem', position: 2, name: guide.title, item: url },
    ],
  }

  return (
    <div className="bc">
      <BrandStyles />
      <style>{GUIDE_CSS}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <GuideProgress items={toc} />
      <BrandNav
        links={[{ label: 'Guides', href: '/guides' }, { label: 'Jobs', href: '/jobs' }, { label: 'Placement Cohort', href: '/cohort' }]}
        cta={<Link href={nudge.href} className="bc-btn bc-btn-primary bc-btn-sm">{nudge.label}</Link>}
      />

      <header className="bc-wrap gd-hero">
        <nav className="gd-crumbs" aria-label="Breadcrumb">
          <Link href="/guides">Guides</Link><span>/</span><span>{guide.category.toLowerCase()}</span>
        </nav>
        <div className="gd-hero-grid">
          <div>
            <Label>{guide.category} · {guide.readMinutes} min read</Label>
            <h1 className="gd-h1"><Title guide={guide} mark={extras.mark} /></h1>
            <div className="gd-by">
              <span className="gd-av" aria-hidden>A</span>
              <div>
                <strong>Anirudh Agarwal</strong>
                <span>Founder, Beyond Campus</span>
              </div>
            </div>
            <div className="gd-pills">
              <span className="gd-pill"><span className="bc-live" aria-hidden />Updated {updated}</span>
              <span className="gd-pill">{toc.length} sections</span>
              <span className="gd-pill">Free, no sign-up</span>
            </div>
          </div>
          {lead ? (
            <aside className="gd-answer">
              <div className="gd-answer-k">{isDefinition ? 'The short answer' : 'Start here'}</div>
              <p dangerouslySetInnerHTML={{ __html: lead }} />
            </aside>
          ) : null}
        </div>
      </header>

      <div className="bc-wrap gd-grid">
        <article id="gd-article" className="gd-main">
          {toc.length > 2 ? (
            <details className="gd-mtoc">
              <summary>In this guide ({toc.length} sections)</summary>
              <ol>
                {toc.map(t => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}
              </ol>
            </details>
          ) : null}

          <div className="gd-prose" dangerouslySetInnerHTML={{ __html: first }} />

          {second ? (
            <>
              <aside className="gd-nudge">
                <span className="gd-nudge-i" aria-hidden>{nudge.icon}</span>
                <div>
                  <div className="gd-nudge-k">{nudge.kicker}</div>
                  <h3>{nudge.title}</h3>
                  <p>{nudge.body}</p>
                </div>
                <Link href={nudge.href} className="bc-btn bc-btn-primary">{nudge.label} →</Link>
              </aside>
              <div className="gd-prose" dangerouslySetInnerHTML={{ __html: second }} />
            </>
          ) : null}

          <div className="gd-done">
            <span className="gd-done-i"><svg width="18" height="18" viewBox="0 0 12 12" fill="none" aria-hidden><path d="M2.5 6.2 5 8.5l4.5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            <div>
              <strong>You finished the guide.</strong>
              <span>Most readers stop halfway. The next step is to put it into practice this week.</span>
            </div>
          </div>

          <section className="gd-room" aria-label={cohort.name}>
            <div>
              <div className="gd-room-k">{cohort.name} · Beyond Campus</div>
              <h2 className="gd-room-h">Want us to run this <span>with you?</span></h2>
              <p>Everything in this guide, done with a mentor beside you: the targets, the resume, the outreach and the interview prep.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link href={cohort.href} className="bc-btn bc-btn-white">See the {cohort.name} →</Link>
                <Link href={nudge.href} className="bc-btn bc-btn-ghost">{nudge.label}</Link>
              </div>
            </div>
            <ul className="gd-room-list">
              <li><Check />A personalised list of companies to target</li>
              <li><Check />A resume rebuilt for the roles you want</li>
              <li><Check />Mentor-led interview and case prep</li>
              <li><Check />Warm introductions where we have them</li>
            </ul>
          </section>
          <div className="gd-proof">
            <span>Students we have worked with have landed offers at</span>
            <b>EY</b><b>Blinkit</b><b>Times of India</b><span>and dozens of startups.</span>
          </div>
        </article>

        <aside className="gd-side">
          {toc.length > 2 ? <GuideToc items={toc} /> : null}
          <div className="gd-side-cta">
            <h3>{nudge.title}</h3>
            <p>{nudge.body}</p>
            <Link href={nudge.href} className="bc-btn bc-btn-white bc-btn-sm">{nudge.label} →</Link>
          </div>
        </aside>
      </div>

      {others.length > 0 ? (
        <section className="bc-section-tint" style={{ padding: '64px 0 80px' }}>
          <div className="bc-wrap">
            <Label>Keep reading</Label>
            <div className="gd-tiles">
              {others.map((g, i) => (
                <Link key={g.slug} href={`/guides/${g.slug}`} className={`gd-tile ${TILE_TONES[i % TILE_TONES.length]}`}>
                  <div>
                    <div className="gd-tile-k">{g.category} · {g.readMinutes} min</div>
                    <h3>{g.title}</h3>
                  </div>
                  <div className="gd-tile-f"><span>Read the guide</span><span aria-hidden>→</span></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <BrandFooter />

      <div className="bc-mbar">
        <Link href={nudge.href} className="bc-btn bc-btn-primary" style={{ flex: 1 }}>{nudge.label}</Link>
        <Link href={cohort.href} className="bc-btn bc-btn-outline">Cohort</Link>
      </div>
    </div>
  )
}
