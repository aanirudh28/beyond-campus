import type { Metadata } from 'next'
import Link from 'next/link'
import { BrandStyles, BrandNav, BrandFooter, Label } from '@/app/components/brand'
import { FIRMS } from '@/lib/hiring'
import { HIRING_CSS } from './styles'

export const metadata: Metadata = {
  title: 'Hiring Process Guides: Samagra, Dalberg and more | Beyond Campus',
  description: 'How impact and governance consulting firms hire: rounds, case interviews, timelines and how to prepare, checked against each firm\'s own pages.',
  alternates: { canonical: 'https://www.beyond-campus.in/hiring' },
}

export default function HiringIndexPage() {
  return (
    <div className="bc">
      <BrandStyles />
      <style>{HIRING_CSS}</style>
      <BrandNav
        links={[{ label: 'Jobs', href: '/jobs' }, { label: 'Placement Cohort', href: '/cohort' }]}
        cta={<Link href="/cohort" className="bc-btn bc-btn-primary bc-btn-sm">Join the cohort</Link>}
      />
      <header className="bc-wrap hg-hero">
        <Label>Hiring guides</Label>
        <h1 className="hg-h1">How top firms <span className="bc-mark">actually hire</span></h1>
        <p className="bc-lead">Rounds, timelines and what each firm tests, checked against their own pages, with prep advice from our mentors.</p>
      </header>
      <section className="bc-wrap hg-section" style={{ paddingTop: 0 }}>
        <div className="hg-firms">
          {FIRMS.map(f => (
            <Link key={f.slug} href={`/hiring/${f.slug}`} className="bc-card hg-firm">
              <div className="hg-fact-l" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {f.status.open ? <><span className="bc-live" aria-hidden />Applications open</> : 'Guide'}
              </div>
              <div className="bc-h3" style={{ margin: '4px 0 8px' }}>{f.name}</div>
              <p className="bc-muted" style={{ fontSize: 15.5, lineHeight: 1.55 }}>{f.short}</p>
            </Link>
          ))}
        </div>
      </section>
      <BrandFooter />
    </div>
  )
}
