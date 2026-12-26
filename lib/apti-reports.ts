// Test reports: what a student says their campus test looked like. Kept in
// apti_events (name 'test_report'), with nothing that identifies the student.
// Reports are raw material for the founder to read. Nothing is published
// from them automatically.

export const REPORT_EVENT = 'test_report'

// Typing suggestions only. We make no claim about any company's test.
export const COMPANY_NAMES = ['Accenture', 'Amazon', 'Axis Bank', 'Deloitte', 'EY', 'HDFC Bank', 'HUL', 'ICICI Bank', 'KPMG', 'PwC'] as const

export const COURSES = ['BCom', 'BBA / BMS', 'BAF / BFM / BBI', 'BA', 'BA / BSc Economics', 'BSc', 'BCA', 'BTech / BE', 'MBA / PGDM', 'MCom', 'CA / CMA / CS', 'Other'] as const
export const HIRING = ['On campus', 'Pool or joint campus', 'Off campus', 'Internship'] as const
export const SECTIONS = ['Quant', 'Logical reasoning', 'English or verbal', 'Data interpretation', 'General or business awareness', 'Accounts or finance', 'Excel', 'Speaking or voice test', 'Personality or situations', 'Games', 'Coding', 'Other'] as const
export const ROUNDS = ['Group discussion', 'Case or assignment', 'Video interview', 'Technical interview', 'HR interview'] as const
export const YES_NO = ['Yes', 'No', 'Not sure'] as const
export const RESULTS = ['Cleared it', 'Did not clear', 'Waiting', 'Rather not say'] as const

export interface TestReport {
  company: string
  role: string
  course: string
  hiring: string
  month: string // YYYY-MM
  college: string
  platform: string
  minutes: number | null
  sections: { name: string; questions: number | null; minutes: number | null }[]
  negative: string
  calculator: string
  goBack: string
  rounds: string[]
  result: string
  notes: string
}

// Free text loses anything that looks like an email address or phone number.
const text = (v: unknown, max: number) => (typeof v === 'string' ? v : '')
  .replace(/\S+@\S+\.\S+/g, '[removed]')
  .replace(/\+?\d(?:[\s-]?\d){9,}/g, '[removed]')
  .replace(/\s+/g, ' ').trim().slice(0, max)
const oneOf = (list: readonly string[], v: unknown) => (typeof v === 'string' && list.includes(v) ? v : '')
const num = (v: unknown, max: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
  return Number.isInteger(n) && n > 0 && n <= max ? n : null
}

export function cleanReport(input: unknown, today = new Date()): { report: TestReport } | { error: string } {
  const b = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const report: TestReport = {
    company: text(b.company, 80),
    role: text(b.role, 80),
    course: oneOf(COURSES, b.course),
    hiring: oneOf(HIRING, b.hiring),
    month: typeof b.month === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(b.month) ? b.month : '',
    college: text(b.college, 100),
    platform: text(b.platform, 60),
    minutes: num(b.minutes, 400),
    sections: (Array.isArray(b.sections) ? b.sections : []).slice(0, SECTIONS.length).flatMap((s) => {
      const name = oneOf(SECTIONS, s?.name)
      return name ? [{ name, questions: num(s.questions, 200), minutes: num(s.minutes, 200) }] : []
    }),
    negative: oneOf(YES_NO, b.negative),
    calculator: oneOf(YES_NO, b.calculator),
    goBack: oneOf(YES_NO, b.goBack),
    rounds: (Array.isArray(b.rounds) ? b.rounds : []).filter((r, i, all) => oneOf(ROUNDS, r) && all.indexOf(r) === i),
    result: oneOf(RESULTS, b.result),
    notes: text(b.notes, 1000),
  }
  if (report.company.length < 2) return { error: 'Tell us which company it was.' }
  if (!report.course) return { error: 'Pick your course.' }
  if (!report.hiring) return { error: 'Pick how you were hired.' }
  if (!report.month) return { error: 'Pick the month you took the test.' }
  if (report.month > today.toISOString().slice(0, 7)) return { error: 'That month has not happened yet.' }
  if (report.sections.length === 0) return { error: 'Pick at least one section that was in the test.' }
  return { report }
}

// For the founder's spreadsheet. A leading = + - @ would run as a formula.
export function reportsCsv(rows: (TestReport & { at: string })[]): string {
  const cell = (v: unknown) => {
    const s = String(v ?? '')
    return `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
  }
  const head = ['Sent on', 'Company', 'Role', 'Course', 'Hiring', 'Test month', 'College', 'Platform', 'Total minutes', 'Sections', 'Negative marking', 'Calculator', 'Could go back', 'Next rounds', 'Result', 'Notes']
  return [head, ...rows.map((r) => [
    r.at.slice(0, 10), r.company, r.role, r.course, r.hiring, r.month, r.college, r.platform, r.minutes,
    r.sections.map(sectionLine).join('; '), r.negative, r.calculator, r.goBack, r.rounds.join('; '), r.result, r.notes,
  ])].map((r) => r.map(cell).join(',')).join('\r\n')
}

export function sectionLine(s: TestReport['sections'][number]): string {
  const detail = [s.questions && `${s.questions} questions`, s.minutes && `${s.minutes} min`].filter(Boolean).join(', ')
  return detail ? `${s.name} (${detail})` : s.name
}
