// Run: node --test scripts/apti-mock.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyseMock, bandCuts, bandOf, pickSection, minutesText, type MockItem, type PoolQuestion } from '../lib/apti-mock-core.ts'

const pool = (n: number): PoolQuestion[] => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, skill_id: `k${i % 9}`, rating: 800 + ((i * 53) % 600), grp: null }))
const sets = (n: number, size = 5): PoolQuestion[] => Array.from({ length: n * size }, (_, i) => ({ id: `g${i}`, skill_id: 'gk', rating: 1000, grp: `set${Math.floor(i / size)}` }))

test('a section has the right size, no repeats and a fixed mix', () => {
  const p = pool(200), cuts = bandCuts(p.map((q) => q.rating)), by = new Map(p.map((q) => [q.id, q]))
  for (let i = 0; i < 30; i++) {
    const ids = pickSection({ pool: p, count: 15, groups: 0, groupSize: 0, seen: new Set() })
    assert.equal(new Set(ids).size, 15)
    const c = { easy: 0, medium: 0, hard: 0 }
    for (const id of ids) c[bandOf(by.get(id)!.rating, cuts)]++
    assert.deepEqual(c, { easy: 5, medium: 5, hard: 5 })
    assert.ok(new Set(ids.map((id) => by.get(id)!.skill_id)).size >= 7)
  }
})

test('chart sets stay together and new ones come first', () => {
  const p = sets(4), seen = new Set(p.slice(0, 10).map((q) => q.id))
  const ids = pickSection({ pool: p, count: 8, groups: 2, groupSize: 4, seen })
  assert.equal(ids.length, 8)
  const g = ids.map((id) => p.find((q) => q.id === id)!.grp)
  assert.equal(new Set(g.slice(0, 4)).size, 1)
  assert.equal(new Set(g.slice(4)).size, 1)
  assert.ok(ids.every((id) => !seen.has(id)))
})

test('unseen questions win, and a small bank still fills what it can', () => {
  const p = pool(60), seen = new Set(p.slice(0, 30).map((q) => q.id))
  const fresh = pickSection({ pool: p, count: 10, groups: 0, groupSize: 0, seen }).filter((id) => !seen.has(id)).length
  assert.ok(fresh >= 8, `${fresh}`)
  assert.equal(pickSection({ pool: pool(6), count: 15, groups: 1, groupSize: 4, seen }).length, 6)
})

const item = (n: number, x: Partial<MockItem> = {}): MockItem => ({ n, section: 'Quant', skillId: 'a', skill: 'A', topicId: 't1', topic: 'Ratios', band: 'medium', status: 'right', seconds: 50, target: 60, ...x })

test('the report adds up and finds what cost marks', () => {
  const items = [
    item(1), item(2, { band: 'easy', status: 'wrong', seconds: 10 }), item(3, { band: 'easy', status: 'wrong', seconds: 12 }),
    item(4, { band: 'hard', status: 'wrong', seconds: 240, topicId: 't2', topic: 'Series' }), item(5, { band: 'easy', status: 'blank', seconds: 0, section: 'Verbal', topicId: 't3', topic: 'Grammar' }),
  ]
  const a = analyseMock(items)
  assert.deepEqual([a.bands.easy.wrong, a.bands.easy.blank, a.bands.hard.wrong, a.easyMissed], [2, 1, 1, 3])
  assert.equal(a.sections.reduce((s, x) => s + x.total, 0), 5)
  assert.equal(a.lostSeconds, 240)
  assert.equal(a.withPenalty, 0.25)
  assert.equal(a.fixes.length, 3)
  assert.equal(a.fixes[0].kind, 'time')
  assert.deepEqual(a.fixes.find((f) => f.kind === 'easy')?.questions, [2, 3])
})

test('a perfect paper has nothing to fix, a blank one says so plainly', () => {
  assert.deepEqual(analyseMock([item(1), item(2)]).fixes, [])
  const b = analyseMock([1, 2, 3].map((n) => item(n, { status: 'blank', seconds: 0, band: 'easy' })))
  assert.equal(b.fixes.find((f) => f.kind === 'blank')?.title, 'See the whole paper: 3 questions left blank')
  assert.equal(b.withPenalty, 0)
  assert.equal(minutesText(61), '1 minute')
})
