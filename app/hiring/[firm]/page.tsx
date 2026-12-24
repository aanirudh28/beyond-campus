import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BrandStyles, BrandNav, BrandFooter, Label } from '@/app/components/brand'
import { FIRMS, firmBySlug, firmThemeStyle, WHATSAPP_COMMUNITY_URL } from '@/lib/hiring'
import { HIRING_CSS } from '../styles'

export function generateStaticParams() {
  return FIRMS.map(f => ({ firm: f.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ firm: string }> }): Promise<Metadata> {
  const firm = firmBySlug((await params).firm)
  if (!firm) return {}
  const url = `https://www.beyond-campus.in/hiring/${firm.slug}`
  return {
    title: `${firm.seoTitle} | Beyond Campus`,
    description: firm.seoDescription,
    alternates: { canonical: url },
    openGraph: { title: firm.seoTitle, description: firm.seoDescription, url, type: 'article' },
  }
}

const Lock = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
)

export default async function FirmGuidePage({ params }: { params: Promise<{ firm: string }> }) {
  const firm = firmBySlug((await params).firm)
  if (!firm) notFound()
  const roomHref = `/hiring/${firm.slug}/forum`
  const applyUrl = firm.sources[0]?.url
  const inside = [
    ...(firm.resources || []).map(r => r.title),
    'A day-by-day prep plan to your first case round',
    'How the case round works, part by part, with examples',
    ...(firm.theme ? ['A 90-second video script framework'] : []),
    'Answers from our mentors to your own questions',
  ]
  const n = (i: number) => String(i + (firm.tracks ? 2 : 1)).padStart(2, '0')

  return (
    <div className={`bc${firm.theme ? ' hg-themed' : ''}`} style={firmThemeStyle(firm)}>
      <BrandStyles />
      <style>{HIRING_CSS}</style>
      <BrandNav
        links={[{ label: 'Hiring guides', href: '/hiring' }, { label: 'Jobs', href: '/jobs' }, { label: 'Placement Cohort', href: '/cohort' }]}
        cta={<Link href={roomHref} className="bc-btn bc-btn-primary bc-btn-sm">Enter the {firm.name} room</Link>}
      />

      <header className="bc-wrap hg-hero">
        <div className="hg-hero-grid">
          <div>
            {firm.theme?.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={firm.theme.logo} alt={`${firm.name} logo`} className="hg-firmlogo" />
            )}
            <Label>Hiring guide · Updated {firm.updated}</Label>
            <h1 className="hg-h1">How <span className="bc-mark">{firm.name}</span> hires</h1>
            <p className="hg-intro">{firm.intro}</p>
            <div className="bc-cta-row">
              {applyUrl && <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-primary bc-btn-lg">Apply on {firm.name}&apos;s site</a>}
              <Link href={roomHref} className="bc-btn bc-btn-outline bc-btn-lg">Enter the {firm.name} room</Link>
            </div>
          </div>

          <aside className="hg-glance" aria-label="At a glance">
            <div className="hg-glance-status">
              {firm.status.open ? <span className="bc-live" aria-hidden /> : <span className="hg-dot-off" aria-hidden />}
              <span>{firm.status.text}</span>
            </div>
            <div className="hg-glance-grid">
              {firm.glance.map(g => (
                <div key={g.label} className="hg-glance-cell">
                  <div className="hg-glance-l">{g.label}</div>
                  <div className="hg-glance-v">{g.value}</div>
                  {g.sub && <div className="hg-glance-s">{g.sub}</div>}
                </div>
              ))}
            </div>
          </aside>
        </div>
      </header>

      {firm.tracks && (
        <section className="bc-wrap hg-section">
          <div className="hg-sec-head">
            <span className="hg-kicker">01</span>
            <h2 className="hg-h2">Who can apply</h2>
          </div>
          <div className="hg-tracks">
            {firm.tracks.map(t => (
              <div key={t.title} className="bc-card hg-track">
                <div className="hg-track-t">{t.title}</div>
                <div className="hg-track-need">{t.need}</div>
                <ul className="hg-checks">{t.points.map(p => <li key={p}>{p}</li>)}</ul>
              </div>
            ))}
          </div>
          {firm.notEligible && <p className="hg-note">{firm.notEligible}</p>}
        </section>
      )}

      <section className="bc-wrap hg-section">
        <div className="hg-sec-head">
          <span className="hg-kicker">{n(0)}</span>
          <h2 className="hg-h2">The process</h2>
        </div>
        <ol className="hg-timeline">
          {firm.steps.map((s, i) => (
            <li key={i} className="hg-tl">
              <div className="hg-tl-when">{s.when || `Step ${i + 1}`}</div>
              <div className="hg-tl-dot" aria-hidden>{i + 1}</div>
              <div className="hg-tl-body">
                <h3>{s.title}</h3>
                <p>{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        {firm.stepsNote && <p className="hg-fineprint">{firm.stepsNote}</p>}
      </section>

      <section className="bc-wrap hg-section">
        <div className="hg-sec-head">
          <span className="hg-kicker">{n(1)}</span>
          <h2 className="hg-h2">What they look for</h2>
        </div>
        <div className="hg-traits">
          {firm.lookFor.map(l => <div key={l} className="hg-trait">{l}</div>)}
        </div>
      </section>

      <section className="bc-wrap hg-section">
        <div className="hg-sec-head">
          <span className="hg-kicker">{n(2)}</span>
          <h2 className="hg-h2">How to prepare</h2>
        </div>
        <div className="hg-tips">
          {firm.tips.map((t, i) => (
            <div key={t.title} className="hg-tip">
              <span className="hg-tip-n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{t.title}</h3>
              <p>{t.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bc-wrap hg-section">
        <div className="hg-room">
          <div>
            <div className="hg-room-k">For Placement Cohort members</div>
            <h2 className="hg-room-h">Inside the {firm.name} room</h2>
            <p>Everything on this page, plus the material and help that get you through the case rounds.</p>
            <div className="bc-cta-row">
              <Link href={roomHref} className="bc-btn bc-btn-white">Enter the room</Link>
              <a href={WHATSAPP_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-ghost">Not a member? Join our WhatsApp</a>
            </div>
          </div>
          <ul className="hg-room-list">
            {inside.map(x => <li key={x}><Lock />{x}</li>)}
          </ul>
        </div>
      </section>

      <section className="bc-wrap hg-section" style={{ paddingTop: 8 }}>
        <div className="hg-sources">
          <strong>Sources:</strong>{' '}
          {firm.sources.map((s, i) => (
            <span key={s.label}>{i > 0 && ' · '}{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a> : s.label}</span>
          ))}
          <p className="hg-disclaimer">An independent guide by Beyond Campus. We are not affiliated with or endorsed by {firm.name}; its name and logo are used only to identify the firm. Apply only through {firm.name}&apos;s official site.</p>
        </div>
      </section>

      <BrandFooter />
    </div>
  )
}
