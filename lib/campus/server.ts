import { getAuthedUser } from '@/lib/tracker'

// Campus Connect is a private demo: only signed-in Beyond Campus accounts whose email is on
// the allowlist can use it (AI and Hunter calls cost money / credits).
// Vercel env: CAMPUS_ALLOWED_EMAILS="you@x.com, placement@college.edu"
const FALLBACK = ['bookings@beyond-campus.in']

export function allowedEmails(): string[] {
  const raw = process.env.CAMPUS_ALLOWED_EMAILS
  const list = raw ? raw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean) : []
  return list.length ? list : FALLBACK
}

export async function campusUser() {
  // Local testing only: `CAMPUS_DEV_OPEN=1 npm run dev`. Never true on Vercel (NODE_ENV=production).
  if (process.env.NODE_ENV === 'development' && process.env.CAMPUS_DEV_OPEN === '1') {
    return { user: { email: 'dev@localhost' }, allowed: true }
  }
  const user = await getAuthedUser()
  if (!user?.email) return { user: null, allowed: false }
  return { user, allowed: allowedEmails().includes(user.email.toLowerCase()) }
}
