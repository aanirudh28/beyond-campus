// Server only: finds the paid handbook files in private Storage.
import { serviceClient } from '@/lib/tracker'
import { MATERIALS_BUCKET } from '@/lib/recordings-server'
import { PRIVATE_FILES } from '@/lib/handbooks'

const FOLDER = 'handbooks'

async function listNames(): Promise<string[]> {
  const { data, error } = await serviceClient().storage.from(MATERIALS_BUCKET).list(FOLDER, { limit: 100 })
  if (error) throw error
  return (data || []).map(f => f.name)
}

/** Ids of the paid files that are really there. Fails soft to none, so the page never sells a missing file. */
export async function readyFileIds(timeoutMs = 4000): Promise<string[]> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key || key === 'dummy') return []
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const names = await Promise.race([
      listNames(),
      new Promise<string[]>(resolve => { timer = setTimeout(() => resolve([]), timeoutMs) }),
    ])
    return PRIVATE_FILES.filter(f => names.some(n => f.match.test(n))).map(f => f.id)
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

/** A link that works for 10 minutes, or null if the file isn't in Storage. */
export async function signedHandbookUrl(id: string): Promise<string | null> {
  const file = PRIVATE_FILES.find(f => f.id === id)
  if (!file) return null
  const name = (await listNames()).find(n => file.match.test(n))
  if (!name) return null
  const { data } = await serviceClient().storage.from(MATERIALS_BUCKET)
    .createSignedUrl(`${FOLDER}/${name}`, 60 * 10, { download: name.endsWith('.xlsx') ? name : false })
  return data?.signedUrl || null
}
