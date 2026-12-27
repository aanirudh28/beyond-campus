/**
 * The in-page preview address for a CV link, or null when the host doesn't allow
 * previews (the viewer then shows an "Open CV" button instead of a broken frame).
 */
export function cvEmbedUrl(link: string): string | null {
  let u: URL
  try { u = new URL(link) } catch { return null }
  const host = u.hostname.toLowerCase()
  const id = u.pathname.match(/\/d\/([\w-]{20,})(?:\/|$)/)?.[1]

  if (host === 'docs.google.com') {
    const kind = u.pathname.match(/^\/(document|presentation)\//)?.[1]
    if (kind && id) return `https://docs.google.com/${kind}/d/${id}/preview`
  }
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const folder = u.pathname.match(/\/folders\/([\w-]{20,})/)?.[1]
    if (folder) return `https://drive.google.com/embeddedfolderview?id=${folder}#list`
    const q = u.searchParams.get('id')
    const file = (u.pathname.includes('/file/') && id) || (q && /^[\w-]{20,}$/.test(q) ? q : null)
    // older Drive files need their resource key to open for people with the link
    const key = u.searchParams.get('resourcekey')
    if (file) return `https://drive.google.com/file/d/${file}/preview${key ? `?resourcekey=${encodeURIComponent(key)}` : ''}`
  }
  return null
}
