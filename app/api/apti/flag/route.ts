export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { getAuthedUser, serviceClient } from '@/lib/tracker'
import { savedQuestionIds, loadSetQuestions, loadCurriculum } from '@/lib/apti'

const REASONS = ['wrong-answer', 'confusing', 'typo', 'other']
const UUID = /^[0-9a-f-]{36}$/i

// Save a question for later, or tell us something is wrong with it. Both are
// kept in the event log, so they need no table of their own.
export async function POST(request: Request) {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: { questionId?: string; action?: string; reason?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }
  const name = { save: 'question_saved', unsave: 'question_unsaved', report: 'question_reported' }[body.action ?? '']
  if (!name || !UUID.test(body.questionId ?? '')) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const [question] = await loadSetQuestions([body.questionId!])
  if (!question) return NextResponse.json({ error: 'Question not found' }, { status: 404 })
  const props = name === 'question_reported'
    ? {
        questionId: question.id,
        reason: REASONS.includes(body.reason ?? '') ? body.reason : 'other',
        stem: question.payload.stem_md.slice(0, 160),
      }
    : { questionId: question.id }
  const { error } = await serviceClient().from('apti_events').insert({ user_id: user.id, name, props })
  if (error) return NextResponse.json({ error: 'Could not save that' }, { status: 500 })
  return NextResponse.json({ ok: true })
}

// The student's saved questions: question text only, never the answer.
export async function GET() {
  const user = await getAuthedUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const ids = (await savedQuestionIds(user.id)).slice(0, 100)
  const [questions, curriculum] = await Promise.all([loadSetQuestions(ids), loadCurriculum()])
  return NextResponse.json({
    questions: questions.map((q) => ({
      id: q.id, stem: q.payload.stem_md, title: q.payload.group_title ?? null,
      skill: curriculum.skillById.get(q.skill_id)?.name ?? '',
    })),
  })
}
