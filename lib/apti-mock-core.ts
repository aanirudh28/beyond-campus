// The full mock and the report behind every mock. Pure functions, no database,
// so both can be tested on their own.

export type Band = 'easy' | 'medium' | 'hard'
export type Status = 'right' | 'wrong' | 'blank'

export interface PoolQuestion { id: string; skill_id: string; rating: number; grp: string | null }

// Easy, medium and hard are thirds of the question bank in the same subject.
export function bandCuts(ratings: number[]): [number, number] {
  const s = [...ratings].sort((a, b) => a - b)
  if (s.length === 0) return [0, 0]
  return [s[Math.floor(s.length / 3)], s[Math.floor((2 * s.length) / 3)]]
}
export function bandOf(rating: number, [lo, hi]: [number, number]): Band {
  return rating < lo ? 'easy' : rating < hi ? 'medium' : 'hard'
}

const shuffled = <T>(list: T[], rand: () => number) =>
  list.map((x) => ({ x, k: rand() })).sort((a, b) => a.k - b.k).map((e) => e.x)

// One section of the full mock. The mix is the same for everyone (30% easy,
// 40% medium, 30% hard) so that scores can be compared from one try to the
// next. Questions the student has not met lately come first.
export function pickSection(opts: {
  pool: PoolQuestion[]
  count: number
  groups: number        // how many passages or charts
  groupSize: number     // questions on each
  seen: Set<string>
  rand?: () => number
}): string[] {
  const { pool, count, groups, groupSize, seen, rand = Math.random } = opts
  const byGroup = new Map<string, PoolQuestion[]>()
  for (const q of pool) if (q.grp) byGroup.set(q.grp, [...(byGroup.get(q.grp) ?? []), q])
  const sets = shuffled([...byGroup.values()].filter((g) => g.length >= groupSize), rand)
    .sort((a, b) => a.filter((q) => seen.has(q.id)).length / a.length - b.filter((q) => seen.has(q.id)).length / b.length)
    .slice(0, groups)
    .map((g) => g.slice(0, groupSize).map((q) => q.id))

  const need = Math.max(0, count - sets.flat().length)
  const cuts = bandCuts(pool.map((q) => q.rating))
  const singles = pool.filter((q) => !q.grp)
  const picked: string[] = []
  const usedPerSkill = new Map<string, number>()
  const take = (from: PoolQuestion[], n: number) => {
    let left = shuffled(from.filter((q) => !picked.includes(q.id)), rand)
    for (let i = 0; i < n && left.length > 0; i++) {
      const cost = (q: PoolQuestion) => (usedPerSkill.get(q.skill_id) ?? 0) * 2 + (seen.has(q.id) ? 3 : 0)
      const best = left.reduce((a, b) => (cost(b) < cost(a) ? b : a))
      picked.push(best.id)
      usedPerSkill.set(best.skill_id, (usedPerSkill.get(best.skill_id) ?? 0) + 1)
      left = left.filter((q) => q.id !== best.id)
    }
  }
  const easy = Math.round(need * 0.3), hard = Math.round(need * 0.3)
  for (const [band, n] of [['easy', easy], ['medium', need - easy - hard], ['hard', hard]] as const) {
    take(singles.filter((q) => bandOf(q.rating, cuts) === band), n)
  }
  if (picked.length < need) take(singles, need - picked.length)
  return [...shuffled(picked, rand), ...sets.flat()]
}

// ---------------- report ----------------

export interface MockItem {
  n: number
  section: string
  skillId: string
  skill: string
  topicId: string
  topic: string
  band: Band
  status: Status
  seconds: number
  target: number
}
export interface Tally { right: number; wrong: number; blank: number; total: number; seconds: number }
export interface MockFix {
  kind: 'easy' | 'time' | 'blank' | 'rushed' | 'topic'
  title: string
  detail: string
  questions: number[]
  topicId?: string
}
export interface MockAnalysis {
  items: MockItem[]
  bands: Record<Band, Tally>
  sections: (Tally & { name: string })[]
  topics: { topicId: string; name: string; right: number; total: number }[]
  easyMissed: number
  lostSeconds: number      // on questions that ran past the target and still were not right
  withPenalty: number      // score if each wrong answer cost a quarter mark
  fixes: MockFix[]
}

const tally = (items: MockItem[]): Tally => ({
  right: items.filter((i) => i.status === 'right').length,
  wrong: items.filter((i) => i.status === 'wrong').length,
  blank: items.filter((i) => i.status === 'blank').length,
  total: items.length,
  seconds: Math.round(items.reduce((a, i) => a + i.seconds, 0)),
})
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const minutesText = (s: number) => (s < 60 ? plural(Math.round(s), 'second') : plural(Math.round(s / 60), 'minute'))

export function analyseMock(items: MockItem[]): MockAnalysis {
  const bands = Object.fromEntries((['easy', 'medium', 'hard'] as const).map((b) => [b, tally(items.filter((i) => i.band === b))])) as Record<Band, Tally>
  const sections = [...new Set(items.map((i) => i.section))].map((name) => ({ name, ...tally(items.filter((i) => i.section === name)) }))
  const topics = [...new Set(items.map((i) => i.topicId))].map((topicId) => {
    const list = items.filter((i) => i.topicId === topicId)
    return { topicId, name: list[0].topic, right: list.filter((i) => i.status === 'right').length, total: list.length }
  }).sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total)

  const nums = (l: MockItem[]) => l.map((i) => i.n)
  const easyWrong = items.filter((i) => i.band === 'easy' && i.status === 'wrong')
  const blank = items.filter((i) => i.status === 'blank')
  const slow = items.filter((i) => i.status !== 'right' && i.seconds > i.target * 1.5)
  const rushed = items.filter((i) => i.status === 'wrong' && i.seconds < i.target * 0.35)
  const lostSeconds = Math.round(slow.reduce((a, i) => a + i.seconds, 0))
  const weak = topics.find((t) => t.total >= 2 && t.right / t.total <= 0.5)

  // weighed by roughly how many marks each one cost
  const found: (MockFix & { weight: number })[] = []
  if (easyWrong.length > 0) found.push({
    kind: 'easy', weight: easyWrong.length * 1.5, questions: nums(easyWrong),
    title: `Get the easy ones right: ${plural(easyWrong.length, 'easy question')} went wrong`,
    detail: 'These are the quickest marks to win back. Read the question once more before you pick.',
  })
  if (blank.length > 0) {
    const e = blank.filter((i) => i.band === 'easy').length
    found.push({
      kind: 'blank', weight: blank.length, questions: nums(blank),
      title: `See the whole paper: ${plural(blank.length, 'question')} left blank`,
      detail: `${e > 0 ? `${e === blank.length ? (e === 1 ? 'It was' : 'All of them were') : plural(e, 'of them was', 'of them were')} easy. ` : ''}Go through every question once and do the quick ones first. If wrong answers cost nothing, never leave a blank.`,
    })
  }
  if (lostSeconds >= 60) found.push({
    kind: 'time', weight: lostSeconds / 60, questions: nums(slow),
    title: `Let go sooner: ${minutesText(lostSeconds)} went on ${plural(slow.length, 'question')} you did not get`,
    detail: 'When a question runs past 90 seconds, mark it and move on. Come back if there is time.',
  })
  if (rushed.length >= 2) found.push({
    kind: 'rushed', weight: rushed.length * 0.9, questions: nums(rushed),
    title: `Slow down a little: ${rushed.length} wrong answers were very quick`,
    detail: 'You answered these in about a third of the usual time. A few more seconds may have been enough.',
  })
  if (weak) found.push({
    kind: 'topic', weight: weak.total - weak.right, questions: nums(items.filter((i) => i.topicId === weak.topicId && i.status !== 'right')),
    title: `Practise ${weak.name}: ${weak.right} of ${weak.total} right`,
    detail: 'Take one level test on this topic. It is 5 questions.', topicId: weak.topicId,
  })
  const all = tally(items)
  return {
    items, bands, sections, topics,
    easyMissed: bands.easy.wrong + bands.easy.blank,
    lostSeconds,
    withPenalty: Math.round((all.right - all.wrong * 0.25) * 100) / 100,
    fixes: found.sort((a, b) => b.weight - a.weight).slice(0, 3).map(({ kind, title, detail, questions, topicId }) => ({ kind, title, detail, questions, ...(topicId ? { topicId } : {}) })),
  }
}
