// Firm hiring guides (/hiring/[firm]) + the cohort-only forum behind them
// (/hiring/[firm]/forum). Guide content lives here as plain data so the founder's
// edits are one-file changes; forum posts live in the hiring_posts table
// (supabase/hiring-forum.sql). Shared by server and client, so no server imports.
// Copy rules: no em dashes, only facts we can source (each guide lists its sources).

export type FirmFact = { label: string; value: string }
export type FirmStep = { title: string; detail: string; source?: 'official' | 'reported' }
export type FirmQA = { q: string; a: string }

export type Firm = {
  slug: string
  name: string
  short: string // one line for cards
  seoTitle: string
  seoDescription: string
  intro: string
  status: { open: boolean; text: string }
  asOf: string // human date the guide was last checked
  facts: FirmFact[]
  steps: FirmStep[]
  lookFor: string[]
  tips: { title: string; detail: string }[]
  faq: FirmQA[] // written by Anirudh; shown on the guide and pinned in the forum
  sources: { label: string; url: string }[]
}

export const FIRMS: Firm[] = [
  {
    slug: 'samagra',
    name: 'Samagra',
    short: 'Governance consulting with state governments. Applications are open now, for candidates with 1+ year of work experience.',
    seoTitle: 'Samagra Hiring Process 2027: Rounds, Video, Case Interview and Prep',
    seoDescription:
      'How Samagra hires Associates and Consultants: the one-page resume and 90-second video, the governance case interviews, timelines for the January 2027 rounds, and how to prepare.',
    intro:
      'Samagra is a governance consulting firm that works with state and central governments on large public programs. This cycle it hires Associates, Senior Associates and Consultants (for people with at least a year of full-time work experience) and Emerging Leaders (for experienced professionals). Freshers and current students are not eligible this time. Here is how the process works and how to prepare.',
    status: {
      open: true,
      text: 'Applications are open. Recruitment talk on 4 Jan 2027, 7:30 PM (Zoom). Round 2 dates on the form: 16 or 17 Jan 2027.',
    },
    asOf: '24 Dec 2026',
    facts: [
      { label: 'Roles open', value: 'Associate / Sr Associate / Consultant, and Emerging Leader' },
      { label: 'Who can apply', value: '1+ year of full-time work experience. Not open to freshers this cycle.' },
      { label: 'Apply with', value: 'One-page resume (PDF, max 3 MB) + 90-second video' },
      { label: 'Deadline', value: 'Not stated on the site. Apply early.' },
      { label: 'Process length', value: 'Up to 8 weeks' },
      { label: 'Emerging Leader', value: '34+ months of experience, incl. 24+ in consulting, FMCG sales, startup leadership or as a founder' },
    ],
    steps: [
      {
        title: 'Application: one-page resume + 90-second video',
        detail:
          'The form asks for exactly one page of resume as a PDF and a 90-second video answering "Why do you think you are a good fit for Samagra?". It also asks your UG college and CGPA, months of work experience, current CTC and notice period. PG details are optional.',
        source: 'official',
      },
      {
        title: 'Round 2: written assignment',
        detail:
          'Shortlisted candidates pick a Round 2 date (16 or 17 Jan 2027 this cycle). In past cycles this round has been a written task, such as a short strategy note on a real policy problem with a work plan, or a one-pager with an Excel exercise.',
        source: 'reported',
      },
      {
        title: 'Manager round: governance case interview',
        detail:
          'A case built on a real governance problem from one of Samagra\'s projects. It tests logical reasoning, problem solving and how clearly you communicate.',
        source: 'official',
      },
      {
        title: 'Final round: partner case + motivation and fit',
        detail:
          'Run by Samagra\'s leadership: another governance case plus questions on why governance, why Samagra and how you work. Most interviews are virtual; candidates in NCR may be called to the Delhi office.',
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
          'In 90 seconds: one real moment that pulled you towards governance, one thing you have done that proves you can solve messy problems, and why Samagra in particular. Practise until it fits without rushing.',
      },
      {
        title: 'Fit everything on one page',
        detail:
          'The form rejects anything longer. Lead with numbers: what you changed, for how many people, by how much.',
      },
      {
        title: 'Think implementation, not policy slogans',
        detail:
          'Governance cases reward answers about who does what at district level, how you would know it is working, and what breaks first. Read up on a few large schemes in education, health and agriculture and how they are actually delivered.',
      },
      {
        title: 'In the written round, be India-specific and quantified',
        detail:
          'If a sentence could appear unchanged in a note about another country, rewrite it. Use numbers, owners and timelines instead of adjectives.',
      },
    ],
    faq: [
      {
        q: 'What is the deadline for Samagra applications?',
        a: 'Samagra\'s site does not list a deadline, but the Round 2 dates on the form are 16 and 17 January 2027, so shortlisting happens before that. Apply as early as you can.',
      },
      {
        q: 'Do I need consulting or development sector experience?',
        a: 'No. You need a year or more of full-time work experience, but Samagra says it does not have to be in development or consulting. Your level (Associate, Senior Associate or Consultant) is decided at the interview stage based on your experience.',
      },
      {
        q: 'Can I apply as a fresher or a final-year student?',
        a: 'Not this cycle. Associate, Senior Associate and Consultant roles need at least 1 year (12+ months) of full-time work experience, and the Emerging Leader program needs 34+ months. If you are a student now, use this year to build that experience: Samagra runs hiring cycles regularly, and the process below stays largely the same.',
      },
      {
        q: 'What happens in the case interview?',
        a: 'You get a real governance problem from one of Samagra\'s projects and work through it with the interviewer. There is a manager round and a partner round, along with motivation and fit questions.',
      },
      {
        q: 'Where will I work, and what is the salary?',
        a: 'Delhi is the base, with teams placed in state capitals and frequent travel to tier 2 cities. For Associate to Consultant, designation and salary are decided at the interview stage; the firm covers stay, food and local travel at program locations outside Delhi. The Emerging Leader JD lists total compensation of INR 40 LPA.',
      },
      {
        q: 'How long does the whole process take?',
        a: 'Up to 8 weeks from application to offer, according to Samagra.',
      },
      {
        q: 'Who pays for travel to interviews?',
        a: 'Candidates bear their own expenses for the process. Most interviews are virtual, so this mostly applies to in-person rounds in Delhi.',
      },
    ],
    sources: [
      { label: 'Samagra: Join us (application form)', url: 'https://samagragovernance.in/joinus/' },
      { label: 'Samagra: Careers and FAQs', url: 'https://samagragovernance.in/careers/' },
      { label: 'Samagra JD: Associate / Sr Associate / Consultant', url: 'https://drive.google.com/file/d/1gAv1SBA1LSR1vszi2D2KGCgl2xrHVCi6/view' },
      { label: 'Samagra JD: Emerging Leader', url: 'https://drive.google.com/file/d/1o6ScmX9wT8RnQqC7MR0m8p27t1QO6AAC/view' },
      { label: 'DevInfo: earlier Samagra listing with round structure', url: 'https://devinfo.in/job/samagra-delhi-19-openings-samagra/' },
      { label: 'Glassdoor: Samagra interview reviews', url: 'https://www.glassdoor.co.in/Interview/Samagra-Development-Associates-Interview-Questions-E2146793.htm' },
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
