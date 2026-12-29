import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'

// Server only. The passwords live in Vercel (Settings > Environment Variables)
// and must never be written in this repo or imported by a 'use client' file.
//   ADMIN_PASSWORD        founder login, everything under /admin
//   JOBS_INTERN_PASSWORD  optional, only the /admin/jobs console

const digest = (s: string) => createHash('sha256').update(s).digest()

// An unset or empty env var matches nothing, so a missing setting locks the door.
function matches(given: unknown, expected: string | undefined): boolean {
  if (typeof given !== 'string' || !expected) return false
  return timingSafeEqual(digest(given), digest(expected))
}

export const isAdminPassword = (given: unknown) => matches(given, process.env.ADMIN_PASSWORD)
export const isInternPassword = (given: unknown) => matches(given, process.env.JOBS_INTERN_PASSWORD)

/** The response to send when the caller is not allowed in, or null when they are. */
export function denyUnlessAdmin(password: unknown, { allowIntern = false } = {}): NextResponse | null {
  if (isAdminPassword(password) || (allowIntern && isInternPassword(password))) return null
  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Admin login is not set up: add ADMIN_PASSWORD in Vercel and redeploy.' }, { status: 503 })
  }
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
