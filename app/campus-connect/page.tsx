'use client'

import { useEffect, useState } from 'react'
import { BrandStyles } from '@/app/components/brand'
import CampusApp from './CampusApp'

type Me = { signedIn: boolean; email: string | null; allowed: boolean; hunter: boolean }

export default function CampusConnectPage() {
  const [me, setMe] = useState<Me | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch('/api/campus/me', { cache: 'no-store' })
      .then(r => r.json())
      .then(setMe)
      .catch(() => setFailed(true))
  }, [])

  if (me?.allowed) return <div className="bc"><BrandStyles /><CampusApp hunter={me.hunter} email={me.email || ''} /></div>

  return (
    <div className="bc">
      <BrandStyles />
      <div className="bc-wrap" style={{ padding: '120px 20px', maxWidth: 560 }}>
        <div className="bc-label">Campus Connect · private demo</div>
        <h1 className="bc-h3" style={{ marginBottom: 14 }}>Recruiter outreach for <span className="bc-mark">placement cells</span></h1>
        {!me && !failed && <p className="bc-body">Loading…</p>}
        {failed && <p className="bc-body">Could not reach the server. Refresh to try again.</p>}
        {me && !me.signedIn && (
          <>
            <p className="bc-body">Sign in with your Beyond Campus account to open the workspace.</p>
            <div className="bc-cta-row"><a className="bc-btn bc-btn-primary" href="/login?next=/campus-connect">Sign in</a></div>
          </>
        )}
        {me && me.signedIn && !me.allowed && (
          <p className="bc-body">This workspace is invite-only. You are signed in as <b>{me.email}</b>, which is not on the access list yet.</p>
        )}
      </div>
    </div>
  )
}
