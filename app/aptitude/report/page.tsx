import type { Metadata } from 'next'
import Link from 'next/link'
import { COMPANIES } from '@/lib/apti-companies'
import { BrandStyles, BrandNav, BrandFooter } from '@/app/components/brand'
import ReportForm from './ReportForm'

export const metadata: Metadata = {
  title: 'Took a campus test? Tell us what was in it | Apti',
  description: 'Two minutes, no name or email. Help the next batch know what the test looks like for their course.',
  robots: { index: false },
}

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ company?: string | string[] }> }) {
  const { company } = await searchParams
  const picked = COMPANIES.find((c) => c.slug === company)
  return (
    <div className="bc">
      <BrandStyles />
      <BrandNav
        links={[
          { label: 'Aptitude home', href: '/aptitude' },
          { label: 'Free mock test', href: '/aptitude/free-mock-test' },
          { label: 'Company patterns', href: '/aptitude/companies' },
        ]}
        cta={<Link href="/login?next=/practice" className="bc-btn bc-btn-primary bc-btn-sm">Start free</Link>}
      />
      <main style={{ maxWidth: 640, margin: '0 auto', padding: '44px 20px 80px' }}>
        <h1 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 'clamp(30px, 5vw, 44px)', lineHeight: 1.12, letterSpacing: -0.8, marginBottom: 12 }}>
          Took a campus test? Tell us what was in it.
        </h1>
        <p style={{ color: '#57534B', fontSize: 16.5, lineHeight: 1.6, marginBottom: 30 }}>
          It takes two minutes. The same company often gives different tests to different courses, and nobody writes that down. We do not ask for your name or email.
        </p>
        <ReportForm company={picked?.name ?? ''} companies={COMPANIES.filter((c) => c.slug !== 'founders-office').map((c) => c.name)} />
      </main>
      <BrandFooter />
    </div>
  )
}
