// Run: node --test scripts/apti-levels.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { levelCount, splitLevels, topicProgress, pickTest, passed } from '../lib/apti-levels.ts'

const bank = (n: number, skills = 3) => Array.from({ length: n }, (_, i) => ({ id: `q${String(i).padStart(3, '0')}`, skillId: `s${i % skills}`, rating: 900 + ((i * 37) % 500) }))

test('small topics get fewer levels, never an empty one', () => {
  assert.deepEqual([1, 4, 5, 9, 10, 15, 20, 90].map(levelCount), [1, 1, 1, 1, 2, 3, 4, 4])
  for (const n of [5, 8, 11, 23, 90]) for (const l of splitLevels(bank(n))) assert.ok(l.length >= 5)
})

test('levels keep every question once, easiest first', () => {
  const levels = splitLevels(bank(87))
  assert.equal(new Set(levels.flat().map((q) => q.id)).size, 87)
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i][0].rating >= levels[i - 1].at(-1)!.rating)
})

test('four of five clears a level, three does not', () => {
  assert.ok(passed({ correct: 4, total: 5 }))
  assert.ok(!passed({ correct: 3, total: 5 }))
  assert.ok(!passed({ correct: 0, total: 0 }))
})

test('progress points at the first level not cleared', () => {
  const p = topicProgress([{ level: 1, correct: 3, total: 5 }, { level: 1, correct: 4, total: 5 }, { level: 3, correct: 5, total: 5 }], 4)
  assert.deepEqual(p.cleared, [true, false, true, false])
  assert.deepEqual(p.best, [4, null, 5, null])
  assert.equal(p.next, 2)
  assert.equal(topicProgress([1, 2].map((level) => ({ level, correct: 5, total: 5 })), 2).next, null)
})

test('a test prefers unseen questions, then past mistakes', () => {
  const pool = bank(12), last = new Map(pool.slice(0, 9).map((q, i) => [q.id, i !== 4]))
  const ids = pickTest(pool, last).map((q) => q.id)
  assert.equal(new Set(ids).size, 5)
  for (const id of ['q009', 'q010', 'q011', 'q004']) assert.ok(ids.includes(id))
})

test('a fresh test mixes the skills of a topic', () => {
  for (let i = 0; i < 20; i++) assert.equal(new Set(pickTest(bank(60), new Map()).map((q) => q.skillId)).size, 3)
})
