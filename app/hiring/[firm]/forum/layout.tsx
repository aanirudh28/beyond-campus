import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Members-only page: keep it out of search results (the public guide is the SEO page).
export const metadata: Metadata = {
  title: 'Forum | Beyond Campus',
  robots: { index: false, follow: false },
}

export default function ForumLayout({ children }: { children: ReactNode }) {
  return children
}
