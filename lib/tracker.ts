import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient as createSSRClient } from '@/lib/supabase/server'

export const FREE_AI_CAP = 5

export function serviceClient() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// Identify the caller from session cookies. Never trust a userId in the body.
export async function getAuthedUser() {
  const supabase = await createSSRClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Does this email have the ₹299 pack, via a purchase or founder-granted manual
// access? Case-insensitive (people type "Name@Gmail.com", Google returns
// lowercase) and tolerant of duplicate rows (a repeat purchase used to make
// .single()/.maybeSingle() fail and silently deny access).
export async function hasPackAccess(email: string | null | undefined): Promise<boolean> {
  const e = (email || '').trim()
  if (!e || e.length > 254) return false
  const pattern = e.replace(/[\\%_]/g, m => `\\${m}`)
  const svc = serviceClient()
  const [{ data: manual }, { data: purchase }] = await Promise.all([
    svc.from('manual_access').select('email').ilike('email', pattern).limit(1),
    svc.from('resource_purchases').select('email').ilike('email', pattern).limit(1),
  ])
  return !!manual?.length || !!purchase?.length
}

// One-time pack buyers (resource_purchases / manual_access, email-keyed) get
// Tracker Pro — this grandfathers old ₹199 buyers and links anonymous
// purchases made on /free to accounts created later.
export async function syncProEntitlement(userId: string, email: string): Promise<boolean> {
  const svc = serviceClient()
  const { data: profile } = await svc
    .from('tracker_profiles')
    .select('is_pro')
    .eq('user_id', userId)
    .single()
  if (profile?.is_pro) return true

  if (await hasPackAccess(email)) {
    await svc.from('tracker_profiles').update({ is_pro: true }).eq('user_id', userId)
    return true
  }
  return false
}

export async function getAiUsage(userId: string) {
  const svc = serviceClient()
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const { count } = await svc
    .from('ai_generations')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .not('kind', 'in', '(weekly_insight,interview_prep)')
    .gte('created_at', monthStart.toISOString())
  return count || 0
}

export async function recordGeneration(userId: string, kind: string, output: unknown, applicationId?: string | null) {
  await serviceClient().from('ai_generations').insert({
    user_id: userId,
    application_id: applicationId || null,
    kind,
    output,
  })
}

// Strip markdown fences Claude sometimes adds despite instructions
export function parseClaudeJson(text: string) {
  return JSON.parse(text.replace(/```json|```/g, '').trim())
}
