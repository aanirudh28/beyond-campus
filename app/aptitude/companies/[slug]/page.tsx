import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { COMPANIES } from '@/lib/apti-companies'
import { getPublicTopics } from '@/lib/apti-public'
import { vendorForCompany } from '@/lib/apti-vendors'
import { BrandStyles, BrandNav, BrandFooter } from '@/app/components/brand'
import { MOCK_CSS } from '@/app/aptitude/free-mock-test/styles'
import { APTI_CSS } from '@/app/aptitude/styles'

// Public company prep page (doc 08/11): the test pattern, what to drill and
// in what order, honesty labels on unverified patterns. Highest commercial
// intent of the SEO surface ("deloitte aptitude test pattern 2026").
export const revalidate = 86400 // daily: content rarely changes; each rebuild queries Supabase

const SITE = 'https://www.beyond-campus.in'
const YEAR = new Date().getFullYear()

const TIER_LABELS: Record<string, string> = {
  big4: 'Big 4 & professional services',
  consulting: 'Consulting',
  banking: 'Banking & finance',
  fmcg: 'FMCG & sales',
  newage: 'New-age & startups',
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const company = COMPANIES.find((c) => c.slug === slug)
  if (!company) return { title: 'Company Aptitude Prep | Beyond Campus' }
  return {
    title: `${company.name} Aptitude Test ${YEAR}: Syllabus, Pattern and Cutoffs`,
    description: `${company.name} aptitude round explained: ${company.sectionsLine}. Vendor: ${company.vendor}. The exact skills to drill, with free adaptive practice and a live readiness score.`,
    alternates: { canonical: `${SITE}/aptitude/companies/${company.slug}` },
    openGraph: {
      title: `${company.name} Aptitude Test: Pattern & Prep`,
      description: `What the ${company.name} test actually looks like and the skills that move your score. Free practice, honest readiness number.`,
      url: `${SITE}/aptitude/companies/${company.slug}`,
      siteName: 'Beyond Campus',
      type: 'website',
    },
  }
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const company = COMPANIES.find((c) => c.slug === slug)
  if (!company) notFound()

  const topics = await getPublicTopics()
  const skillName = new Map(topics.flatMap((t) => t.skills.map((s) => [s.slug, s.name] as const)))
  const topicOfSkill = new Map(topics.flatMap((t) => t.skills.map((s) => [s.slug, t] as const)))

  const weighted = Object.entries(company.skillWeights)
    .sort((a, b) => b[1] - a[1])
    .map(([wSlug, weight]) => ({
      slug: wSlug,
      weight,
      name: skillName.get(wSlug) ?? wSlug.replace(/-/g, ' '),
      topic: topicOfSkill.get(wSlug) ?? null,
    }))
  const relatedTopics = [...new Map(weighted.flatMap((w) => (w.topic ? [[w.topic.slug, w.topic] as const] : []))).values()].slice(0, 8)
  const peers = COMPANIES.filter((c) => c.tier === company.tier && c.slug !== company.slug).slice(0, 6)
  const vendor = vendorForCompany(company)

  const drillGroups = [
    { title: 'Heavily tested, start here', color: '#C2362B', items: weighted.filter((w) => w.weight >= 3) },
    { title: 'Regular', color: '#B45309', items: weighted.filter((w) => w.weight === 2) },
    { title: 'Appears', color: '#2B50E8', items: weighted.filter((w) => w.weight === 1) },
  ].filter((g) => g.items.length > 0)

  return (
    <div className="bc">
      <BrandStyles />
      <style>{MOCK_CSS + APTI_CSS}</style>
      <BrandNav
        links={[
          { label: 'Aptitude home', href: '/aptitude' },
          { label: 'Free mock test', href: '/aptitude/free-mock-test' },
          { label: 'Company patterns', href: '/aptitude/companies' },
        ]}
        cta={<Link href="/login?next=/practice" className="bc-btn bc-btn-primary bc-btn-sm">Start free</Link>}
      />

      <section style={{ position: 'relative', overflow: 'hidden', padding: '44px 24px 28px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', position: 'relative' }}>
          <p className="mono-label" style={{ marginBottom: 14, fontSize: 11 }}>
            <Link href="/aptitude" style={{ color: '#2B50E8' }}>Aptitude</Link>
            {' '}· <Link href="/aptitude/companies" style={{ color: '#2B50E8' }}>Companies</Link>
            {' '}· {TIER_LABELS[company.tier] ?? company.tier}
          </p>
          <h1 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 'clamp(30px, 5vw, 46px)', lineHeight: 1.15, margin: '0 0 14px', letterSpacing: -0.8 }}>
            The {company.name} aptitude round, decoded
          </h1>
          <p style={{ color: '#57534B', fontSize: 15.5, lineHeight: 1.7, margin: 0 }}>
            {company.sectionsLine}. Test vendor: <strong style={{ color: '#121212' }}>{company.vendor}</strong>.
            {' '}{company.negativeMarking ? 'Negative marking applies, accuracy beats attempts.' : 'No negative marking reported, attempt everything.'}
          </p>
          {vendor && (
            <Link href={`/aptitude/vendors/${vendor.slug}`} style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16,
              padding: '9px 16px', borderRadius: 100, fontSize: 13.5, fontWeight: 600,
              background: 'rgba(43,80,232,0.08)', border: '1px solid rgba(43,80,232,0.3)', color: '#2B50E8',
            }}>
              Decode the {vendor.name} test format →
            </Link>
          )}
        </div>
      </section>

      <section style={{ padding: '0 24px 32px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          {[
            ['Season', company.season],
            ['Cutoff intel', company.cutoffNote],
            ['Pattern confidence', company.confidence === 'estimated' ? 'Estimated, verified as student reports come in' : company.confidence],
          ].map(([k, v]) => (
            <div key={k} className="bc-card" style={{ padding: '14px 16px' }}>
              <p className="mono-label" style={{ fontSize: 10.5, margin: '0 0 6px' }}>{k}</p>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: '#3A3631', margin: 0 }}>{v}</p>
            </div>
          ))}
          <p style={{ gridColumn: '1 / -1', fontSize: 14.5, lineHeight: 1.6, color: '#57534B', margin: '4px 0 0' }}>
            This is an estimate, and the test can differ by course and role. Took it?{' '}
            <Link href={`/aptitude/report?company=${company.slug}`} style={{ color: '#2B50E8', fontWeight: 600 }}>Tell us what was in it →</Link>
          </p>
        </div>
      </section>

      <section style={{ padding: '0 24px 36px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <h2 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 26, margin: '0 0 16px', letterSpacing: -0.4 }}>
            What to drill, in order
          </h2>
          {drillGroups.map((g) => (
            <div key={g.title} style={{ marginBottom: 18 }}>
              <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase', color: g.color, margin: '0 0 10px' }}>{g.title}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {g.items.map((w) => w.topic ? (
                  <Link key={w.slug} href={`/aptitude/${w.topic.slug}`} style={{ fontSize: 13.5, padding: '8px 15px', borderRadius: 100, background: '#F4EFE4', border: `1px solid ${g.color}40`, color: '#121212', textDecoration: 'none' }}>
                    {w.name}
                  </Link>
                ) : (
                  <span key={w.slug} style={{ fontSize: 13.5, padding: '8px 15px', borderRadius: 100, background: '#F4EFE4', border: `1px solid ${g.color}40`, color: '#121212' }}>
                    {w.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <p style={{ color: '#8A8478', fontSize: 13, lineHeight: 1.6, margin: '4px 0 0' }}>
            Tap any skill to see sample questions and traps. Inside the app, your{' '}
            <strong style={{ color: '#3A3631' }}>{company.name} readiness score</strong> weights
            exactly these skills against your live ratings.
          </p>
        </div>
      </section>

      <section style={{ padding: '0 24px 44px' }}>
        <div className="bc-card" style={{
          maxWidth: 720, margin: '0 auto', textAlign: 'center', padding: '30px 26px',
          background: 'linear-gradient(135deg, rgba(43,80,232,0.1), rgba(106,75,224,0.1))',
          borderColor: 'rgba(43,80,232,0.3)',
        }}>
          <p style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 21, lineHeight: 1.4, margin: '0 0 16px' }}>
            &ldquo;Am I ready for {company.name}?&rdquo; Get one honest number, updated with every question you solve.
          </p>
          <Link href="/login?next=/practice/companies" className="bc-btn bc-btn-primary bc-btn-lg" style={{ padding: '14px 32px', fontSize: 15 }}>
            <span>Get my {company.name} readiness score →</span>
          </Link>
          <p style={{ color: '#8A8478', fontSize: 12.5, margin: '14px 0 0' }}>Free forever · 8-question diagnostic · no credit card</p>
          <p style={{ fontSize: 14, margin: '12px 0 0' }}><Link href="/aptitude/free-mock-test" style={{ color: '#2B50E8', fontWeight: 600 }}>Or take the free aptitude mock test first, no signup →</Link></p>
        </div>
      </section>

      {(relatedTopics.length > 0 || peers.length > 0) && (
        <section style={{ padding: '0 24px 70px' }}>
          <div style={{ maxWidth: 720, margin: '0 auto' }}>
            {relatedTopics.length > 0 && (
              <>
                <h2 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 22, margin: '0 0 12px', letterSpacing: -0.4 }}>Topics behind this test</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 28 }}>
                  {relatedTopics.map((t) => (
                    <Link key={t.slug} href={`/aptitude/${t.slug}`} className="bc-card" style={{ fontSize: 14, padding: '10px 18px', borderRadius: 100, color: '#3A3631' }}>
                      {t.name}
                    </Link>
                  ))}
                </div>
              </>
            )}
            {peers.length > 0 && (
              <>
                <h2 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 22, margin: '0 0 12px', letterSpacing: -0.4 }}>Also preparing for</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {peers.map((c) => (
                    <Link key={c.slug} href={`/aptitude/companies/${c.slug}`} className="bc-card" style={{ fontSize: 14, fontWeight: 600, padding: '10px 18px', borderRadius: 100, color: '#121212' }}>
                      {c.name} →
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <BrandFooter />
    </div>
  )
}
