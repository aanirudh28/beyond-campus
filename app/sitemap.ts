import { MetadataRoute } from 'next'
import { JOB_DOMAINS, getPublishedJobs } from '@/lib/jobsPublic'
import { getAllGuides } from '@/lib/guides'
import { getPublicTopics, getSeoQuestionSlugs } from '@/lib/apti-public'
import { COMPANIES } from '@/lib/apti-companies'
import { VENDORS } from '@/lib/apti-vendors'
import { CASEBOOKS, casebookPath } from '@/lib/casebooks'
import { FIRMS } from '@/lib/hiring'

export const revalidate = 21600 // every 6h so newly published jobs appear without a redeploy

const BASE = 'https://www.beyond-campus.in'

// path, changeFrequency, priority — no fake lastModified churn: only pages
// whose real update time we know (jobs) report one.
const STATIC_ROUTES: [string, 'daily' | 'weekly' | 'monthly', number][] = [
  ['', 'weekly', 1.0],
  ['/jobs', 'daily', 0.9],
  ['/guides', 'weekly', 0.9],
  ['/hiring', 'weekly', 0.8],
  ['/summer', 'weekly', 0.9],
  ['/book', 'weekly', 0.9],
  ['/cohort', 'weekly', 0.9],
  ['/job-tracker', 'weekly', 0.9],
  ['/read-receipts', 'weekly', 0.9],
  ['/aptitude', 'weekly', 0.9],
  ['/aptitude/free-mock-test', 'weekly', 0.9],
  ['/20years', 'weekly', 0.9],
  ['/resources/resume-roast', 'weekly', 0.9],
  ['/program', 'weekly', 0.8],
  ['/free', 'weekly', 0.8],
  ['/results', 'weekly', 0.8],
  ['/resources/career-toolkit', 'monthly', 0.8],
  ['/resources/consulting', 'monthly', 0.8],
  ['/resources/cold-email-pack', 'monthly', 0.7],
  ['/resources/linkedin-scripts', 'monthly', 0.7],
  ['/resources/resume-builder', 'monthly', 0.7],
  ['/resources/resume-guide', 'monthly', 0.7],
  ['/resources/resume-templates', 'monthly', 0.7],
  ['/resources/excel-interview-prep', 'monthly', 0.7],
  ['/community', 'weekly', 0.6],
  ['/get-started', 'monthly', 0.6],
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map(([path, changeFrequency, priority]) => ({
    url: `${BASE}${path}`,
    changeFrequency,
    priority,
  }))

  // Casebook PDFs. Google indexes PDFs as standalone results and these are the
  // highest-intent files on the site, so they get listed in their own right
  // rather than hiding behind /resources/consulting.
  for (const c of CASEBOOKS) {
    entries.push({ url: `${BASE}${casebookPath(c.slug)}`, changeFrequency: 'yearly', priority: 0.7 })
  }

  for (const g of getAllGuides()) {
    entries.push({
      url: `${BASE}/guides/${g.slug}`,
      lastModified: new Date(`${g.dateModified}T00:00:00Z`),
      changeFrequency: 'monthly',
      priority: 0.8,
    })
  }

  for (const d of JOB_DOMAINS) {
    entries.push({ url: `${BASE}/jobs/${d.slug}`, changeFrequency: 'daily', priority: 0.8 })
  }
  for (const f of FIRMS) {
    entries.push({ url: `${BASE}/hiring/${f.slug}`, changeFrequency: 'weekly', priority: 0.8 })
  }

  // aptitude SEO families (topic hubs · company pages · curated questions);
  // helpers fail soft, so a DB hiccup shrinks the sitemap instead of 500ing
  for (const t of await getPublicTopics()) {
    entries.push({ url: `${BASE}/aptitude/${t.slug}`, changeFrequency: 'weekly', priority: 0.8 })
  }
  entries.push({ url: `${BASE}/aptitude/companies`, changeFrequency: 'weekly', priority: 0.7 })
  for (const c of COMPANIES) {
    entries.push({ url: `${BASE}/aptitude/companies/${c.slug}`, changeFrequency: 'weekly', priority: 0.8 })
  }
  entries.push({ url: `${BASE}/aptitude/vendors`, changeFrequency: 'weekly', priority: 0.7 })
  for (const v of VENDORS) {
    entries.push({ url: `${BASE}/aptitude/vendors/${v.slug}`, changeFrequency: 'weekly', priority: 0.8 })
  }
  for (const q of await getSeoQuestionSlugs(500)) {
    entries.push({ url: `${BASE}/aptitude/q/${q.slug}`, changeFrequency: 'monthly', priority: 0.6 })
  }

  const jobs = await getPublishedJobs(undefined, 500)
  for (const job of jobs) {
    entries.push({
      url: `${BASE}/jobs/view/${job.id}`,
      lastModified: job.published_at ? new Date(job.published_at) : undefined,
      changeFrequency: 'weekly',
      priority: 0.6,
    })
  }

  return entries
}
