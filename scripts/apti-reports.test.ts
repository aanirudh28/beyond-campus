// Run: node --test scripts/apti-reports.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanReport, reportsCsv, type TestReport } from '../lib/apti-reports.ts'

const NOW = new Date('2026-12-26T00:00:00Z')
const OK = { company: 'Example Co', course: 'BCom', hiring: 'On campus', month: '2026-11', sections: [{ name: 'Quant', questions: '20', minutes: 25 }] }
const good = (extra = {}) => {
  const r = cleanReport({ ...OK, ...extra }, NOW)
  assert.ok('report' in r)
  return r.report
}

test('a short report is enough', () => {
  const r = good()
  assert.deepEqual(r.sections, [{ name: 'Quant', questions: 20, minutes: 25 }])
  assert.equal(r.minutes, null)
  assert.equal(r.negative, '')
})

test('the must-have answers are checked', () => {
  for (const bad of [{ company: ' ' }, { course: 'Wizardry' }, { hiring: '' }, { month: '2026-13' }, { month: '2027-01' }, { sections: [] }, { sections: [null, { name: 'x' }] }])
    assert.ok('error' in cleanReport({ ...OK, ...bad }, NOW), JSON.stringify(bad))
  assert.ok('error' in cleanReport(null, NOW))
})

test('contact details and junk numbers are dropped, unknown fields are not kept', () => {
  const r = good({ notes: 'mail me a.b@example.com or +91 98765 43210, 60 questions in 60 min', minutes: -4, email: 'x@example.com' })
  assert.equal(r.notes, 'mail me [removed] or [removed], 60 questions in 60 min')
  assert.equal(r.minutes, null)
  assert.ok(!('email' in r))
})

test('spreadsheet cells cannot run as formulas', () => {
  const csv = reportsCsv([{ ...good({ role: '=1+1', notes: 'said "hard"' }), at: '2026-12-26T10:00:00Z' } as TestReport & { at: string }])
  assert.ok(csv.includes(`"'=1+1"`) && csv.includes('"said ""hard"""') && csv.includes('Quant (20 questions, 25 min)'))
})
