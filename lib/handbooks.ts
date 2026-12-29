// The 8 finance handbooks. Shared by the public page, the download route and the sitemap.
//
// Handbook 1 is free and sits in /public/handbooks. Everything else belongs to the ₹299 pack and
// must NEVER be added to this repo (it is public on GitHub). Those files live in the private
// `cohort-files` Storage bucket, in a folder called `handbooks`, and are served by
// /api/handbooks/<id> as short-lived signed links.

export const HANDBOOKS_PAGE = '/resources/finance-handbooks'
export const FREE_HANDBOOK = '/handbooks/accounting-interview-handbook.pdf'
export const HANDBOOK_GUIDE = '/handbooks/which-finance-handbook-to-read.pdf'

export type HandbookFile = { id: string; label: string; match: RegExp }
export type Handbook = {
  no: number
  title: string
  tag: string
  desc: string
  pages: number
  workbook?: string
  free?: boolean
  files: HandbookFile[]   // private files only; matched on the uploaded file's name
}

export const HANDBOOKS: Handbook[] = [
  { no: 1, title: 'Accounting', tag: 'Start here', pages: 79, free: true, files: [],
    desc: 'Read any set of accounts, link the three statements and spot red flags. With 100 interview questions, answered.' },
  { no: 2, title: 'Corporate Finance and Valuation', tag: 'The base', pages: 96,
    desc: 'NPV, cost of capital, borrowing or selling shares, and a DCF built from scratch for one company.',
    files: [{ id: 'handbook-2', label: 'Handbook 2 (PDF)', match: /handbook\W*2\b.*\.pdf$/i }] },
  { no: 3, title: 'Markets and the Economy', tag: 'Markets', pages: 142,
    desc: 'Inflation, RBI, the rupee, bonds, the yield curve, futures and options. With 120 questions, answered.',
    files: [{ id: 'handbook-3', label: 'Handbook 3 (PDF)', match: /handbook\W*3\b.*\.pdf$/i }] },
  { no: 4, title: 'Credit, Risk and Banking', tag: 'Credit', pages: 147, workbook: '2 Excel workbooks',
    desc: 'A company wants ₹130 crore. Read its accounts, test the forecast, price the loan and decide.',
    files: [
      { id: 'handbook-4', label: 'Handbook 4 (PDF)', match: /handbook\W*4\b.*\.pdf$/i },
      { id: 'loan-workbook-practice', label: 'Practice workbook', match: /loan.*practice.*\.xlsx$/i },
      { id: 'loan-workbook-solved', label: 'Solved workbook', match: /loan.*solved.*\.xlsx$/i },
    ] },
  { no: 5, title: 'The Interview Playbook', tag: 'For everyone', pages: 162, workbook: 'Excel workbook',
    desc: 'The CV, getting replies, your story, the technical round, tests, cases, group discussions and the offer.',
    files: [
      { id: 'handbook-5', label: 'Handbook 5 (PDF)', match: /handbook\W*5\b.*\.pdf$/i },
      { id: 'interview-workbook', label: 'Workbook', match: /interview.*workbook.*\.xlsx$/i },
    ] },
  { no: 6, title: 'Venture Capital', tag: 'Specialist', pages: 175, workbook: 'Excel workbook',
    desc: 'One start-up from first cheque to exit: market size, cap tables, term sheets, who gets paid, and the memo.',
    files: [
      { id: 'handbook-6', label: 'Handbook 6 (PDF)', match: /handbook\W*6\b.*\.pdf$/i },
      { id: 'venture-workbook', label: 'Workbook', match: /venture.*workbook.*\.xlsx$/i },
    ] },
  { no: 7, title: 'Investment Banking', tag: 'Specialist', pages: 159, workbook: 'Excel workbook',
    desc: 'Sell a company from pitch to signing: peers, DCF, football field, merger maths, buyouts and IPOs.',
    files: [
      { id: 'handbook-7', label: 'Handbook 7 (PDF)', match: /handbook\W*7\b.*\.pdf$/i },
      { id: 'banking-workbook', label: 'Workbook', match: /investment.*workbook.*\.xlsx$/i },
    ] },
  { no: 8, title: 'Equity Research', tag: 'Specialist', pages: 149, workbook: 'Excel workbook',
    desc: 'Follow one listed share for 16 months: forecast it, value it, write the note and defend the call.',
    files: [
      { id: 'handbook-8', label: 'Handbook 8 (PDF)', match: /handbook\W*8\b.*\.pdf$/i },
      { id: 'equity-workbook', label: 'Workbook', match: /equity.*workbook.*\.xlsx$/i },
    ] },
]

export const PRIVATE_FILES: HandbookFile[] = HANDBOOKS.flatMap(h => h.files)

// Reading order by role. Keep in step with the one-page PDF guide.
export const PATHS: { role: string; order: number[]; extra?: string }[] = [
  { role: 'Financial analyst, FP&A', order: [1, 2, 5], extra: 'Add Handbook 3 if you have time.' },
  { role: 'Audit and Big Four', order: [1, 5, 2], extra: 'For deal teams, add Handbook 7, Chapters 3, 10 and 11.' },
  { role: 'Bank credit, NBFC, rating agency', order: [1, 4, 5], extra: 'Add Handbook 3 for interest rates.' },
  { role: 'Treasury and markets', order: [1, 3, 5], extra: 'Add Handbook 4 for bank risk.' },
  { role: 'Investment banking', order: [1, 2, 7, 5], extra: 'Add Handbook 8 to see the other side.' },
  { role: 'Equity research', order: [1, 2, 8, 5], extra: 'Add Handbook 3 for the economy.' },
  { role: 'Venture capital, start-ups', order: [1, 2, 6, 5] },
  { role: 'Not sure yet', order: [1, 5, 2], extra: 'Then the one you enjoyed most.' },
]
