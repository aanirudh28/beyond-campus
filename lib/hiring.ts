import type React from 'react'
// Firm hiring guides (/hiring/[firm]) + the cohort-only forum behind them
// (/hiring/[firm]/forum). Guide content lives here as plain data so the founder's
// edits are one-file changes; forum posts live in the hiring_posts table
// (supabase/hiring-forum.sql). Shared by server and client, so no server imports.
// Copy rules: no em dashes, only facts we can source (each guide lists its sources).

export type FirmFact = { label: string; value: string }
export type FirmStep = { title: string; detail: string; when?: string; source?: 'official' | 'reported' }
// Optional firm colours for the guide page (the guide stays a Beyond Campus page,
// with a clear "not affiliated" line; the logo identifies the firm being described).
export type FirmTheme = { logo?: string; primary: string; primaryDark: string; accent: string; accentSoft: string; highlight?: string }
export type FirmQA = { q: string; a: string }

export type Firm = {
  slug: string
  name: string
  theme?: FirmTheme
  short: string // one line for cards
  seoTitle: string
  seoDescription: string
  intro: string
  status: { open: boolean; text: string }
  deadline?: string // shown as a ribbon in the hero, e.g. 'Last date to apply: 10 Jan 2027'
  asOf: string // human date the guide was last checked
  facts: FirmFact[]
  steps: FirmStep[]
  lookFor: string[]
  tips: { title: string; detail: string }[]
  faq: FirmQA[] // written by Anirudh; shown on the guide and pinned in the forum
  sources: { label: string; url?: string }[]
  // Cohort-only downloads, shown inside the forum. Files live in the private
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
      'Samagra is a governance consulting firm that works with state governments on large public programs. It is hiring Associates, Senior Associates, Consultants and Emerging Leaders, and applications close on 10 January 2027. Here is who can apply, every round with its date, and how to prepare.',
    status: {
      open: true,
      text: 'Applications open till 10 Jan 2027. Recruitment talk on 4 Jan 2027, 7:30 PM (Zoom).',
    },
    deadline: 'Last date to apply: 10 Jan 2027',
    asOf: '24 Dec 2026',
    facts: [
      { label: 'Last date to apply', value: '10 January 2027' },
      { label: 'Who can apply', value: '12+ months of full-time work experience, and not currently pursuing a UG degree' },
      { label: 'Roles open', value: 'Associate, Sr Associate, Consultant, Emerging Leader' },
      { label: 'Apply with', value: 'One-page resume (PDF, max 3 MB) + 90-second video' },
      { label: 'Process length', value: 'About 5 weeks: 24 Dec to 29 Jan' },
      { label: 'Emerging Leader', value: '34+ months of experience, incl. 24+ in consulting, FMCG sales, startup leadership or as a founder' },
    ],
    steps: [
      {
        title: 'Round 1: resume + 90-second video',
        when: '24 Dec 2026 to 10 Jan 2027',
        detail:
          'Apply on samagragovernance.in/joinus with a one-page resume (PDF) and a 90-second video answering "Why do you think you are a good fit for Samagra?". The form also asks your UG college and CGPA, months of work experience, current CTC and notice period.',
        source: 'official',
      },
      {
        title: 'Round 2: governance case interview',
        when: '16 and 17 Jan 2027',
        detail:
          'A case built on a real governance problem from one of Samagra\'s projects. It tests logical reasoning, problem solving and how clearly you communicate.',
        source: 'official',
      },
      {
        title: 'Round 3: governance case interview',
        when: '21 and 22 Jan 2027',
        detail: 'A second governance case interview. Prepare across sectors, since Samagra\'s programs span education, health, agriculture and employment.',
        source: 'official',
      },
      {
        title: 'Round 4: case interview with leadership',
        when: '27 and 28 Jan 2027',
        detail:
          'A case with Samagra\'s leadership, along with motivation and fit: why governance, why Samagra, and how you work. Applicants from Delhi-NCR are interviewed in person at the Delhi office.',
        source: 'official',
      },
      {
        title: 'Round 5: closure discussion, then offer',
        when: '29 Jan 2027',
        detail: 'A final discussion, after which offer letters are rolled out. Designation and salary are decided during the interview stage, based on your experience.',
        source: 'official',
      },
    ],
    lookFor: [
      'Problem solving with an on-ground implementation lens',
      'A record of leadership in college or at work',
      'Analysis, both qualitative and quantitative',
      'Strong written and spoken communication',
      'Ability to build rapport with government officials',
      'Resilience, and willingness to travel and stay in tier 2 cities',
    ],
    tips: [
      {
        title: 'Make the video specific, not inspirational',
        detail:
          'In 90 seconds: one real moment that pulled you towards governance, one thing you have done at work that proves you can solve messy problems, and why Samagra in particular. Practise until it fits without rushing.',
      },
      {
        title: 'Fit everything on one page',
        detail:
          'The form rejects anything longer. Lead with numbers from your work: what you changed, for how many people, by how much.',
      },
      {
        title: 'Start case practice before you apply',
        detail:
          'Three case rounds fall within 13 days (16 to 28 Jan). If you wait for the shortlist email, you will have less than a week to prepare for the first one.',
      },
      {
        title: 'Think implementation, not policy slogans',
        detail:
          'Governance cases reward answers about who does what at district level, how you would know it is working, and what breaks first. Read up on a few large schemes in education, health and agriculture and how they are actually delivered.',
      },
    ],
    faq: [
      {
        q: 'What is the last date to apply to Samagra?',
        a: '10 January 2027. Round 1 (resume and video) runs from 24 December 2026 to 10 January 2027, and the first interviews are on 16 and 17 January.',
      },
      {
        q: 'Who is eligible?',
        a: 'You need 12+ months of full-time work experience, and you must not be pursuing a UG degree currently. The Emerging Leader program needs 34+ months of experience, including 24+ months in consulting, FMCG sales, a startup leadership role or as a co-founder.',
      },
      {
        q: 'Can I apply as a fresher or a college student?',
        a: 'Not this cycle. Freshers without 12 months of full-time work experience and current UG students are not eligible. If you are a student now, use this year to build that experience; Samagra hires in regular cycles and the process stays largely the same.',
      },
      {
        q: 'Do I need consulting or development sector experience?',
        a: 'No. You need 12+ months of full-time work experience, but Samagra says it does not have to be in development or consulting. Your designation is decided based on your experience.',
      },
      {
        q: 'How many rounds are there?',
        a: 'Five: the resume and video application, two governance case interviews, a case interview with leadership, and a closure discussion on 29 January 2027, after which offers are rolled out.',
      },
      {
        q: 'Where will I work, and what is the salary?',
        a: 'Delhi is the base, with teams placed in state capitals and frequent travel to tier 2 cities. For Associate to Consultant, designation and salary are decided during the process; the firm covers stay, food and local travel at program locations outside Delhi. The Emerging Leader JD lists total compensation of INR 40 LPA.',
      },
      {
        q: 'Are the interviews online?',
        a: 'Mostly. Applicants from Delhi-NCR are interviewed in person at Samagra\'s Delhi office. Candidates bear their own travel expenses for the process.',
      },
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
        note: 'Samagra\'s own prep booklet for candidates: what the case round tests, the four parts of the interview, and worked public-sector cases. Read this first.',
        credit: 'Samagra Governance',
        match: 'governance',
        downloadName: 'Samagra-Governance-Consulting-Case-Booklet.pdf',
      },
      {
        id: 'impact-case-booklet',
        title: 'Impact Consulting Casebook (Case Nexus Part I)',
        note: 'Nine solved impact and development cases (education, health, agriculture, justice). Good volume practice for Rounds 2 to 4.',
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
      'Dalberg is a strategy consulting firm that works on development and social impact for governments, foundations and companies. Its interviews look like regular consulting case interviews, set in development problems. Here is what we know.',
    status: {
      open: false,
      text: 'No India cycle confirmed right now. Watch Dalberg\'s careers page; this guide is updated when one opens.',
    },
    asOf: '24 Dec 2026',
    facts: [
      { label: 'Interview format', value: 'Case interviews + fit, by video for India' },
      { label: 'Number of rounds', value: 'Usually 3 to 4, each eliminative (reported)' },
      { label: 'Case style', value: 'Like other consulting cases, with a development focus' },
    ],
    steps: [
      {
        title: 'Application',
        detail: 'Resume and application through Dalberg\'s careers site for the specific office and role.',
        source: 'official',
      },
      {
        title: 'Written or aptitude stage (some offices)',
        detail:
          'Some offices run an aptitude test (numbers, logic, reading comprehension) or a timed written or slide assignment before interviews.',
        source: 'reported',
      },
      {
        title: 'Case and fit interviews',
        detail:
          'Typically 3 to 4 rounds of about an hour, each mixing a case with questions on your interests and experience. India interviews are held by video.',
        source: 'official',
      },
    ],
    lookFor: [
      'Structured problem solving in development contexts',
      'Comfort with numbers and estimates',
      'A real, specific interest in impact work',
    ],
    tips: [
      {
        title: 'Practise standard cases, then add the development lens',
        detail:
          'Market sizing, program design and "should this foundation fund X" style cases come up. Think about beneficiaries, delivery and measurement, not only profit.',
      },
      {
        title: 'Prepare your impact story',
        detail: 'Have two or three concrete examples of work that helped people, with numbers, ready for the fit questions.',
      },
    ],
    faq: [
      {
        q: 'How many interview rounds does Dalberg have?',
        a: 'Usually 3 to 4 rounds of case and fit interviews, and each round is eliminative. Some offices add a written or aptitude stage first.',
      },
      {
        q: 'Are Dalberg cases different from MBB cases?',
        a: 'Dalberg says its cases are similar to other management consultancies but focused on international development, so expect problems around programs, funding and public outcomes.',
      },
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

export const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/HUe0nBmwKLWBIgnHaA6Pp0'
