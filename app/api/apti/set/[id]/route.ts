export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { getOwnedSet, loadSetQuestions, loadCurriculum, clientSafeQuestion, savedQuestionIds } from '@/lib/apti'

// Loads any set the caller owns (daily, topic session, review session) for
// the player. Same trust boundary as the daily set: stems and options only.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const set = await getOwnedSet(user.id, id)
  if (!set) return NextResponse.json({ error: 'Set not found' }, { status: 404 })

  const [questions, curriculum, saved, { data: answered }] = await Promise.all([
    loadSetQuestions(set.question_ids),
    loadCurriculum(),
    savedQuestionIds(user.id),
    serviceClient().from('apti_attempts').select('question_id, correct').eq('set_id', set.id).eq('user_id', user.id),
  ])

  return NextResponse.json({
    set: {
      id: set.id,
      kind: set.kind,
      cursor: set.cursor,
      total: set.question_ids.length,
      completedAt: set.completed_at,
      summary: set.summary,
      reviewCount: set.review_card_ids.length,
      test: set.summary?.test ?? null,
    },
    saved: saved.filter((q) => set.question_ids.includes(q)),
    answered: Object.fromEntries((answered ?? []).map((a) => [a.question_id, a.correct])),
    questions: questions.map((q) => clientSafeQuestion(q, curriculum)),
  })
}
