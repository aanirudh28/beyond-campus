// Apti server helpers — service-role data access + orchestration around the
// pure engine (lib/apti-engine.ts). Only API routes import this.
// Trust boundary: answers/solutions/traps NEVER leave via clientSafeQuestion;
// they are returned only in the grading response after an answer is locked.

import { serviceClient } from '@/lib/tracker'
import {
  buildDailySet, chooseFocusSkills, istDateString, expectedScore,
  pickChallengeQuestions, CHALLENGE_SIZE,
  type CandidateQuestion, type DueReview, type Mastery, type SkillState,
  DEFAULT_SKILL_STATE,
} from '@/lib/apti-engine'

import type { Figure } from '@/lib/apti-figure'
import { splitLevels, topicProgress, pickTest, TEST_SIZE, type TestResult } from '@/lib/apti-levels'

export interface QuestionOption { key: string; text: string; trap: string | null }
export interface QuestionPayload {
  stem_md: string
  passage?: string      // reading comprehension text
  figure?: Figure       // data interpretation table or chart
  group?: string        // questions sharing one passage or chart form a set
  group_title?: string
  options?: QuestionOption[]
  answer: { keys?: string[]; value?: number; tolerance?: number }
  solution_md: string
  shortcut_md?: string
  trap_explanations?: Record<string, string>
  hints?: string[]
}
export interface QuestionRow {
  id: string
  skill_id: string
  type: string
  payload: QuestionPayload
  rating: number
  rating_locked: boolean
  attempts: number
  correct: number
  time_benchmark_sec: number
}
export interface SkillRow {
  id: string
  topic_id: string
  slug: string
  name: string
  ord: number
  benchmark_rating: number
  benchmark_seconds: number
  prereq_skill_slugs: string[]
}
export interface TopicRow { id: string; domain: string; slug: string; name: string; ord: number }
export interface DailySetRow {
  id: string
  user_id: string
  set_date: string
  kind: string
  question_ids: string[]
  review_card_ids: string[]
  cursor: number
  ratings_at_start: Record<string, number>
  completed_at: string | null
  summary: Record<string, unknown> | null
  created_at: string
}
export interface AptiProfile {
  user_id: string
  email: string
  ratings: Record<string, number>
  streak: number
  longest_streak: number
  freezes_left: number
  last_set_date: string | null
}

export interface ClientQuestion {
  id: string
  type: string
  stem_md: string
  passage?: string
  figure?: Figure
  options: { key: string; text: string }[]
  // hints are progressive nudges only — never the answer or solution — so the
  // ladder can render instantly client-side. Taking one flags the attempt as
  // assisted (no rating movement), which the client reports on submit.
  hints: string[]
  skill_name: string
  domain: string
  benchmarkSec: number
}

export function clientSafeQuestion(q: QuestionRow, curriculum: Curriculum): ClientQuestion {
  const skill = curriculum.skillById.get(q.skill_id)
  return {
    id: q.id,
    type: q.type,
    stem_md: q.payload.stem_md,
    passage: q.payload.passage,
    figure: q.payload.figure,
    options: (q.payload.options ?? []).map((o) => ({ key: o.key, text: o.text })),
    hints: q.payload.hints ?? [],
    skill_name: skill?.name ?? '',
    domain: curriculum.domainOfSkill(q.skill_id),
    benchmarkSec: q.time_benchmark_sec,
  }
}

// Supabase returns at most 1,000 rows per request, so anything that can grow
// past that is read page by page.
const PAGE = 1000
export async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>
): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    const rows = (data ?? []) as T[]
    out.push(...rows)
    if (rows.length < PAGE) return out
  }
}

// One light row per question (no answers), cached briefly: the bank only
// changes when new questions are approved or loaded.
export interface BankRow {
  id: string; skill_id: string; rating: number; status: string
  time_benchmark_sec: number; grp: string | null; grp_title: string | null
}
const BANK_TTL_MS = 5 * 60_000
let bankCache: { data: BankRow[]; at: number } | null = null

export async function loadQuestionMeta(): Promise<BankRow[]> {
  if (bankCache && Date.now() - bankCache.at < BANK_TTL_MS) return bankCache.data
  const svc = serviceClient()
  const data = await allRows<BankRow>((from, to) => svc.from('apti_questions')
    .select('id, skill_id, rating, status, time_benchmark_sec, grp:payload->>group, grp_title:payload->>group_title')
    .order('id').range(from, to))
  if (data.length > 0) bankCache = { data, at: Date.now() }
  return data
}
export async function loadBank(): Promise<BankRow[]> {
  return (await loadQuestionMeta()).filter((q) => q.status === 'approved')
}
export function clearAptiCaches() { bankCache = null; curriculumCache = null }

export async function ensureAptiProfile(userId: string, email: string): Promise<AptiProfile> {
  const svc = serviceClient()
  await svc.from('apti_profiles').upsert(
    { user_id: userId, email },
    { onConflict: 'user_id', ignoreDuplicates: true }
  )
  const { data } = await svc.from('apti_profiles').select('*').eq('user_id', userId).single()
  return data as AptiProfile
}

export interface Curriculum {
  topics: TopicRow[]
  skills: SkillRow[]
  skillById: Map<string, SkillRow>
  domainOfSkill: (skillId: string) => string
  prereqBySkillId: Record<string, string[]>   // skill id → prerequisite skill ids
}

const DOMAIN_ORDER = ['quant', 'logical', 'verbal', 'di', 'business']
function domainRank(domain: string): number {
  const i = DOMAIN_ORDER.indexOf(domain)
  return i === -1 ? DOMAIN_ORDER.length : i
}

// Module-level cache: the curriculum changes only when the founder edits
// content, and a 5-minute staleness window is invisible to students. Saves
// 2 Supabase round trips on every answer.
const CURRICULUM_TTL_MS = 5 * 60_000
let curriculumCache: { data: Curriculum; at: number } | null = null

export async function loadCurriculum(): Promise<Curriculum> {
  const cached = curriculumCache
  if (cached && Date.now() - cached.at < CURRICULUM_TTL_MS) return cached.data

  const svc = serviceClient()
  const [{ data: topics, error: topicsErr }, { data: skills, error: skillsErr }] = await Promise.all([
    svc.from('apti_topics').select('*').order('ord'),
    svc.from('apti_skills').select('*').order('ord'),
  ])
  const topicById = new Map((topics ?? []).map((t: TopicRow) => [t.id, t]))
  // Curriculum order: foundation loop first — quant arithmetic before logical
  // before verbal (docs/aptitude/03 sequencing), then topic ord, then skill ord.
  const orderedSkills = [...(skills ?? [])].sort((a: SkillRow, b: SkillRow) => {
    if (a.topic_id === b.topic_id) return a.ord - b.ord
    const ta = topicById.get(a.topic_id) as TopicRow, tb = topicById.get(b.topic_id) as TopicRow
    return domainRank(ta.domain) - domainRank(tb.domain) || ta.ord - tb.ord || ta.slug.localeCompare(tb.slug)
  })
  const domainBySkill = new Map(
    orderedSkills.map((s: SkillRow) => [s.id, (topicById.get(s.topic_id) as TopicRow).domain])
  )
  // resolve prereq slugs → ids once, dropping any that don't exist in the bank
  const idBySlug = new Map(orderedSkills.map((s: SkillRow) => [s.slug, s.id]))
  const prereqBySkillId: Record<string, string[]> = {}
  for (const s of orderedSkills as SkillRow[]) {
    const ids = (s.prereq_skill_slugs ?? [])
      .map((slug) => idBySlug.get(slug))
      .filter((id): id is string => !!id)
    if (ids.length > 0) prereqBySkillId[s.id] = ids
  }
  const data: Curriculum = {
    topics: (topics ?? []) as TopicRow[],
    skills: orderedSkills as SkillRow[],
    skillById: new Map(orderedSkills.map((s: SkillRow) => [s.id, s])),
    domainOfSkill: (skillId: string) => domainBySkill.get(skillId) ?? 'quant',
    prereqBySkillId,
  }
  // Never cache a failed load: an empty curriculum cached for 5 minutes made every
  // public topic page answer 404 during Supabase hiccups, and Google dropped them.
  if (!topicsErr && !skillsErr && data.topics.length > 0) curriculumCache = { data, at: Date.now() }
  return data
}

export function rowToSkillState(row: Record<string, unknown> | null): SkillState {
  if (!row) return { ...DEFAULT_SKILL_STATE }
  return {
    rating: row.rating as number,
    attempts: row.attempts as number,
    correct: row.correct as number,
    rolling: (row.rolling as number[]) ?? [],
    timesMs: (row.times_ms as number[]) ?? [],
    mastery: row.mastery as Mastery,
    probeStreak: (row.probe_streak as number) ?? 0,
  }
}

export async function recentQuestionIds(userId: string, days: number): Promise<string[]> {
  const svc = serviceClient()
  const since = new Date(Date.now() - days * 86_400_000).toISOString()
  const rows = await allRows<{ question_id: string }>((from, to) => svc.from('apti_attempts')
    .select('question_id').eq('user_id', userId).gte('created_at', since).order('id').range(from, to))
  return rows.map((r) => r.question_id)
}

export async function getOrBuildTodaySet(userId: string, profile: AptiProfile): Promise<DailySetRow> {
  const svc = serviceClient()
  const today = istDateString()

  const { data: existing } = await svc
    .from('apti_daily_sets').select('*')
    .eq('user_id', userId).eq('set_date', today).eq('kind', 'daily')
    .maybeSingle()
  if (existing) return existing as DailySetRow

  const curriculum = await loadCurriculum()

  const [{ data: stateRows }, { data: dueCards }, recentAttempts, bank] =
    await Promise.all([
      svc.from('apti_skill_state').select('*').eq('user_id', userId),
      svc.from('apti_review_cards')
        .select('id, question_id, skill_id')
        .eq('user_id', userId).eq('redeemed', false)
        .not('question_id', 'is', null)
        .lte('due_at', new Date().toISOString())
        .order('due_at').limit(6),
      recentQuestionIds(userId, 60),
      loadBank(),
    ])

  const seen = new Set(recentAttempts)
  // due review questions enter through their cards, not the adaptive pool
  const dueQuestionIds = new Set((dueCards ?? []).map((c: { question_id: string }) => c.question_id))
  const candidates: CandidateQuestion[] = bank
    .filter((q) => !seen.has(q.id) && !dueQuestionIds.has(q.id))
    .map((q) => ({ id: q.id, skillId: q.skill_id, rating: q.rating }))

  const skillRatings: Record<string, number> = {}
  const masteryBySkill: Record<string, { mastery: Mastery }> = {}
  const practiced: string[] = []
  for (const row of stateRows ?? []) {
    skillRatings[row.skill_id] = row.rating
    masteryBySkill[row.skill_id] = { mastery: row.mastery }
    if (row.attempts > 0) practiced.push(row.skill_id)
  }

  const focus = chooseFocusSkills(
    curriculum.skills.map((s) => s.id),
    masteryBySkill,
    curriculum.prereqBySkillId,
    { domainOf: curriculum.domainOfSkill, day: Math.floor(Date.parse(today) / 86_400_000) }
  )
  const dueReviews: DueReview[] = (dueCards ?? []).map(
    (c: { id: string; question_id: string; skill_id: string }) => ({
      cardId: c.id, questionId: c.question_id, skillId: c.skill_id,
    })
  )

  // Day 1 is a gentler 8; every other day is the full 10.
  const isFirstDay = (stateRows ?? []).length === 0
  const plan = buildDailySet({
    dueReviews,
    candidates,
    skillRatings,
    focusSkillIds: focus,
    practicedSkillIds: practiced,
    size: isFirstDay ? 8 : 10,
  })

  const { data: created, error } = await svc
    .from('apti_daily_sets')
    .insert({
      user_id: userId,
      set_date: today,
      kind: 'daily',
      question_ids: plan.questionIds,
      review_card_ids: plan.reviewCardIds,
      ratings_at_start: profile.ratings ?? {},
    })
    .select('*')
    .single()
  if (error) {
    // race with a parallel request: unique(user_id, set_date, kind) → refetch
    const { data: raced } = await svc
      .from('apti_daily_sets').select('*')
      .eq('user_id', userId).eq('set_date', today).eq('kind', 'daily').single()
    return raced as DailySetRow
  }
  return created as DailySetRow
}

export async function loadSetQuestions(ids: string[]): Promise<QuestionRow[]> {
  if (ids.length === 0) return []
  const svc = serviceClient()
  const { data } = await svc.from('apti_questions').select('*').in('id', ids)
  const byId = new Map((data ?? []).map((q: QuestionRow) => [q.id, q]))
  return ids.map((id) => byId.get(id)).filter(Boolean) as QuestionRow[]
}

export async function getOwnedSet(userId: string, setId: string): Promise<DailySetRow | null> {
  const svc = serviceClient()
  const { data } = await svc.from('apti_daily_sets').select('*').eq('id', setId).maybeSingle()
  const set = data as DailySetRow | null
  return set && set.user_id === userId ? set : null
}

// On-demand skill session (from the mastery map): 8 questions hugging the
// student's flow band. Prefers unseen questions; with a young bank, falls
// back to least-recently relevant seen ones rather than refusing to practice.
export async function buildTopicSession(userId: string, skillId: string): Promise<DailySetRow | { error: string }> {
  const svc = serviceClient()
  const [{ data: profile }, { data: state }, fullBank, recent] = await Promise.all([
    svc.from('apti_profiles').select('ratings').eq('user_id', userId).single(),
    svc.from('apti_skill_state').select('rating').eq('user_id', userId).eq('skill_id', skillId).maybeSingle(),
    loadBank(),
    recentQuestionIds(userId, 60),
  ])
  const bank = fullBank.filter((q) => q.skill_id === skillId)
  if (bank.length === 0) return { error: 'No questions for this skill yet' }

  const userRating = state?.rating ?? 1000
  const seen = new Set(recent)
  const closeness = (q: { rating: number }) => Math.abs(expectedScore(userRating, q.rating) - 0.75)
  const unseen = bank.filter((q) => !seen.has(q.id)).sort((a, b) => closeness(a) - closeness(b))
  const fallback = bank.filter((q) => seen.has(q.id)).sort((a, b) => closeness(a) - closeness(b))
  const ids = [...unseen, ...fallback].slice(0, 8).map((q) => q.id)

  const { data: created, error } = await svc.from('apti_daily_sets').insert({
    user_id: userId,
    set_date: istDateString(),
    kind: 'topic',
    question_ids: ids,
    ratings_at_start: profile?.ratings ?? {},
  }).select('*').single()
  if (error) {
    return { error: error.code === '23505'
      ? 'One extra session per day for now — paste supabase/apti-upgrade-1.sql to unlock unlimited sessions.'
      : 'Could not start the session' }
  }
  return created as DailySetRow
}

// "Clear your backlog" session: everything due in the redemption queue, up to 8.
export async function buildReviewSession(userId: string): Promise<DailySetRow | { error: string }> {
  const svc = serviceClient()
  const [{ data: profile }, { data: due }] = await Promise.all([
    svc.from('apti_profiles').select('ratings').eq('user_id', userId).single(),
    svc.from('apti_review_cards')
      .select('id, question_id')
      .eq('user_id', userId).eq('redeemed', false)
      .not('question_id', 'is', null)
      .lte('due_at', new Date().toISOString())
      .order('due_at').limit(8),
  ])
  if (!due || due.length === 0) return { error: 'Nothing due — your backlog is clear' }

  const { data: created, error } = await svc.from('apti_daily_sets').insert({
    user_id: userId,
    set_date: istDateString(),
    kind: 'review',
    question_ids: due.map((c: { question_id: string }) => c.question_id),
    review_card_ids: due.map((c: { id: string }) => c.id),
    ratings_at_start: profile?.ratings ?? {},
  }).select('*').single()
  if (error) {
    return { error: error.code === '23505'
      ? 'One extra session per day for now — paste supabase/apti-upgrade-1.sql to unlock unlimited sessions.'
      : 'Could not start the session' }
  }
  return created as DailySetRow
}

// ---------- daily challenge (needs supabase/apti-upgrade-3.sql) ----------

export interface ChallengeRow { challenge_date: string; question_ids: string[] }

// Get-or-create today's global challenge. Returns null when the table hasn't
// been created yet (upgrade-3 not pasted) so callers can hide the feature
// instead of breaking the Today page.
export async function ensureTodayChallenge(): Promise<ChallengeRow | null> {
  const svc = serviceClient()
  const today = istDateString()

  const { data: existing, error: readError } = await svc
    .from('apti_daily_challenges').select('*')
    .eq('challenge_date', today).maybeSingle()
  if (readError) return null // table missing → feature off
  if (existing) return existing as ChallengeRow

  const [{ data: recent }, bank, curriculum] = await Promise.all([
    svc.from('apti_daily_challenges')
      .select('question_ids')
      .order('challenge_date', { ascending: false })
      .limit(60),
    loadBank(),
    loadCurriculum(),
  ])
  const recentIds = new Set((recent ?? []).flatMap((r: { question_ids: string[] }) => r.question_ids))
  const candidates = bank.map((q) => ({
    id: q.id,
    domain: curriculum.domainOfSkill(q.skill_id),
    rating: q.rating,
  }))
  const ids = pickChallengeQuestions(candidates, recentIds)
  if (ids.length < CHALLENGE_SIZE) return null // bank too young — feature off

  const { error } = await svc.from('apti_daily_challenges')
    .insert({ challenge_date: today, question_ids: ids })
  if (error && error.code !== '23505') return null
  // 23505 = a parallel request won the insert race — read theirs
  const { data: row } = await svc
    .from('apti_daily_challenges').select('*')
    .eq('challenge_date', today).single()
  return row as ChallengeRow | null
}

// Powers the Today page's "next up" cards: what's due, and where you're weakest.
export async function getNextUp(userId: string) {
  const svc = serviceClient()
  const curriculum = await loadCurriculum()
  const [{ count: dueCount }, { data: states }] = await Promise.all([
    svc.from('apti_review_cards')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId).eq('redeemed', false)
      .not('question_id', 'is', null)
      .lte('due_at', new Date().toISOString()),
    svc.from('apti_skill_state').select('skill_id, attempts, correct, mastery').eq('user_id', userId),
  ])
  let weakest: { id: string; slug: string; name: string; accuracy: number } | null = null
  for (const s of states ?? []) {
    if (s.attempts < 4) continue
    const acc = s.correct / s.attempts
    if (acc >= 0.8) continue
    if (!weakest || acc < weakest.accuracy) {
      const skill = curriculum.skillById.get(s.skill_id)
      if (skill) weakest = { id: skill.id, slug: skill.slug, name: skill.name, accuracy: acc }
    }
  }
  return {
    dueReviews: dueCount ?? 0,
    weakestSkill: weakest ? { ...weakest, accuracy: Math.round(weakest.accuracy * 100) } : null,
  }
}

// Attempt-weighted mean of skill ratings within one domain. Pure — the
// answer route passes rows it already holds (with the fresh rating patched
// in) instead of re-querying.
export function computeDomainRating(
  rows: { skill_id: string; rating: number; attempts: number }[],
  curriculum: Curriculum,
  domain: string
): number | null {
  const inDomain = rows.filter((r) => curriculum.domainOfSkill(r.skill_id) === domain)
  if (inDomain.length === 0) return null
  let weight = 0, sum = 0
  for (const r of inDomain) {
    const w = Math.max(1, r.attempts)
    weight += w
    sum += r.rating * w
  }
  return Math.round(sum / weight)
}

// ---------- topic levels, question sets, saved questions ----------

// What a practice session was for. Lives in the set's summary from the start,
// so progress needs no extra tables.
export interface TestInfo {
  mode: 'level' | 'revision' | 'set' | 'saved'
  title: string
  topicId?: string
  level?: number
  levels?: number
  group?: string
}
interface TestSetRow {
  id: string; completed_at: string | null; cursor: number
  summary: { test?: TestInfo; correct?: number; total?: number } | null
}

async function loadTests(userId: string): Promise<TestSetRow[]> {
  const svc = serviceClient()
  return allRows<TestSetRow>((from, to) => svc.from('apti_daily_sets')
    .select('id, completed_at, cursor, summary')
    .eq('user_id', userId).eq('kind', 'topic').not('summary->test', 'is', null)
    .order('created_at', { ascending: false }).order('id').range(from, to))
}

// question id -> was the latest answer right?
async function loadLastResults(userId: string): Promise<Map<string, boolean>> {
  const svc = serviceClient()
  const rows = await allRows<{ question_id: string; correct: boolean }>((from, to) => svc.from('apti_attempts')
    .select('question_id, correct').eq('user_id', userId).order('id').range(from, to))
  return new Map(rows.map((r) => [r.question_id, r.correct]))
}

export async function savedQuestionIds(userId: string): Promise<string[]> {
  const svc = serviceClient()
  const rows = await allRows<{ name: string; props: { questionId?: string } }>((from, to) => svc.from('apti_events')
    .select('name, props').eq('user_id', userId).in('name', ['question_saved', 'question_unsaved'])
    .order('id').range(from, to))
  const saved = new Set<string>()
  for (const r of rows) {
    if (!r.props?.questionId) continue
    saved.delete(r.props.questionId)
    if (r.name === 'question_saved') saved.add(r.props.questionId)
  }
  return [...saved].reverse()
}

const toLevel = (q: BankRow) => ({ id: q.id, skillId: q.skill_id, rating: q.rating })
const testResults = (tests: TestSetRow[], topicId: string): TestResult[] => tests
  .filter((t) => t.completed_at && t.summary?.test?.mode === 'level' && t.summary.test.topicId === topicId)
  .map((t) => ({ level: t.summary!.test!.level ?? 1, correct: t.summary!.correct ?? 0, total: t.summary!.total ?? 0 }))

async function createTest(userId: string, ids: string[], test: TestInfo): Promise<DailySetRow | { error: string }> {
  const svc = serviceClient()
  const { data: profile } = await svc.from('apti_profiles').select('ratings').eq('user_id', userId).maybeSingle()
  const { data, error } = await svc.from('apti_daily_sets').insert({
    user_id: userId, set_date: istDateString(), kind: 'topic', question_ids: ids,
    ratings_at_start: profile?.ratings ?? {}, summary: { test },
  }).select('*').single()
  return error ? { error: 'Could not start the session' } : data as DailySetRow
}

const resume = (tests: TestSetRow[], same: (t: TestInfo) => boolean) =>
  tests.find((t) => !t.completed_at && t.summary?.test && same(t.summary.test))

export async function buildLevelTest(userId: string, topicId: string, level?: number): Promise<{ id: string } | { error: string }> {
  const [curriculum, bank, tests] = await Promise.all([loadCurriculum(), loadBank(), loadTests(userId)])
  const topic = curriculum.topics.find((t) => t.id === topicId)
  if (!topic) return { error: 'Topic not found' }
  const skillIds = new Set(curriculum.skills.filter((s) => s.topic_id === topicId).map((s) => s.id))
  const levels = splitLevels(bank.filter((q) => skillIds.has(q.skill_id)).map(toLevel))
  const n = level ?? topicProgress(testResults(tests, topicId), levels.length).next ?? levels.length
  const pool = levels[n - 1]
  if (!pool?.length) return { error: 'No questions at this level yet' }
  const open = resume(tests, (t) => t.mode === 'level' && t.topicId === topicId && t.level === n)
  if (open) return { id: open.id }
  const picked = pickTest(pool, await loadLastResults(userId))
  return createTest(userId, picked.map((q) => q.id), {
    mode: 'level', title: topic.name, topicId, level: n, levels: levels.length,
  })
}

// Past mistakes in a topic first; tops up with unseen questions.
export async function buildRevision(userId: string, topicId: string): Promise<{ id: string } | { error: string }> {
  const [curriculum, bank, last] = await Promise.all([loadCurriculum(), loadBank(), loadLastResults(userId)])
  const topic = curriculum.topics.find((t) => t.id === topicId)
  if (!topic) return { error: 'Topic not found' }
  const skillIds = new Set(curriculum.skills.filter((s) => s.topic_id === topicId).map((s) => s.id))
  const pool = bank.filter((q) => skillIds.has(q.skill_id)).map(toLevel)
  if (pool.length === 0) return { error: 'No questions in this topic yet' }
  const wrong = pickTest(pool.filter((q) => last.get(q.id) === false), new Map(), 8)
  const have = new Set(wrong.map((q) => q.id))
  const rest = wrong.length >= TEST_SIZE ? [] : pickTest(pool.filter((q) => !have.has(q.id)), last, TEST_SIZE - wrong.length)
  return createTest(userId, [...wrong, ...rest].map((q) => q.id), { mode: 'revision', title: `${topic.name} revision`, topicId })
}

export async function buildGroupTest(userId: string, group: string): Promise<{ id: string } | { error: string }> {
  const [bank, tests] = await Promise.all([loadBank(), loadTests(userId)])
  const qs = bank.filter((q) => q.grp === group).sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id))
  if (qs.length === 0) return { error: 'Set not found' }
  const open = resume(tests, (t) => t.mode === 'set' && t.group === group)
  if (open) return { id: open.id }
  return createTest(userId, qs.map((q) => q.id), { mode: 'set', title: qs[0].grp_title ?? 'Question set', group })
}

export async function buildSavedTest(userId: string): Promise<{ id: string } | { error: string }> {
  const [saved, bank] = await Promise.all([savedQuestionIds(userId), loadBank()])
  const live = new Set(bank.map((q) => q.id))
  const ids = saved.filter((id) => live.has(id)).slice(0, 10)
  if (ids.length === 0) return { error: 'You have no saved questions yet' }
  return createTest(userId, ids, { mode: 'saved', title: 'Saved questions' })
}

// Everything the Topics and Sets pages need, in one call.
export async function getPracticeOverview(userId: string) {
  const svc = serviceClient()
  const [curriculum, bank, tests, last, saved, { data: states }] = await Promise.all([
    loadCurriculum(), loadBank(), loadTests(userId), loadLastResults(userId), savedQuestionIds(userId),
    svc.from('apti_skill_state').select('skill_id, mastery, attempts, correct').eq('user_id', userId),
  ])
  const stateOf = new Map((states ?? []).map((s) => [s.skill_id as string, s]))
  const bySkill = new Map<string, BankRow[]>()
  for (const q of bank) {
    const list = bySkill.get(q.skill_id)
    if (list) list.push(q)
    else bySkill.set(q.skill_id, [q])
  }

  const topics = curriculum.topics.map((t) => {
    const skills = curriculum.skills.filter((s) => s.topic_id === t.id)
    const qs = skills.flatMap((s) => bySkill.get(s.id) ?? [])
    const levels = qs.length > 0 ? splitLevels(qs.map(toLevel)) : []
    const p = topicProgress(testResults(tests, t.id), levels.length)
    return {
      id: t.id, domain: t.domain, slug: t.slug, name: t.name, ord: t.ord,
      line: (t as TopicRow & { meta?: { one_liner?: string } }).meta?.one_liner ?? '',
      total: qs.length,
      done: qs.filter((q) => last.has(q.id)).length,
      mistakes: qs.filter((q) => last.get(q.id) === false).length,
      next: p.next,
      levels: levels.map((l, i) => ({
        total: l.length, done: l.filter((q) => last.has(q.id)).length, best: p.best[i], cleared: p.cleared[i],
      })),
      skills: skills.filter((s) => bySkill.has(s.id)).map((s) => {
        const st = stateOf.get(s.id)
        return {
          id: s.id, name: s.name, total: bySkill.get(s.id)!.length,
          mastery: (st?.mastery as string) ?? 'unseen', attempts: (st?.attempts as number) ?? 0, correct: (st?.correct as number) ?? 0,
        }
      }),
    }
  }).filter((t) => t.total > 0)

  const groups = new Map<string, BankRow[]>()
  for (const q of bank) if (q.grp) groups.set(q.grp, [...(groups.get(q.grp) ?? []), q])
  const sets = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([group, qs]) => {
    const mine = tests.filter((t) => t.summary?.test?.group === group)
    const finished = mine.filter((t) => t.completed_at)
    return {
      group, title: qs[0].grp_title ?? 'Question set',
      kind: curriculum.domainOfSkill(qs[0].skill_id) === 'verbal' ? 'passage' as const : 'data' as const,
      topic: curriculum.topics.find((t) => t.id === curriculum.skillById.get(qs[0].skill_id)?.topic_id)?.name ?? '',
      count: qs.length,
      minutes: Math.max(1, Math.round(qs.reduce((n, q) => n + q.time_benchmark_sec, 0) / 60)),
      best: finished.length > 0 ? Math.max(...finished.map((t) => t.summary?.correct ?? 0)) : null,
      open: mine.some((t) => !t.completed_at),
    }
  })
  // The same data set and passage for everyone each day, in a fixed rotation.
  const day = Math.floor(Date.parse(istDateString()) / 86_400_000)
  const today = (['data', 'passage'] as const)
    .map((k) => sets.filter((s) => s.kind === k)).filter((l) => l.length > 0).map((l) => l[day % l.length].group)
  return { topics, sets, today, saved: saved.length, questions: bank.length }
}
