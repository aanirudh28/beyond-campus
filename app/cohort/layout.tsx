import { FAQS } from './faqs'

export const metadata = {
  title: 'Placement & Internship Cohorts for Non-Tech Students | Beyond Campus',
  description:
    'Live cohorts that get BBA, BCom and non-tech students off-campus offers in consulting, finance, marketing and Founder\'s Office roles. Internship Cohort and Placement Cohort, enrolling now.',
  alternates: { canonical: 'https://www.beyond-campus.in/cohort' },
  openGraph: {
    title: 'Placement & Internship Cohorts for Non-Tech Students | Beyond Campus',
    description:
      'Live cohorts that get non-tech students off-campus offers in consulting, finance, marketing and Founder\'s Office roles.',
    url: 'https://www.beyond-campus.in/cohort',
  },
}

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(f => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

export default function CohortLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {children}
    </>
  )
}
