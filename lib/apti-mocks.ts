// Mock engine (docs/aptitude/07).
// Blueprints live here as code; attempts live in apti_mock_attempts.

import { serviceClient } from '@/lib/tracker'
import { loadCurriculum, loadBank, loadSetQuestions, recentQuestionIds, type QuestionRow } from '@/lib/apti'
import { expectedScore } from '@/lib/apti-engine'
import { analyseMock, bandCuts, bandOf, pickSection, type MockAnalysis, type MockItem } from '@/lib/apti-mock-core'

// ---------------- blueprints (the fear ladder, rungs 1–3) ----------------

export interface BlueprintSection {
  name: string
  domain?: string          // restrict to one domain; omit = mixed
  count: number            // target; adapts down if the bank is thinner
  seconds: number
  groups?: number          // passages or charts in this section, kept whole
  groupSize?: number       // questions on each of them
}
export interface Blueprint {
  slug: string
  kind: 'checkpoint' | 'section' | 'mixed'
  name: string
  tagline: string
  sections: BlueprintSection[]
  unlockNote?: string
}

export const BLUEPRINTS: Blueprint[] = [
  {
    slug: 'checkpoint',
    kind: 'checkpoint',
    name: 'Checkpoint',
    tagline: '15 minutes. A quick check of where you stand, not a judgment.',
    sections: [{ name: 'Mixed', count: 10, seconds: 900 }],
  },
  {
    slug: 'section-quant',
    kind: 'section',
    name: 'Quant Section Test',
    tagline: 'One section, test pacing. Find your quant rhythm before the real thing.',
    sections: [{ name: 'Quantitative', domain: 'quant', count: 12, seconds: 1080 }],
  },
  {
    slug: 'section-logical',
    kind: 'section',
    name: 'Logical Section Test',
    tagline: 'Pure reasoning under the clock.',
    sections: [{ name: 'Logical', domain: 'logical', count: 12, seconds: 1080 }],
  },
  {
    slug: 'section-verbal',
    kind: 'section',
    name: 'Verbal Section Test',
    tagline: 'Grammar, vocabulary and short passages. Speed matters more than you think.',
    sections: [{ name: 'Verbal', domain: 'verbal', count: 15, seconds: 900 }],
  },
  {
    slug: 'section-di',
    kind: 'section',
    name: 'Data Interpretation Test',
    tagline: 'Two charts or tables, five questions on each, against the clock.',
    sections: [{ name: 'Data Interpretation', domain: 'di', count: 10, seconds: 900, groups: 2, groupSize: 5 }],
  },
  {
    // A general paper. It is not modelled on any company's test.
    slug: 'full',
    kind: 'mixed',
    name: 'Full Mock',
    tagline: 'A complete aptitude paper: quant, logical, verbal and data interpretation. One clock for the whole paper, and you can move between sections.',
    sections: [
      { name: 'Quant', domain: 'quant', count: 15, seconds: 900 },
      { name: 'Logical', domain: 'logical', count: 15, seconds: 1020 },
      { name: 'Verbal', domain: 'verbal', count: 12, seconds: 600, groups: 1, groupSize: 4 },
      { name: 'Data', domain: 'di', count: 8, seconds: 480, groups: 2, groupSize: 4 },
    ],
  },
]

export function blueprintBySlug(slug: string): Blueprint | undefined {
  return BLUEPRINTS.find((b) => b.slug === slug)
}

// ---------------- attempt construction ----------------

export interface MockSectionRow { name: string; question_ids: string[]; seconds: number }

// Picks questions near the user's level (nearest to P(correct)=0.7), fresh
// first, spread across skills so a section isn't five clones of one pattern.
export async function buildMockAttempt(userId: string, blueprint: Blueprint) {
  const svc = serviceClient()
  const curriculum = await loadCurriculum()
  const [bank, { data: states }, recent] = await Promise.all([
    loadBank(),
    svc.from('apti_skill_state').select('skill_id, rating').eq('user_id', userId),
    recentQuestionIds(userId, 30),
  ])
  const ratingOf = new Map((states ?? []).map((s) => [s.skill_id, s.rating]))
  const seen = new Set(recent)

  const used = new Set<string>()
  const sections: MockSectionRow[] = []
  let totalSeconds = 0

  for (const sec of blueprint.sections) {
    const pool = bank.filter((q) =>
      !used.has(q.id) &&
      (!sec.domain || curriculum.domainOfSkill(q.skill_id) === sec.domain))
    if (blueprint.kind === 'mixed' || sec.groups) {
      const ids = pickSection({ pool, count: sec.count, groups: sec.groups ?? 0, groupSize: sec.groupSize ?? 0, seen })
      for (const id of ids) used.add(id)
      const seconds = Math.round(sec.seconds * (ids.length / sec.count))
      sections.push({ name: sec.name, question_ids: ids, seconds })
      totalSeconds += seconds
      continue
    }
    const closeness = (q: { skill_id: string; rating: number }) =>
      Math.abs(expectedScore(ratingOf.get(q.skill_id) ?? 1000, q.rating) - 0.7)
    const ranked = [
      ...pool.filter((q) => !seen.has(q.id)).sort((a, b) => closeness(a) - closeness(b)),
      ...pool.filter((q) => seen.has(q.id)).sort((a, b) => closeness(a) - closeness(b)),
    ]
    // round-robin across skills for variety
    const bySkill = new Map<string, typeof ranked>()
    for (const q of ranked) {
      bySkill.set(q.skill_id, [...(bySkill.get(q.skill_id) ?? []), q])
    }
    const picked: string[] = []
    const skillQueues = [...bySkill.values()]
    let idx = 0
    while (picked.length < Math.min(sec.count, pool.length) && skillQueues.length > 0) {
      const queue = skillQueues[idx % skillQueues.length]
      const q = queue.shift()
      if (q) { picked.push(q.id); used.add(q.id) }
      if (!queue.length) skillQueues.splice(idx % skillQueues.length, 1)
      else idx++
    }
    // scale time down if the bank couldn't fill the section
    const seconds = Math.round(sec.seconds * (picked.length / sec.count))
    sections.push({ name: sec.name, question_ids: picked, seconds })
    totalSeconds += seconds
  }

  const total = sections.reduce((a, s) => a + s.question_ids.length, 0)
  if (total < 5) return { error: 'The bank is too thin for this test yet — practice more topics first.' }

  const { data: created, error } = await svc.from('apti_mock_attempts').insert({
    user_id: userId,
    blueprint_slug: blueprint.slug,
    kind: blueprint.kind,
    sections,
    max_score: total,
    deadline_at: new Date(Date.now() + totalSeconds * 1000 + 5000).toISOString(),
  }).select('*').single()
  if (error || !created) return { error: 'Could not start the test' }
  return { attempt: created }
}

// ---------------- grading & report ----------------

// Seconds come from the browser, so never trust them as they are.
const clampSeconds = (v: unknown) => Math.max(0, Math.min(Number(v) || 0, 1800))

// Worked out from the stored answers each time, so older mocks get it too.
export async function analyseAttempt(attempt: {
  sections: MockSectionRow[]
  answers: Record<string, string> | null
  per_q_seconds: Record<string, number> | null
}): Promise<MockAnalysis> {
  const ids = attempt.sections.flatMap((s) => s.question_ids)
  const [curriculum, bank, questions] = await Promise.all([loadCurriculum(), loadBank(), loadSetQuestions(ids)])
  const byId = new Map(questions.map((q) => [q.id, q]))
  const topicById = new Map(curriculum.topics.map((t) => [t.id, t]))
  const cutsFor = new Map<string, [number, number]>()
  const cuts = (domain: string) => {
    const known = cutsFor.get(domain)
    if (known) return known
    const made = bandCuts(bank.filter((q) => curriculum.domainOfSkill(q.skill_id) === domain).map((q) => q.rating))
    cutsFor.set(domain, made)
    return made
  }
  const items: MockItem[] = []
  for (const sec of attempt.sections) {
    for (const qid of sec.question_ids) {
      const q = byId.get(qid)
      if (!q) continue
      const chosen = attempt.answers?.[qid] ?? null
      const skill = curriculum.skillById.get(q.skill_id)
      items.push({
        n: items.length + 1,
        section: sec.name,
        skillId: q.skill_id,
        skill: skill?.name ?? '',
        topicId: skill?.topic_id ?? '',
        topic: topicById.get(skill?.topic_id ?? '')?.name ?? '',
        band: bandOf(q.rating, cuts(curriculum.domainOfSkill(q.skill_id))),
        status: !chosen ? 'blank' : (q.payload.answer.keys ?? []).includes(chosen) ? 'right' : 'wrong',
        seconds: clampSeconds(attempt.per_q_seconds?.[qid]),
        target: q.time_benchmark_sec,
      })
    }
  }
  return analyseMock(items)
}

export interface MockReport {
  score: number
  maxScore: number
  correct: number
  total: number
  sections: { name: string; correct: number; total: number }[]
  timeSinks: { stem: string; seconds: number; correct: boolean }[]
  weakSkills: { id: string; slug: string; name: string; correct: number; total: number }[]
  redemptionsQueued: number
  overtime: boolean
}

export async function gradeMockAttempt(
  userId: string,
  attempt: { id: string; sections: MockSectionRow[]; deadline_at: string },
  answers: Record<string, string>,
  perQSeconds: Record<string, number>
): Promise<MockReport> {
  const svc = serviceClient()
  const curriculum = await loadCurriculum()
  const allIds = attempt.sections.flatMap((s) => s.question_ids)
  const { data: qRows } = await svc.from('apti_questions').select('*').in('id', allIds)
  const byId = new Map((qRows ?? []).map((q: QuestionRow) => [q.id, q]))

  const perSkill = new Map<string, { correct: number; total: number }>()
  const sectionScores: MockReport['sections'] = []
  const sinkCandidates: MockReport['timeSinks'] = []
  const attemptRows: Record<string, unknown>[] = []
  const missIds: string[] = []
  let correct = 0

  for (const sec of attempt.sections) {
    let secCorrect = 0
    for (const qid of sec.question_ids) {
      const q = byId.get(qid)
      if (!q) continue
      const chosen = answers[qid] ?? null
      const isCorrect = !!chosen && (q.payload.answer.keys ?? []).includes(chosen)
      if (isCorrect) { correct++; secCorrect++ }
      else if (chosen) missIds.push(qid)     // skipped questions don't enter redemption
      const agg = perSkill.get(q.skill_id) ?? { correct: 0, total: 0 }
      agg.total++; if (isCorrect) agg.correct++
      perSkill.set(q.skill_id, agg)
      const secs = clampSeconds(perQSeconds[qid])
      sinkCandidates.push({ stem: q.payload.stem_md.slice(0, 90), seconds: secs, correct: isCorrect })
      attemptRows.push({
        user_id: userId, question_id: qid, set_id: attempt.id, context: 'mock',
        correct: isCorrect, chosen: { key: chosen }, time_ms: Math.max(500, Math.round(secs * 1000)),
      })
    }
    sectionScores.push({ name: sec.name, correct: secCorrect, total: sec.question_ids.length })
  }

  // misses join the redemption queue (skip ones that already have a live card)
  let redemptionsQueued = 0
  if (missIds.length > 0) {
    const { data: existingCards } = await svc.from('apti_review_cards')
      .select('question_id').eq('user_id', userId).eq('redeemed', false).in('question_id', missIds)
    const have = new Set((existingCards ?? []).map((c) => c.question_id))
    const fresh = missIds.filter((id) => !have.has(id))
    if (fresh.length > 0) {
      await svc.from('apti_review_cards').insert(fresh.map((qid) => ({
        user_id: userId,
        question_id: qid,
        skill_id: byId.get(qid)?.skill_id,
        interval_days: 1,
        due_at: new Date(Date.now() + 86_400_000).toISOString(),
      })))
      redemptionsQueued = fresh.length
    }
  }
  if (attemptRows.length > 0) {
    const { error } = await svc.from('apti_attempts').insert(attemptRows)
    if (error) console.error('mock answers not saved to history:', error.message)
  }

  const weakSkills = [...perSkill.entries()]
    .filter(([, v]) => v.total >= 2 && v.correct / v.total < 0.6)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)
    .slice(0, 3)
    .map(([skillId, v]) => {
      const s = curriculum.skillById.get(skillId)
      return { id: skillId, slug: s?.slug ?? '', name: s?.name ?? 'Unknown', correct: v.correct, total: v.total }
    })

  return {
    score: correct,
    maxScore: allIds.length,
    correct,
    total: allIds.length,
    sections: sectionScores,
    timeSinks: [...sinkCandidates].sort((a, b) => b.seconds - a.seconds).slice(0, 3),
    weakSkills,
    redemptionsQueued,
    overtime: Date.now() > new Date(attempt.deadline_at).getTime() + 30_000,
  }
}

// ---------------- how solid each mastery level is, 0 to 1 ----------------

export const MASTERY_VALUE: Record<string, number> = {
  unseen: 0, learning: 0.25, familiar: 0.5, proficient: 0.85, mastered: 1, rusty: 0.6,
}
