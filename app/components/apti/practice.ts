// Shared by the Topics, Sets and Today screens.

export interface TopicLevel { total: number; done: number; best: number | null; cleared: boolean }
export interface TopicOverview {
  id: string; domain: string; slug: string; name: string; ord: number; line: string
  total: number; done: number; mistakes: number; next: number | null
  levels: TopicLevel[]
  skills: { id: string; name: string; total: number; mastery: string; attempts: number; correct: number }[]
}
export interface SetOverview {
  group: string; title: string; kind: 'data' | 'passage'; topic: string
  count: number; minutes: number; best: number | null; open: boolean
}
export interface Overview {
  topics: TopicOverview[]; sets: SetOverview[]; today: string[]; saved: number; questions: number
}

export const DOMAIN_ORDER = ['quant', 'logical', 'verbal', 'di', 'business']
export const DOMAIN_NAMES: Record<string, string> = {
  quant: 'Quant', logical: 'Logical reasoning', verbal: 'Verbal', di: 'Data interpretation', business: 'Business maths',
}

export type StartRequest =
  | { kind: 'level'; topicId: string; level?: number }
  | { kind: 'revision'; topicId: string }
  | { kind: 'set'; group: string }
  | { kind: 'saved' }
  | { kind: 'review' }
  | { kind: 'topic'; skillId: string }

export async function startSession(req: StartRequest): Promise<{ setId: string } | { error: string }> {
  try {
    const res = await fetch('/api/apti/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req),
    })
    const d = await res.json()
    return res.ok && d.setId ? { setId: d.setId } : { error: d.error || 'Could not start. Try again.' }
  } catch {
    return { error: 'No connection. Check your internet and try again.' }
  }
}
