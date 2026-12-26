// Loads the question packs that ship with the site (content/apti/*.json) into
// the database. Safe to run again: anything already there is left alone, so a
// question edited in the console is never overwritten.

import type { SupabaseClient } from '@supabase/supabase-js'

interface Pack {
  topics: { domain: string; slug: string; name: string; ord: number; meta: { one_liner: string } }[]
  skills: {
    topic: string; slug: string; name: string; ord: number
    benchmark_rating: number; benchmark_seconds: number; prereq_skill_slugs: string[]
  }[]
  questions: { skill: string; rating: number; sec: number; hash: string; seo?: string; payload: unknown }[]
}

const CHUNK = 200

export async function loadPack(svc: SupabaseClient): Promise<{ added: number; inPack: number; live: number }> {
  const pack = (await import('@/content/apti/pack-1.json')).default as unknown as Pack
  const count = async () => {
    const { count: n, error } = await svc.from('apti_questions')
      .select('id', { count: 'exact', head: true }).eq('status', 'approved')
    if (error) throw new Error(error.message)
    return n ?? 0
  }
  const before = await count()

  const topicsRes = await svc.from('apti_topics').upsert(pack.topics, { onConflict: 'slug', ignoreDuplicates: true })
  if (topicsRes.error) throw new Error(topicsRes.error.message)
  const { data: topics, error: tErr } = await svc.from('apti_topics').select('id, slug')
  if (tErr) throw new Error(tErr.message)
  const topicId = new Map((topics ?? []).map((t) => [t.slug as string, t.id as string]))

  const skillsRes = await svc.from('apti_skills').upsert(
    pack.skills.map(({ topic, ...s }) => ({ ...s, topic_id: topicId.get(topic) })),
    { onConflict: 'slug', ignoreDuplicates: true })
  if (skillsRes.error) throw new Error(skillsRes.error.message)
  const { data: skills, error: sErr } = await svc.from('apti_skills').select('id, slug')
  if (sErr) throw new Error(sErr.message)
  const skillId = new Map((skills ?? []).map((s) => [s.slug as string, s.id as string]))

  const missing = [...new Set(pack.questions.map((q) => q.skill).filter((s) => !skillId.has(s)))]
  if (missing.length > 0) throw new Error(`These skills are not in the database: ${missing.join(', ')}`)

  for (let i = 0; i < pack.questions.length; i += CHUNK) {
    const { error } = await svc.from('apti_questions').upsert(
      pack.questions.slice(i, i + CHUNK).map((q) => ({
        skill_id: skillId.get(q.skill), type: 'mcq_single', payload: q.payload, rating: q.rating,
        time_benchmark_sec: q.sec, status: 'approved', content_hash: q.hash, seo_slug: q.seo ?? null,
      })),
      { onConflict: 'skill_id,content_hash', ignoreDuplicates: true })
    if (error) throw new Error(`Stopped after ${i} questions: ${error.message}. Press the button again to continue.`)
  }
  const live = await count()
  return { added: live - before, inPack: pack.questions.length, live }
}
