import type React from 'react'
// Firm hiring guides (/hiring/[firm]) + the cohort-only forum behind them
// (/hiring/[firm]/forum, the members' room). Guide content lives here as plain data so the founder's
// edits are one-file changes; forum posts live in the hiring_posts table
// (supabase/hiring-forum.sql). Shared by server and client, so no server imports.
// Copy rules: no em dashes, only facts we can source (each guide lists its sources).

// A short stat for the hero card: value is the big line, sub the small one.
export type FirmGlance = { label: string; value: string; sub?: string }
// Who can apply, per role track.
export type FirmTrack = { title: string; need: string; points: string[] }
export type FirmStep = { title: string; when?: string; detail: string }
// Optional firm colours for the guide page (the guide stays a Beyond Campus page,
// with a clear "not affiliated" line; the logo identifies the firm being described).
export type FirmTheme = { logo?: string; primary: string; primaryDark: string; accent: string; accentSoft: string; highlight?: string }

export type Firm = {
  slug: string
  name: string
  theme?: FirmTheme
  short: string // one line for cards
  seoTitle: string
  seoDescription: string
  intro: string // two sentences at most
  status: { open: boolean; text: string }
  updated: string // human date the guide was last updated
  glance: FirmGlance[] // 4 items, shown in the hero card
  tracks?: FirmTrack[]
  notEligible?: string
  steps: FirmStep[]
  stepsNote?: string
  keyDates?: { iso: string; label: string }[] // drives the countdown in the room
  lookFor: string[]
  tips: { title: string; detail: string }[]
  sources: { label: string; url?: string }[]
  // Cohort-only downloads, shown inside the room. Files live in the private
  // `cohort-files` Storage bucket in a hiring/<firm> folder (any capitalisation,
  // e.g. Hiring/Samagra), never in this public repo, and are served by
  // /api/hiring/file after a membership check.
  resources?: FirmResource[]
}

export type FirmResource = {
  id: string // URL id, e.g. 'governance-case-booklet'
  title: string
  note: string // one line on what it is and how to use it
  credit?: string // who made it, when it is not ours
  match: string // lowercase word the uploaded filename contains, e.g. 'governance'
  downloadName: string
}

export const FIRMS: Firm[] = [
  {
    slug: 'samagra',
    name: 'Samagra',
    theme: { logo: '/logos/firms/samagra.png', primary: '#224295', primaryDark: '#18306E', accent: '#CF9D0C', accentSoft: '#FBEFC8', highlight: '#ED672B' },
    short: 'Governance consulting with state governments. Applications close 10 Jan 2027; 12+ months of work experience needed.',
    seoTitle: 'Samagra Hiring 2027: Eligibility, Round Dates, Case Interviews and Prep',
    seoDescription:
      'Samagra is hiring Associates, Sr Associates, Consultants and Emerging Leaders. Eligibility (12+ months of experience), last date 10 Jan 2027, all five rounds with dates, and how to prepare.',
    intro:
      'Samagra works with state governments on large public programs in education, health, agriculture and more. It is hiring Associates to Consultants, plus Emerging Leaders.',
    status: { open: true, text: 'Applications open · Recruitment talk 4 Jan, 7:30 PM on Zoom' },
    updated: '24 Dec 2026',
    glance: [
      { label: 'Last date', value: '10 Jan 2027' },
      { label: 'Experience', value: '12+ months', sub: 'full-time work' },
      { label: 'Apply with', value: '1-page resume', sub: '90-second video' },
      { label: 'Rounds', value: '5 rounds', sub: 'offers on 29 Jan' },
    ],
    tracks: [
      {
        title: 'Associate to Consultant',
        need: '12+ months of full-time work',
        points: ['Any sector: consulting or development experience is not required', 'Your level is decided by your experience', 'Not open to current UG students'],
      },
      {
        title: 'Emerging Leader',
        need: '34+ months of work',
        points: ['24+ of those months in consulting, FMCG sales, startup leadership or as a founder'],
      },
    ],
    notEligible: 'Freshers and current UG students can\'t apply this cycle.',
    steps: [
      { title: 'Resume + video', when: '24 Dec to 10 Jan', detail: 'Apply on Samagra\'s site. The video answers one question: why are you a good fit for Samagra?' },
      { title: 'Governance case interview', when: '16 to 17 Jan', detail: 'A case built on a real governance problem from a Samagra project.' },
      { title: 'Governance case interview', when: '21 to 22 Jan', detail: 'A second case. Prepare across sectors, since Samagra works in many.' },
      { title: 'Case with leadership', when: '27 to 28 Jan', detail: 'A case plus fit: why governance, why Samagra. Delhi-NCR applicants meet in person.' },
      { title: 'Closure discussion', when: '29 Jan', detail: 'A final conversation, then offers roll out.' },
    ],
    stepsNote: 'Dates from Samagra\'s official hiring announcement.',
    keyDates: [
      { iso: '2027-01-04', label: 'Recruitment talk (Zoom)' },
      { iso: '2027-01-10', label: 'Last date to apply' },
      { iso: '2027-01-16', label: 'Round 2: case interview' },
      { iso: '2027-01-21', label: 'Round 3: case interview' },
      { iso: '2027-01-27', label: 'Round 4: leadership case' },
      { iso: '2027-01-29', label: 'Closure and offers' },
    ],
    lookFor: [
      'Problem solving with an on-ground lens',
      'Leadership at college or work',
      'Qualitative and quantitative analysis',
      'Clear writing and speaking',
      'Rapport with government officials',
      'Resilience and willingness to travel',
    ],
    tips: [
      { title: 'Make the video specific', detail: 'One real moment, one proof from work, one reason for Samagra. Ninety seconds, unrushed.' },
      { title: 'Keep it to one page', detail: 'Lead with numbers: what you changed, for how many people, by how much.' },
      { title: 'Start cases now', detail: 'Three case rounds fall within 13 days. Don\'t wait for the shortlist email.' },
      { title: 'Think implementation', detail: 'Who does what at district level, how you\'d know it works, and what breaks first.' },
    ],
    sources: [
      { label: 'Samagra: Join us (application form)', url: 'https://samagragovernance.in/joinus/' },
      { label: 'Samagra: Careers and FAQs', url: 'https://samagragovernance.in/careers/' },
      { label: 'Samagra JD: Associate / Sr Associate / Consultant', url: 'https://drive.google.com/file/d/1gAv1SBA1LSR1vszi2D2KGCgl2xrHVCi6/view' },
      { label: 'Samagra JD: Emerging Leader', url: 'https://drive.google.com/file/d/1o6ScmX9wT8RnQqC7MR0m8p27t1QO6AAC/view' },
      { label: 'Samagra\'s "We Are Hiring" announcement (Dec 2026)' },
    ],
    resources: [
      {
        id: 'governance-case-booklet',
        title: 'Governance Consulting Case Booklet',
        note: 'Samagra\'s own prep booklet: what the case round tests, its four parts, five worked cases and four to practise. Start here.',
        credit: 'Samagra Governance',
        match: 'governance',
        downloadName: 'Samagra-Governance-Consulting-Case-Booklet.pdf',
      },
      {
        id: 'impact-case-booklet',
        title: 'Impact Consulting Casebook (Case Nexus Part I)',
        note: 'Nine solved impact cases across education, health, agriculture and justice. Volume practice for Rounds 2 to 4.',
        credit: 'ISB Mohali Net Impact Club',
        match: 'impact',
        downloadName: 'Impact-Consulting-Casebook-Case-Nexus-Part-I.pdf',
      },
    ],
  },
  {
    slug: 'dalberg',
    name: 'Dalberg',
    short: 'Strategy consulting for development and impact. Case interviews with a development focus.',
    seoTitle: 'Dalberg Hiring Process India: Rounds, Case Interviews and Prep',
    seoDescription:
      'How Dalberg hires consultants in India: the application, written and aptitude stages, development-focused case interviews and fit rounds, and how to prepare.',
    intro:
      'Dalberg is a strategy consulting firm working on development and social impact. Its interviews are regular consulting cases, set in development problems.',
    status: { open: false, text: 'No India cycle confirmed right now. This guide is updated when one opens.' },
    updated: '24 Dec 2026',
    glance: [
      { label: 'Status', value: 'No cycle open', sub: 'watch this page' },
      { label: 'Rounds', value: '3 to 4', sub: 'each eliminative' },
      { label: 'Format', value: 'Case + fit', sub: 'by video for India' },
      { label: 'Case focus', value: 'Development', sub: 'programs and outcomes' },
    ],
    steps: [
      { title: 'Application', detail: 'Resume and application on Dalberg\'s careers site, for a specific office and role.' },
      { title: 'Written or aptitude stage', detail: 'Some offices add an aptitude test or a timed written assignment first (reported by candidates).' },
      { title: 'Case and fit interviews', detail: 'Three to four rounds of about an hour, each a case plus questions on your interests.' },
    ],
    lookFor: ['Structured problem solving', 'Comfort with numbers and estimates', 'A specific interest in impact work'],
    tips: [
      { title: 'Add the development lens', detail: 'Think beneficiaries, delivery and measurement, not only profit.' },
      { title: 'Prepare your impact story', detail: 'Two or three examples of work that helped people, with numbers.' },
    ],
    sources: [
      { label: 'Dalberg: Join our team FAQs', url: 'https://dalberg.com/join-our-team/faqs/' },
      { label: 'Hacking the Case Interview: Dalberg guide', url: 'https://www.hackingthecaseinterview.com/pages/dalberg-case-interview' },
    ],
  },
]

/** CSS variable overrides that recolour a guide or forum in the firm's palette. */
export function firmThemeStyle(firm: Firm): React.CSSProperties | undefined {
  const t = firm.theme
  if (!t) return undefined
  return { '--brand': t.primary, '--brand-dark': t.primaryDark, '--mark': t.accentSoft, '--brand-soft': '#E3E8F5', '--hg-accent': t.accent, '--hg-highlight': t.highlight || t.accent } as React.CSSProperties
}

export function firmBySlug(slug: string): Firm | undefined {
  return FIRMS.find(f => f.slug === slug)
}

export type HiringPost = {
  id: string
  firm: string
  parent_id: string | null
  author_name: string | null
  author_role: 'team' | 'mentor' | 'member'
  body: string
  pinned: boolean
  created_at: string
  mine?: boolean
}

// Posts are stored as one text: "[Flair] Title" on the first line, details after
// a blank line. Older single-paragraph posts have no title.
export const FLAIRS = ['Eligibility', 'Application', 'Case prep', 'Interview', 'Other'] as const
export function parsePost(body: string): { flair: string | null; title: string | null; text: string } {
  const m = body.match(/^\[([A-Za-z ]{2,20})\]\s*/)
  const flair = m ? m[1] : null
  const rest = m ? body.slice(m[0].length) : body
  const nl = rest.indexOf('\n')
  const first = (nl === -1 ? rest : rest.slice(0, nl)).trim()
  if (first.length > 0 && first.length <= 160 && (nl !== -1 || m)) return { flair, title: first, text: nl === -1 ? '' : rest.slice(nl).trim() }
  return { flair, title: null, text: rest.trim() }
}
export function composePost(flair: string | null, title: string, text: string) {
  return `${flair ? `[${flair}] ` : ''}${title.trim()}${text.trim() ? `\n\n${text.trim()}` : ''}`
}

// Members-only prep kit, sent by /api/hiring to members (never in the page bundle).
export type RoomKit = {
  plan: { when: string; title: string; tasks: string[] }[]
  tests: { title: string; detail: string }[]
  parts: { title: string; detail: string; example: string }[]
  practice: { title: string; sector: string; worked: boolean }[]
  video: { time: string; title: string; detail: string }[]
  videoChecks: string[]
  reading: { sector: string; items: string[] }[]
  readingNote: string
}

export const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/HUe0nBmwKLWBIgnHaA6Pp0'
