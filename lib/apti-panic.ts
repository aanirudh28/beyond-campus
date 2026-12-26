// Test-day plan (docs/aptitude/14 #24): "my test is in N days." A short list of
// what to practise each day. It uses no company data: a skill matters more when
// the student is weak at it and when other skills build on it, and the sections
// take turns so no part of the test is left out.

import { serviceClient } from '@/lib/tracker'
import { loadCurriculum, type Curriculum } from '@/lib/apti'
import { MASTERY_VALUE } from '@/lib/apti-mocks'

const READY = new Set(['familiar', 'proficient', 'mastered'])
const SECTIONS = ['quant', 'logical', 'verbal', 'di'] // what a general placement test covers

export interface PanicSkill {
  skillId: string
  skillName: string
  topicName: string
  domain: string
  mastery: string
  day: number
}

export interface PanicPlan {
  daysLeft: number
  perDay: number
  plan: PanicSkill[]
  cut: { skillName: string; topicName: string }[]
  summary: string
}

interface Ranked { id: string; name: string; topicId: string; domain: string; impact: number }

// unmet prerequisites (that are themselves in the plan pool) must come first —
// no point drilling Profit & Loss on the last day if Percentages is still weak
function prereqOrder(ranked: Ranked[], curriculum: Curriculum, masteryById: Map<string, string>): Ranked[] {
  const byId = new Map(ranked.map((r) => [r.id, r]))
  const unmetPrereqs = (id: string) =>
    (curriculum.prereqBySkillId[id] ?? []).filter((p) => byId.has(p) && !READY.has(masteryById.get(p) ?? 'unseen'))
  const visited = new Set<string>()
  const out: Ranked[] = []
  const visit = (r: Ranked) => {
    if (visited.has(r.id)) return
    visited.add(r.id)
    for (const p of unmetPrereqs(r.id)) { const pr = byId.get(p); if (pr) visit(pr) }
    out.push(r)
  }
  for (const r of ranked) visit(r)
  return out
}

function buildSummary(daysLeft: number, solid: number, planN: number): string {
  const d = daysLeft <= 0 ? 'Your test is today' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} to go`
  if (planN === 0) return `${d}, and you are in good shape.`
  const skills = `${planN} skill${planN === 1 ? '' : 's'}`
  if (solid >= 65) return `${d}, and you already know most of this. These ${skills} close the gaps that are left.`
  if (daysLeft <= 5) return `${d}. That is not enough time for everything, so do these ${skills} in order and leave the rest.`
  return `${d}. Work through these ${skills} in order, weakest and most useful first.`
}

export async function computePanicPlan(userId: string, daysLeft: number): Promise<PanicPlan> {
  const svc = serviceClient()
  const curriculum = await loadCurriculum()
  const { data: states } = await svc.from('apti_skill_state').select('skill_id, mastery, times_ms').eq('user_id', userId)
  const stateBySkill = new Map((states ?? []).map((s) => [s.skill_id, s]))
  const masteryById = new Map((states ?? []).map((s) => [s.skill_id, s.mastery as string]))
  const topicById = new Map(curriculum.topics.map((t) => [t.id, t]))

  // how many other skills list this one as groundwork
  const neededBy = new Map<string, number>()
  for (const ids of Object.values(curriculum.prereqBySkillId)) for (const id of ids) neededBy.set(id, (neededBy.get(id) ?? 0) + 1)

  let solidSum = 0, n = 0
  const bySection = new Map<string, Ranked[]>(SECTIONS.map((s) => [s, []]))
  for (const skill of curriculum.skills) {
    const domain = curriculum.domainOfSkill(skill.id)
    const section = bySection.get(domain)
    if (!section) continue
    const st = stateBySkill.get(skill.id)
    const mastery = MASTERY_VALUE[st?.mastery ?? 'unseen'] ?? 0
    let speed = 1
    const times = (st?.times_ms as number[] | undefined) ?? []
    if (times.length >= 3) {
      const sorted = [...times].sort((a, b) => a - b)
      const ratio = sorted[Math.floor(sorted.length / 2)] / (skill.benchmark_seconds * 1000)
      speed = ratio <= 1.25 ? 1 : Math.max(0.6, 1 - (ratio - 1.25) * 0.5)
    }
    solidSum += mastery * speed
    n++
    const impact = (1 - mastery * speed) * (1 + 0.25 * Math.min(4, neededBy.get(skill.id) ?? 0))
    if (impact > 0.15) section.push({ id: skill.id, name: skill.name, topicId: skill.topic_id, domain, impact })
  }
  for (const list of bySection.values()) list.sort((a, b) => b.impact - a.impact)
  const turns: Ranked[] = []
  for (let i = 0; [...bySection.values()].some((l) => i < l.length); i++) {
    for (const list of bySection.values()) if (list[i]) turns.push(list[i])
  }
  const ranked = prereqOrder(turns, curriculum, masteryById)

  const perDay = daysLeft <= 4 ? 3 : 2
  const planCount = Math.min(ranked.length, Math.max(3, daysLeft * perDay), 16)
  const plan: PanicSkill[] = ranked.slice(0, planCount).map((r, i) => ({
    skillId: r.id,
    skillName: r.name,
    topicName: topicById.get(r.topicId)?.name ?? '',
    domain: r.domain,
    mastery: masteryById.get(r.id) ?? 'unseen',
    day: Math.floor(i / perDay) + 1,
  }))
  const cut = ranked.slice(planCount).map((r) => ({ skillName: r.name, topicName: topicById.get(r.topicId)?.name ?? '' }))

  return {
    daysLeft,
    perDay,
    plan,
    cut,
    summary: buildSummary(daysLeft, n > 0 ? Math.round((100 * solidSum) / n) : 0, plan.length),
  }
}
