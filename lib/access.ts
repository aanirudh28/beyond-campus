// Who can use premium student tools (AI prep kits, the shared interview question bank):
// cohort members (+ founders/mentors), Resource Pack buyers, and admin manual-access emails.
import type { User } from '@supabase/supabase-js'
import { syncProEntitlement } from '@/lib/tracker'
import { getRoles } from '@/lib/sessions'

export async function hasPrepAccess(user: User): Promise<boolean> {
  const roles = await getRoles(user)
  if (roles.isMember) return true
  return syncProEntitlement(user.id, roles.email)
}

export const companyKey = (c: string) => c.trim().toLowerCase().replace(/\s+/g, ' ')
