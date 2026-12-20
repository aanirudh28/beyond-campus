// Session materials (PDFs, slides) for cohort recordings. Server only.
// Files live in a PRIVATE Supabase Storage bucket at `<recordingId>/<file name>`, so no table
// change is needed: a recording's materials are simply the files in its folder. Students get
// short-lived signed links; nothing is publicly reachable.

import { serviceClient } from '@/lib/tracker'

export const MATERIALS_BUCKET = 'cohort-files'
const MAX_MB = 50
export type Material = { name: string; path: string; size: number | null; url?: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (s: unknown): s is string => typeof s === 'string' && UUID.test(s)

/** "Resume Fundamentals (final).pdf" → "Resume-Fundamentals-final.pdf" */
export function safeFileName(name: string) {
  const dot = name.lastIndexOf('.')
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) : ''
  const base = (dot > 0 ? name.slice(0, dot) : name).replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'file'
  return ext ? `${base}.${ext}` : base
}

let bucketReady = false
/** Creates the private bucket the first time it's needed (no dashboard step). */
export async function ensureBucket() {
  if (bucketReady) return
  const svc = serviceClient()
  const { data } = await svc.storage.getBucket(MATERIALS_BUCKET)
  if (!data) {
    const { error } = await svc.storage.createBucket(MATERIALS_BUCKET, { public: false, fileSizeLimit: `${MAX_MB}MB` })
    if (error && !/already exists/i.test(error.message)) throw error
  }
  bucketReady = true
}

/**
 * Files attached to each recording, keyed by recording id. `sign` adds a download link valid for `ttl` seconds.
 * Gives up after `timeoutMs` and returns nothing, so a slow Storage service never stalls the dashboard
 * or the mentor portal (they just render without file links that time).
 */
export async function listMaterials(ids: string[], sign = false, ttl = 60 * 60 * 6, timeoutMs = 3000): Promise<Record<string, Material[]>> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<Record<string, Material[]>>(resolve => { timer = setTimeout(() => resolve({}), timeoutMs) })
  try {
    return await Promise.race([loadMaterials(ids, sign, ttl), timeout])
  } catch {
    return {}
  } finally {
    clearTimeout(timer)
  }
}

async function loadMaterials(ids: string[], sign: boolean, ttl: number): Promise<Record<string, Material[]>> {
  const out: Record<string, Material[]> = {}
  if (!ids.length) return out
  const store = serviceClient().storage.from(MATERIALS_BUCKET)
  await Promise.all(ids.map(async id => {
    const { data, error } = await store.list(id, { limit: 50, sortBy: { column: 'name', order: 'asc' } })
    if (error || !data) return
    const files = data.filter(f => f.id && f.name !== '.emptyFolderPlaceholder')
    out[id] = files.map(f => ({ name: f.name, path: `${id}/${f.name}`, size: (f.metadata as { size?: number } | null)?.size ?? null }))
  }))
  if (sign) {
    const paths = Object.values(out).flat().map(m => m.path)
    if (paths.length) {
      const { data } = await store.createSignedUrls(paths, ttl, { download: false })
      const byPath = new Map((data || []).map(d => [d.path, d.signedUrl]))
      for (const list of Object.values(out)) for (const m of list) m.url = byPath.get(m.path) || undefined
    }
  }
  return out
}
