import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BrandStyles, BrandNav, BrandFaq, BrandFooter, Label } from '@/app/components/brand'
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

export default async function FirmGuidePage({ params }: { params: Promise<{ firm: string }> }) {
  const firm = firmBySlug((await params).firm)
  if (!firm) notFound()
  const forumHref = `/hiring/${firm.slug}/forum`
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: firm.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }

  return (
    <div className={`bc${firm.theme ? ' hg-themed' : ''}`} style={firmThemeStyle(firm)}>
      <BrandStyles />
      <style>{HIRING_CSS}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <BrandNav
        links={[{ label: 'Hiring guides', href: '/hiring' }, { label: 'Jobs', href: '/jobs' }, { label: 'Placement Cohort', href: '/cohort' }]}
        cta={<Link href={forumHref} className="bc-btn bc-btn-primary bc-btn-sm">Ask in the forum</Link>}
      />

      <header className="bc-wrap hg-hero">
        {firm.theme?.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={firm.theme.logo} alt={`${firm.name} logo`} className="hg-firmlogo" />
        )}
        <Label>Hiring guide · checked {firm.asOf}</Label>
        <h1 className="hg-h1">How <span className="bc-mark">{firm.name}</span> hires</h1>
        <p className="bc-lead" style={{ maxWidth: 680 }}>{firm.intro}</p>
        <div className="hg-status">
          {firm.status.open ? <span className="bc-live" aria-hidden /> : <span className="hg-dot-off" aria-hidden />}
          <span>{firm.status.text}</span>
        </div>
        {firm.deadline && <div><span className="hg-deadline">{firm.deadline}</span></div>}
        <div className="bc-cta-row">
          <Link href={forumHref} className="bc-btn bc-btn-primary bc-btn-lg">Ask your doubts in the {firm.name} forum</Link>
          <a href={firm.sources[0].url} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-outline bc-btn-lg">Apply on {firm.name}&apos;s site</a>
        </div>
        <p className="bc-fine">The forum is for Beyond Campus cohort members.</p>
      </header>

      <section className="bc-wrap hg-section">
        <div className="hg-facts">
          {firm.facts.map(f => (
            <div key={f.label} className="bc-card hg-fact">
              <div className="hg-fact-l">{f.label}</div>
              <div className="hg-fact-v">{f.value}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bc-wrap hg-section">
        <h2 className="hg-h2">The selection process</h2>
        <div className="hg-steps">
          {firm.steps.map((s, i) => (
            <div key={s.title} className="bc-card hg-step">
              <div className="hg-num">{i + 1}</div>
              <div>
                {s.when && <span className="hg-when">{s.when}</span>}
                <h3>
                  {s.title}
                  {s.source === 'official' && <span className="hg-tag hg-tag-official">From {firm.name}</span>}
                  {s.source === 'reported' && <span className="hg-tag hg-tag-reported">Reported by candidates</span>}
                </h3>
                <p>{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bc-wrap hg-section">
        <div className="hg-two">
          <div>
            <h2 className="hg-h2">What they look for</h2>
            <ul className="hg-list">{firm.lookFor.map(l => <li key={l}>{l}</li>)}</ul>
          </div>
          <div>
            <h2 className="hg-h2">How to prepare</h2>
            <div className="hg-tips">
              {firm.tips.map(t => (
                <div key={t.title} className="bc-card hg-tip">
                  <h3>{t.title}</h3>
                  <p>{t.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bc-wrap hg-section">
        <h2 className="hg-h2">Common questions</h2>
        <div style={{ maxWidth: 860 }}><BrandFaq items={firm.faq} /></div>
      </section>

      <section className="bc-wrap hg-section">
        <div className="hg-band">
          <h2 className="hg-h2" style={{ marginBottom: 0 }}>Have a question that isn&apos;t here?</h2>
          <p>Cohort members get a private {firm.name} forum to ask about their own application, answered by Anirudh and our mentors. Not in the cohort yet? Join our free WhatsApp community for openings and updates.</p>
          <div className="bc-cta-row">
            <Link href={forumHref} className="bc-btn bc-btn-white">Open the {firm.name} forum</Link>
            <a href={WHATSAPP_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="bc-btn bc-btn-ghost">Join the WhatsApp community</a>
          </div>
        </div>
      </section>

      <section className="bc-wrap hg-section" style={{ paddingTop: 8 }}>
        <div className="hg-sources">
          <strong>Sources.</strong> Steps marked &quot;From {firm.name}&quot; come from the firm&apos;s own pages; others are reported by past candidates and may change between cycles.{' '}
          {firm.sources.map((s, i) => (
            <span key={s.label}>{i > 0 && ' · '}{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a> : s.label}</span>
          ))}
          <p className="hg-disclaimer">This is an independent guide written by Beyond Campus. We are not affiliated with or endorsed by {firm.name}; the {firm.name} name and logo belong to {firm.name} and are used only to identify the firm. Apply only through {firm.name}&apos;s official site.</p>
        </div>
      </section>

      <BrandFooter />
    </div>
  )
}
