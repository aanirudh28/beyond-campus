import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Campus Connect | Beyond Campus',
  description: 'Recruiter outreach for college placement cells.',
  robots: { index: false, follow: false },
}

export default function CampusConnectLayout({ children }: { children: ReactNode }) {
  return children
}
