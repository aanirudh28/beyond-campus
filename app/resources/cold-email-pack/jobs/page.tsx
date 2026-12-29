import ColdEmailPack from '../ColdEmailPack'

const URL = 'https://www.beyond-campus.in/resources/cold-email-pack/jobs'

export const metadata = {
  title: '50 Cold Email Templates for Jobs in India (Freshers) | Beyond Campus',
  description: 'Cold email templates for full-time jobs: recruiters, hiring managers, founders, referrals and interview follow-ups. Written for freshers applying off-campus in India.',
  alternates: { canonical: URL },
  openGraph: {
    title: '50 Cold Email Templates for Jobs | Beyond Campus',
    description: 'Full-time job emails for recruiters, hiring managers, founders and referrals, plus follow-ups and subject lines.',
    url: URL,
  },
}

export default function JobColdEmailPage() {
  return <ColdEmailPack kind="jobs" />
}
