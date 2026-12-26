export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { getAuthedUser } from '@/lib/tracker'
import {
  buildTopicSession, buildReviewSession, buildLevelTest, buildRevision, buildGroupTest, buildSavedTest,
} from '@/lib/apti'

// Starts an on-demand practice session (beyond the daily set):
//   { kind: 'topic', skillId } — 8 flow-band questions on one skill
//   { kind: 'review' }         — clear the due redemption backlog
//   { kind: 'level', topicId, level? } — five questions at one level of a topic
//   { kind: 'revision', topicId }      — past mistakes in a topic
//   { kind: 'set', group }             — all questions on one chart or passage
//   { kind: 'saved' }                  — the student's saved questions
export async function POST(request: Request) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: { kind?: string; skillId?: string; topicId?: string; level?: number; group?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }

  if (body.kind === 'topic') {
    if (!body.skillId) return NextResponse.json({ error: 'skillId required' }, { status: 400 })
    const set = await buildTopicSession(user.id, body.skillId)
    if ('error' in set) return NextResponse.json({ error: set.error }, { status: 409 })
    return NextResponse.json({ setId: set.id })
  }
  if (body.kind === 'review') {
    const set = await buildReviewSession(user.id)
    if ('error' in set) return NextResponse.json({ error: set.error }, { status: 409 })
    return NextResponse.json({ setId: set.id })
  }
  const built = body.kind === 'level' && body.topicId
    ? await buildLevelTest(user.id, body.topicId, Number.isInteger(body.level) ? body.level : undefined)
    : body.kind === 'revision' && body.topicId ? await buildRevision(user.id, body.topicId)
    : body.kind === 'set' && body.group ? await buildGroupTest(user.id, body.group)
    : body.kind === 'saved' ? await buildSavedTest(user.id)
    : null
  if (!built) return NextResponse.json({ error: 'Unknown kind' }, { status: 400 })
  if ('error' in built) return NextResponse.json({ error: built.error }, { status: 409 })
  return NextResponse.json({ setId: built.id })
}
