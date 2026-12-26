export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { getAuthedUser } from '@/lib/tracker'
import { getPracticeOverview } from '@/lib/apti'

// Topics with their levels, question sets, and how far this student has got.
export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    return NextResponse.json(await getPracticeOverview(user.id))
  } catch (e) {
    console.error('apti/topics', e)
    return NextResponse.json({ error: 'Could not load topics' }, { status: 500 })
  }
}
