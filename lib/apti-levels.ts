// Topic levels: every topic is a ladder of up to four levels, easiest questions
// first. A test is five questions; four right clears the level. Pure functions.

export const TEST_SIZE = 5
export const PASS_MARK = 4
export const LEVEL_NAMES = ['Basics', 'Easy', 'Medium', 'Hard']

export interface LevelQuestion { id: string; skillId: string; rating: number }
export interface TestResult { level: number; correct: number; total: number }

// Small topics get fewer levels, so no level ever runs out of questions.
export function levelCount(questions: number): number {
  return Math.max(1, Math.min(4, Math.floor(questions / TEST_SIZE)))
}

export function splitLevels<T extends LevelQuestion>(questions: T[]): T[][] {
  const sorted = [...questions].sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id))
  const n = levelCount(sorted.length)
  return Array.from({ length: n }, (_, i) =>
    sorted.slice(Math.floor((i * sorted.length) / n), Math.floor(((i + 1) * sorted.length) / n)))
}

export const passed = (r: { correct: number; total: number }) =>
  r.total > 0 && r.correct / r.total >= PASS_MARK / TEST_SIZE

export function topicProgress(results: TestResult[], levels: number) {
  const best = Array.from({ length: levels }, (_, i) =>
    results.filter((r) => r.level === i + 1).reduce<number | null>((b, r) => Math.max(b ?? 0, r.correct), null))
  const cleared = Array.from({ length: levels }, (_, i) =>
    results.some((r) => r.level === i + 1 && passed(r)))
  const firstOpen = cleared.indexOf(false)
  return { best, cleared, next: firstOpen === -1 ? null : firstOpen + 1 }
}

// Unseen questions first, then ones last answered wrong, then the rest. Inside
// each group the skills take turns, so a test is never five of the same kind.
export function pickTest<T extends LevelQuestion>(
  pool: T[], lastResult: Map<string, boolean>, size = TEST_SIZE, rand: () => number = Math.random,
): T[] {
  const rank = (q: T) => (!lastResult.has(q.id) ? 0 : lastResult.get(q.id) ? 2 : 1)
  const picked: T[] = []
  for (const r of [0, 1, 2]) {
    const group = pool.filter((q) => rank(q) === r).map((q) => ({ q, k: rand() })).sort((a, b) => a.k - b.k).map((x) => x.q)
    const bySkill = new Map<string, T[]>()
    for (const q of group) bySkill.set(q.skillId, [...(bySkill.get(q.skillId) ?? []), q])
    const queues = [...bySkill.values()]
    while (picked.length < size && queues.some((x) => x.length > 0)) {
      for (const queue of queues) {
        const q = queue.shift()
        if (q && picked.length < size) picked.push(q)
      }
    }
    if (picked.length >= size) break
  }
  return picked.sort((a, b) => a.rating - b.rating)
}
