// Members-only content for each firm's room (/hiring/[firm]/forum). Server only:
// /api/hiring sends it to cohort members, so it never ships in the public page bundle.
// Case-round facts come from Samagra's own Governance Consulting Case Booklet;
// the plan, video framework and reading list are our advice.
// Copy rules: no em dashes, no salary figures.

import type { RoomKit } from '@/lib/hiring'

export const ROOM_KITS: Record<string, RoomKit> = {
  samagra: {
    plan: [
      {
        when: 'Now to 31 Dec',
        title: 'Finish the application',
        tasks: [
          'Draft your one-page resume and post it here for a mentor review.',
          'Write your 90-second video script with the framework below.',
          'Record, watch it once, re-record. Submit by 5 Jan, not on the last day.',
        ],
      },
      {
        when: '1 to 7 Jan',
        title: 'Learn the case format',
        tasks: [
          'Read Samagra\'s case booklet end to end (Material tab).',
          'Solve booklet cases 1 and 2 out loud, 25 minutes each.',
          'One guesstimate a day from the booklet lists.',
          'Attend the recruitment talk on 4 Jan and note what they stress.',
        ],
      },
      {
        when: '8 to 12 Jan',
        title: 'Build range',
        tasks: [
          'Booklet cases 3 to 5: digital literacy, pollution, vaccine hesitancy.',
          'Two cases from the Impact casebook.',
          'One scheme per sector from the reading list.',
        ],
      },
      {
        when: '13 to 15 Jan',
        title: 'Mock interviews',
        tasks: [
          'Book a mock interview with your mentor on the Sessions page.',
          'Drill scoping until you ask 4 or 5 sharp questions in the first two minutes.',
          'Post your mock feedback here and ask what to fix.',
        ],
      },
      {
        when: 'Between rounds',
        title: 'Debrief, then repeat',
        tasks: [
          'Note what went well and what didn\'t within an hour of each round.',
          'Post what tripped you up (not the actual case) and a mentor will suggest drills.',
          'One new-sector case a day until the next round.',
        ],
      },
    ],
    tests: [
      { title: 'Depth and speed of thinking', detail: 'How fast you reach the real issue, and how far you can take it.' },
      { title: 'Comfort with numbers', detail: 'Guesstimates done out loud, with sensible assumptions.' },
      { title: 'Practical problem solving', detail: 'Solutions that could actually work on the ground.' },
    ],
    parts: [
      {
        title: 'Scope the problem',
        detail: 'Ask before you structure: the current number, the target and timeline, where it is concentrated, who is affected.',
        example: 'Doubling farmer income in Odisha: what is income today, by when, and how much comes from non-farm work?',
      },
      {
        title: 'Break it down (MECE)',
        detail: 'Split the problem into parts that don\'t overlap and together cover everything.',
        example: 'Farm income = yield × price − cost + subsidies. School dropouts = family-side vs school-side reasons.',
      },
      {
        title: 'Qualitative deep-dive',
        detail: 'The interviewer picks one or two branches and asks for solutions.',
        example: 'Answer with who does it, how it reaches the village, and how you\'d measure it.',
      },
      {
        title: 'Guesstimate',
        detail: 'A numbers question linked to the case.',
        example: 'Rice needed per day for mid-day meals in UP. State assumptions, round numbers, sanity-check the end.',
      },
    ],
    practice: [
      { title: 'Double farmers\' income in Odisha', sector: 'Agriculture', worked: true },
      { title: 'Rising school dropouts in UP', sector: 'Education', worked: true },
      { title: 'Rural digital literacy in Rajasthan', sector: 'Digital', worked: true },
      { title: 'Air pollution in Delhi-NCR', sector: 'Environment', worked: true },
      { title: 'Vaccine hesitancy in an outbreak', sector: 'Health', worked: true },
      { title: 'Affordable life-saving drugs', sector: 'Health', worked: false },
      { title: 'Learning loss after school closures', sector: 'Education', worked: false },
      { title: 'More women in STEM courses', sector: 'Education', worked: false },
      { title: 'Pest attacks on crops in Odisha', sector: 'Agriculture', worked: false },
    ],
    video: [
      { time: '0 to 15s', title: 'Open with a moment', detail: 'One specific moment that pulled you towards public systems. Skip "I have always been passionate".' },
      { time: '15 to 50s', title: 'Prove you solve messy problems', detail: 'One example from work: the problem, what you did, the number that moved.' },
      { time: '50 to 75s', title: 'Why Samagra', detail: 'Something specific about how Samagra works with governments, and why it suits you.' },
      { time: '75 to 90s', title: 'Close cleanly', detail: 'What you would bring in year one. End on a full stop, don\'t trail off.' },
    ],
    videoChecks: ['Look at the camera, not the screen', 'Quiet room, light in front of you', 'Speak at your normal pace, cut words not speed'],
    reading: [
      { sector: 'Education', items: ['NIPUN Bharat', 'Samagra Shiksha (the government scheme)', 'PM POSHAN (mid-day meals)'] },
      { sector: 'Health', items: ['Ayushman Bharat PM-JAY', 'National Health Mission', 'Ayushman Arogya Mandirs'] },
      { sector: 'Agriculture', items: ['PM-KISAN', 'PM Fasal Bima Yojana', 'e-NAM'] },
      { sector: 'Livelihoods', items: ['MGNREGA', 'DAY-NRLM (self-help groups)'] },
    ],
    readingNote: 'For each scheme, know four things: what it gives, to whom, through which office, and one known delivery problem.',
  },
}

// Starter threads, posted once per firm by the team so the room never opens empty.
// The question is from "Beyond Campus", the answer from the mentor team.
export type SeedThread = { flair: string; title: string; text?: string; answer: string; pinned?: boolean }

export const SEED_THREADS: Record<string, SeedThread[]> = {
  samagra: [
    {
      flair: 'Eligibility', pinned: true,
      title: 'Who can apply this cycle?',
      answer: 'Associate to Consultant: 12+ months of full-time work experience, and you must not be pursuing a UG degree right now.\n\nEmerging Leader: 34+ months of experience, with 24+ of those in consulting, FMCG sales, startup leadership or as a founder.',
    },
    {
      flair: 'Interview', pinned: true,
      title: 'What are the five rounds, and when is each one?',
      answer: 'Round 1: resume + 90-second video, 24 Dec to 10 Jan\nRound 2: governance case interview, 16 to 17 Jan\nRound 3: governance case interview, 21 to 22 Jan\nRound 4: case with leadership, 27 to 28 Jan\nRound 5: closure discussion, 29 Jan, then offers\n\nThe Prep kit tab has a day-by-day plan that works back from these dates.',
    },
    {
      flair: 'Eligibility',
      title: 'Can freshers or current students apply?',
      answer: 'Not this cycle. You need 12 months of full-time work, and current UG students are not eligible. Samagra hires in regular cycles, so the case practice you do now still counts next time.',
    },
    {
      flair: 'Eligibility',
      title: 'Do I need consulting or development sector experience?',
      answer: 'No. Any full-time work counts towards the 12 months. Your level (Associate, Sr Associate or Consultant) is decided from your experience during the process.',
    },
    {
      flair: 'Application',
      title: 'What should the 90-second video cover?',
      text: 'The form asks why you are a good fit for Samagra.',
      answer: 'Use the four-part framework in the Prep kit tab: a moment, a proof from work, why Samagra, a clean close. Post your script here as a reply if you want a mentor to read it before you record.',
    },
    {
      flair: 'Interview',
      title: 'Are the interviews online or in person?',
      answer: 'Mostly online. Applicants from Delhi-NCR are interviewed in person at Samagra\'s Delhi office, and candidates cover their own travel for the process.',
    },
    {
      flair: 'Other',
      title: 'Where will I be based?',
      answer: 'Delhi is the base. Teams are placed in state capitals with frequent travel to tier 2 cities. Samagra covers stay, food and local travel at program locations outside Delhi.',
    },
    {
      flair: 'Case prep',
      title: 'I have three weeks before Round 2. How should I split my time?',
      answer: 'Application first (it closes 10 Jan), then the case format, then range, then mocks. The full week-by-week plan is in the Prep kit tab. Book your mock with your mentor early, slots fill up close to the rounds.',
    },
  ],
}

export const SEED_EMAIL = 'seed@beyond-campus.in'
