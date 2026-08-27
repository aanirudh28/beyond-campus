'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { captureAttribution, getAttribution } from '@/lib/attribution'
import { createClient } from '@/lib/supabase/client'

/**
 * Mounted once in the root layout. Two jobs:
 *
 *  1. Record the first touch for this browser (see lib/attribution.ts).
 *  2. Once the visitor is authenticated, write that first touch to
 *     signup_attribution — once, ever. This is what connects "a Reel brought
 *     them in" to "they became a user", and it deliberately does NOT live in
 *     the signup page: OAuth signups never touch that file.
 *
 * Deliberately does NOT use `useSearchParams`. This component sits in the root
 * layout, and that hook forces the client tree up to the nearest Suspense
 * boundary to be client-side rendered — which would strip static prerendering
 * from every page on the site. The query string is read directly off
 * `window.location` inside captureAttribution() instead, which is where UTMs
 * arrive anyway: on the initial load.
 */
export default function AttributionCapture() {
  const pathname = usePathname()

  // Re-runs on navigation: Next keeps this mounted across client-side route
  // changes, and a student can land on any page in the site.
  useEffect(() => {
    captureAttribution()
  }, [pathname])

  useEffect(() => {
    let cancelled = false

    async function recordSignup() {
      const attr = getAttribution()
      // Nothing known about this visitor — no row is better than a junk row.
      if (!attr.utm_source && !attr.referrer) return

      try {
        const supabase = createClient()
        const { data } = await supabase.auth.getUser()
        const user = data.user
        if (!user || cancelled) return

        // Written once. The primary key makes a repeat visit a no-op, so we do
        // not need to read first — and must not upsert, or a later visit from a
        // different campaign would overwrite the true first touch.
        await supabase.from('signup_attribution').insert({
          user_id: user.id,
          email: user.email ?? null,
          utm_source: attr.utm_source ?? null,
          utm_medium: attr.utm_medium ?? null,
          utm_campaign: attr.utm_campaign ?? null,
          utm_content: attr.utm_content ?? null,
          referrer: attr.referrer ?? null,
          landing_path: attr.landing_path ?? null,
          first_seen_at: attr.first_seen_at ?? null,
        })
      } catch {
        /* duplicate key, offline, RLS — never surface attribution failures */
      }
    }

    recordSignup()
    return () => { cancelled = true }
  }, [pathname])

  return null
}
