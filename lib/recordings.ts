// Cohort session recordings: shared helpers (server + client safe).

export type RecordingFile = { name: string; path: string; size: number | null; url?: string }
export type Recording = { id: string; cohort: string; title: string; url: string; recorded_on: string | null; sort: number; created_at: string; materials?: RecordingFile[] }

/** "Resume-Fundamentals.pdf" → "Resume Fundamentals" + "PDF" */
export function fileLabel(name: string) {
  const dot = name.lastIndexOf('.')
  return { title: (dot > 0 ? name.slice(0, dot) : name).replace(/[-_]+/g, ' '), ext: dot > 0 ? name.slice(dot + 1).toUpperCase() : 'FILE' }
}

/** "Cohort 4", "cohort-4", "COHORT 4 " all compare equal. */
export function cohortKey(s: string | null | undefined) {
  return (s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** Loom share links can play inline; anything else opens in a new tab. */
export function loomEmbed(url: string): string | null {
  const m = url.match(/loom\.com\/(?:share|embed)\/([a-f0-9]{20,})/i)
  return m ? `https://www.loom.com/embed/${m[1]}?hide_owner=true&hide_share=true&hideEmbedTopBar=true` : null
}

export function sortRecordings<T extends Pick<Recording, 'sort' | 'recorded_on' | 'created_at'>>(list: T[]) {
  return [...list].sort((a, b) => a.sort - b.sort || (a.recorded_on || a.created_at).localeCompare(b.recorded_on || b.created_at))
}
