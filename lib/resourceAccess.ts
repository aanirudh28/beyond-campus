// Client-side: ask the server whether this visitor has the resource pack.
// The server checks both the email saved by the unlock popup and the
// signed-in account, so logging in alone is enough.
//
// Returns null if the check couldn't run (offline etc.): callers then keep
// whatever localStorage says rather than locking a paying user out.
export async function refreshResourceAccess(): Promise<{ full: boolean; signedIn: boolean } | null> {
  try {
    const res = await fetch('/api/check-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: localStorage.getItem('userEmail') || '' }),
    })
    if (!res.ok) return null
    const data: { hasAccess?: boolean; signedInEmail?: string | null } = await res.json()
    const full = !!data.hasAccess
    if (full) localStorage.setItem('resourcePackUnlocked', 'true')
    else localStorage.removeItem('resourcePackUnlocked')
    // A signed-in visitor has already given us their email: no need to ask again
    if (data.signedInEmail && !localStorage.getItem('userEmail')) localStorage.setItem('userEmail', data.signedInEmail)
    return { full, signedIn: !!data.signedInEmail }
  } catch {
    return null
  }
}
