import type { Template } from './types'

// Cold emails for full-time roles. Companion to internshipTemplates.ts.
export const JOB_TEMPLATES: Template[] = [
  // ── HR & Recruiters ──────────────────────────────────────────────────────
  {
    id: 1, category: 'HR & Recruiters',
    subject: '[Role] application | [Your Name] | Can join from [Date]',
    body: `Hi [Name],\n\nI've applied for the [Role] opening at [Company] and wanted to introduce myself directly.\n\nI'm a [Year] [Degree] graduate from [College]. Most relevant to this role: [one result with a number, e.g. built a sales tracker used by a team of 12].\n\nI'm based in [City], open to [Work Location], and can join from [Date]. My resume is attached.\n\nIs this role still open, and are you the right person to speak to about it?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 2, category: 'HR & Recruiters',
    subject: 'Job ID [Number]: [Role] | [Your Name]',
    body: `Hi [Name],\n\nI applied for [Role] (Job ID [Number]) on [Date]. The job description asks for three things, so here is how I match each one:\n\n1. [Requirement 1]: [your proof]\n2. [Requirement 2]: [your proof]\n3. [Requirement 3]: [your proof]\n\nMy resume is attached. If this looks like a fit, I'm free for a screening call on [Day] or [Day].\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 3, category: 'HR & Recruiters',
    subject: 'Entry-level [Domain] roles at [Company]?',
    body: `Hi [Name],\n\nI couldn't find an entry-level [Domain] role on [Company]'s careers page, so I'm asking you directly.\n\nI finished my [Degree] at [College] in [Year] and interned at [Previous Company], where I [one result]. I'm looking for a full-time role in [Domain] and can join from [Date].\n\nDo you expect to hire freshers for this team in the next few months? If so, I'd like to be considered.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 4, category: 'HR & Recruiters',
    subject: 'Saw your post about the [Role] opening',
    body: `Hi [Name],\n\nI saw your LinkedIn post about hiring a [Role] for the [Team] team. You mentioned you need someone who can [specific thing from the post].\n\nI did exactly that at [Previous Company / Project]: [what you did, and the result].\n\nMy resume is attached. I can join from [Date] and I'm happy to do a task or a call, whichever is quicker for you.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 5, category: 'HR & Recruiters',
    subject: 'Final-year student, available full-time from [Month]',
    body: `Hi [Name],\n\nI'm in my final year of [Degree] at [College] and will be available full-time from [Month].\n\nI'm applying early because [Company] is one of the few places where I'd get to work on [specific area]. So far I have [internship / project / certification], including [one result].\n\nDoes [Company] make offers to final-year students for [Domain] roles? If yes, what is the best way to be considered?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 6, category: 'HR & Recruiters',
    subject: "[Company] doesn't hire from my campus, so I'm writing directly",
    body: `Hi [Name],\n\n[Company] doesn't visit [College] for placements, so I'm reaching out myself.\n\nThree quick facts:\n- [Internship or project, with a result]\n- [Skill relevant to the role, and where you used it]\n- [Something that shows initiative]\n\nI'm looking for a full-time [Role] position and would be glad to take any test your campus candidates take. Could you point me to the right process?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 7, category: 'HR & Recruiters',
    subject: '[X] months in [Domain], looking for my next role',
    body: `Hi [Name],\n\nI've spent the last [X] months at [Current Company] as a [Current Role], where I [main responsibility] and [one result with a number].\n\nI'm now looking for a role with more [ownership / analysis / client work], and the [Role] opening at [Company] fits that closely.\n\nMy notice period is [X days]. Could we set up a short call this week?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 8, category: 'HR & Recruiters',
    subject: 'Which [Company] team should I apply to?',
    body: `Hi [Name],\n\nI see openings for both [Role 1] and [Role 2] at [Company], and I'd rather apply to the right one than to both.\n\nMy background: [Degree] from [College], [internship or work experience], strongest at [skill].\n\nBased on that, which team would you suggest? My resume is attached in case it helps.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },

  // ── Hiring Managers ──────────────────────────────────────────────────────
  {
    id: 9, category: 'Hiring Managers',
    subject: '[Role] on your team: how I would start',
    body: `Hi [Name],\n\nI've applied for the [Role] position on your team. From the job description, it sounds like the first priority is [problem the role solves].\n\nHere's how I would start:\n1. [First step]\n2. [Second step]\n3. [What you would report back by the end of month one]\n\nI've done something similar before: [one line with a result]. If I've read the priority right, could we talk for 15 minutes?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 10, category: 'Hiring Managers',
    subject: 'I made a short [analysis / teardown] of [Company Product]',
    body: `Hi [Name],\n\nBefore applying for the [Role] opening, I spent a weekend looking at [specific product, market or campaign].\n\nThe main thing I found: [one clear insight in one or two sentences].\n\nThe full version is one page: [Link]\n\nI'd like to do this kind of work full-time on your team. Is it worth a short conversation?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 11, category: 'Hiring Managers',
    subject: 'Applied for [Role], and wanted to reach you directly',
    body: `Hi [Name],\n\nI applied for [Role] through the careers page on [Date]. Since you lead the [Team] team, I wanted to send you the short version:\n\n- What I've done: [most relevant experience]\n- What came of it: [result with a number]\n- When I can start: [Date]\n\nMy resume is attached. Is there anything else you'd want to see before deciding on an interview?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 12, category: 'Hiring Managers',
    subject: 'Your team is growing. Hiring at entry level too?',
    body: `Hi [Name],\n\nI noticed [Company] has added [senior role or number of people] to the [Team] team recently. Growing teams usually need someone to take on [reporting / research / coordination / outreach], and that is the work I'm good at.\n\nAt [Previous Company / College Project], I [what you did and the result].\n\nAre you planning to hire at entry level this quarter? I can join from [Date].\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 13, category: 'Hiring Managers',
    subject: 'I have [X] of the [Y] things you asked for',
    body: `Hi [Name],\n\nI'll be upfront: the [Role] posting asks for [requirement you don't meet, e.g. 1-2 years of experience], and I don't have that yet.\n\nWhat I do have:\n- [Requirement you meet, with proof]\n- [Requirement you meet, with proof]\n- [How you're closing the gap]\n\nI'm happy to do a trial task so you can judge the work instead of the years. Would you be open to that?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 14, category: 'Hiring Managers',
    subject: 'Your [post / talk] on [Topic], and the [Role] opening',
    body: `Hi [Name],\n\nYour [post / talk] on [Topic] made a point I hadn't considered: [the point, in your own words]. I tried it on [your project or work], and [what happened].\n\nI've also applied for the [Role] opening on your team. I'm a [Year] [Degree] graduate with experience in [relevant area].\n\nCould I take 15 minutes of your time to talk about the role?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 15, category: 'Hiring Managers',
    subject: 'From intern to full-time: [Role] at [Company]',
    body: `Hi [Name],\n\nI recently finished a [X-month] internship at [Previous Company], where I worked on [area] and [one result with a number].\n\nI'm now looking for a full-time role doing the same kind of work, and [Company]'s [Team] team is high on my list because [one specific reason].\n\nMy manager from the internship is happy to be a reference. Do you have an opening I should apply for?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 16, category: 'Hiring Managers',
    subject: '[Role]: three lines and a resume',
    body: `Hi [Name],\n\n[Year] [Degree] graduate from [College]. [One result that matters for this role]. Can join from [Date].\n\nI'd like to be considered for the [Role] opening on your team. Resume attached.\n\nWould [Day] or [Day] work for a quick call?\n\n[Your Name]\n[Phone]`,
  },

  // ── Founders & Leadership ────────────────────────────────────────────────
  {
    id: 17, category: 'Founders & Leadership',
    subject: 'Congrats on the raise. Can I help with [Area]?',
    body: `Hi [Name],\n\nCongratulations on [Company]'s [funding round]. I read that the next step is [stated plan, e.g. expanding to 10 cities].\n\nThat usually means a lot of [specific work: vendor onboarding / market research / hiring coordination]. I did this at [Previous Company / Project], where I [result].\n\nI'm looking for a full-time role and can start from [Date]. Is this something you're hiring for right now?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 18, category: 'Founders & Leadership',
    subject: "What's stuck on your to-do list at [Company]?",
    body: `Hi [Name],\n\nMost founders have a few important things that nobody has time to own. I'd like to be the person who takes those on at [Company].\n\nA recent example: at [Previous Company / College], [thing] had been pending for months. I [what you did], and it was done in [time], with [result].\n\nI'm a [Year] graduate looking for my first full-time role. Can I send you a short plan for one item on your list?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 19, category: 'Founders & Leadership',
    subject: 'I spoke to [X] of your users',
    body: `Hi [Name],\n\nI'm interested in working at [Company], so I spoke to [X] people who use [Product].\n\nTwo things came up again and again:\n1. [Finding]\n2. [Finding]\n\nI have the full notes and am happy to share them either way. I'm looking for a full-time role in [Domain] and would love to work on problems like these with your team.\n\nCould we talk for 15 minutes this week?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 20, category: 'Founders & Leadership',
    subject: 'Early hire for [Company]?',
    body: `Hi [Name],\n\nI want to join a small team early, and [Company] is the one I keep coming back to because [specific reason].\n\nWhat I'd bring from the first week: [skill 1], [skill 2], and the habit of finishing what I pick up. Proof: [one result].\n\nI'm looking for a full-time role, not an internship, and I can start from [Date]. Are you hiring for the team right now?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 21, category: 'Founders & Leadership',
    subject: 'A paid trial project before a full-time offer?',
    body: `Hi [Name],\n\nHiring a fresher is a risk for a small team, so here's a way to reduce it.\n\nGive me one real problem and [two weeks] as a paid trial. If the work is good, we talk about a full-time role. If not, you've lost very little.\n\nI'd suggest starting with [specific project useful to the company]. I've done similar work at [Previous Company / Project]: [result].\n\nWould you be open to this?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 22, category: 'Founders & Leadership',
    subject: 'Who should I speak to about [Domain] roles?',
    body: `Hi [Name],\n\nI know hiring for [Domain] may not sit with you, so one quick question: who at [Company] should I speak to about full-time roles in that team?\n\nFor context, I'm a [Year] [Degree] graduate from [College], and I've [one relevant result].\n\nA name is all I need. Thank you for your time.\n\n[Your Name]\n[LinkedIn]`,
  },
  {
    id: 23, category: 'Founders & Leadership',
    subject: 'I use [Product]. I would like to work on it too',
    body: `Hi [Name],\n\nI've used [Product] for [X months], mostly for [use case]. The part I like most is [specific feature]. The part I'd fix first is [specific, polite observation].\n\nI'm looking for a full-time role in [Domain]. In my last [internship / project], I [one relevant result].\n\nIs there room on the team for someone who already knows the product well?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },

  // ── Alumni & Referrals ───────────────────────────────────────────────────
  {
    id: 24, category: 'Alumni & Referrals',
    subject: 'Referral request: [Role], Job ID [Number]',
    body: `Hi [Name],\n\nI'm [Your Name], [Year] batch from [College]. I found a [Role] opening at [Company] (Job ID [Number]) that matches my background closely.\n\nWhy I think I fit:\n- [Match 1, with proof]\n- [Match 2, with proof]\n\nWould you be comfortable referring me? I've attached my resume and added a two-line summary below that you can paste into the referral form.\n\n"[Your Name] is a [Degree] graduate from [College] with experience in [area]. [One result with a number]."\n\nIf you'd rather not, no problem at all.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 25, category: 'Alumni & Referrals',
    subject: '[College] junior, one question about [Company]',
    body: `Hi [Name],\n\nI graduated from [College] in [Year], a few years after you. I'm applying for full-time [Domain] roles, and [Company] is on my shortlist.\n\nOne question: what did the hiring process look like for you, and what do you think made the difference?\n\nA two-line reply would help a lot. If a 10-minute call is easier, I can work around your schedule.\n\n[Your Name]\n[LinkedIn]`,
  },
  {
    id: 26, category: 'Alumni & Referrals',
    subject: 'Interviewing at [Company] on [Date]. Any advice?',
    body: `Hi [Name],\n\nI have an interview for the [Role] position at [Company] on [Date], and I saw that you work on the [Team] team.\n\nI've prepared [what you've covered]. What I can't tell from outside is [specific question, e.g. how much of the role is client-facing].\n\nCould you spare 10 minutes before [Date]? I'd be grateful for any general advice.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 27, category: 'Alumni & Referrals',
    subject: 'Thank you for the call, and a small ask',
    body: `Hi [Name],\n\nThank you for speaking to me on [Day]. Your advice about [specific point] was useful, and I've already [what you did with it].\n\nA [Role] position has now opened at [Company] (Job ID [Number]). Based on our conversation, would you be comfortable referring me?\n\nMy updated resume is attached. I'll keep you posted on how it goes either way.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 28, category: 'Alumni & Referrals',
    subject: '[Mutual Name] said you would be the right person to ask',
    body: `Hi [Name],\n\n[Mutual Name] and I [how you know each other], and they suggested I write to you about [Domain] roles at [Company].\n\nI'm a [Year] [Degree] graduate. I recently [one relevant result], and I'm looking for a full-time role from [Month].\n\nCould you tell me whether your team is hiring, or who I should speak to?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 29, category: 'Alumni & Referrals',
    subject: 'We both worked at [Previous Company]',
    body: `Hi [Name],\n\nI see you were at [Previous Company] before joining [Company]. I interned there in [Year], on the [Team] team with [Manager's Name].\n\nI'm now looking for a full-time [Domain] role, and your move is close to the one I'd like to make. How different is the work at [Company]?\n\nIf your team is hiring at entry level, I'd love to be considered. My resume is attached.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 30, category: 'Alumni & Referrals',
    subject: 'How did you go from [Degree] to [Domain]?',
    body: `Hi [Name],\n\nYou studied [Degree] and now work in [Domain] at [Company]. I'm trying to make the same move, and very few people from my course have done it.\n\nSo far I've [course / project / internship]. What would you do next in my place: [option A] or [option B]?\n\nThank you for reading. Even a one-line answer would help me choose.\n\n[Your Name]\n[LinkedIn]`,
  },
  {
    id: 31, category: 'Alumni & Referrals',
    subject: 'An update since we last spoke, and a question',
    body: `Hi [Name],\n\nWe last spoke in [Month] about [topic]. Since then I've finished [internship / degree / certification] and [one result].\n\nI've started applying for full-time [Domain] roles, and I'd like to work at [Company]. Do you know if any team there is hiring freshers at the moment?\n\nI hope things are going well with [something they mentioned].\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },

  // ── Domain Specific ──────────────────────────────────────────────────────
  {
    id: 32, category: 'Domain Specific', label: 'Consulting',
    subject: 'Analyst role at [Firm] | [Your Name], [College]',
    body: `Dear [Name],\n\nI am writing about full-time Analyst openings at [Firm]. I completed my [Degree] at [College] in [Year].\n\nMy most relevant work is [project / live case / internship], where I [broke down a problem, did the analysis] and recommended [recommendation]. The outcome was [result].\n\nI am particularly interested in [Firm]'s [practice area] practice because [specific reason].\n\nMy resume is attached. I would welcome the chance to be considered for your next round of hiring.\n\nRegards,\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 33, category: 'Domain Specific', label: 'Finance',
    subject: 'Financial Analyst role | [Your Name] | Sample model inside',
    body: `Hi [Name],\n\nI'm applying for the Financial Analyst role at [Company]. To show how I work, I built a short [valuation / three-statement model / ratio analysis] of [listed company]: [Link]\n\nMy view: [your conclusion in one sentence, with the key number].\n\nI'm a [Year] [Degree] graduate from [College], comfortable with [Excel / Power BI / Tally], and [CFA / CA Inter / NISM status, if relevant].\n\nCould I get 15 minutes to walk you through it?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 34, category: 'Domain Specific', label: 'Banking',
    subject: '[Role] in [Commercial / Retail] Banking | [Your Name]',
    body: `Dear [Name],\n\nI am a [Year] [Degree] graduate from [College], applying for the [Role] position in your [City] team.\n\nI understand the role combines client relationships with credit understanding. On the first, I have [client-facing or sales experience, with a number]. On the second, I have [coursework / certification / internship in credit or accounts].\n\nMy resume is attached, and I can join from [Date]. Would it be possible to speak this week?\n\nRegards,\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 35, category: 'Domain Specific', label: "Founder's Office",
    subject: "Founder's Office at [Company] | [Your Name]",
    body: `Hi [Name],\n\nI'm applying for the Founder's Office role at [Company]. My understanding is that the job changes every month, so here are three different things I've done:\n\n- Research: [example and result]\n- Execution: [example and result]\n- People: [example and result]\n\nIf I joined tomorrow, the first thing I'd look into is [specific question about their business].\n\nI can start full-time from [Date]. Could we talk this week?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 36, category: 'Domain Specific', label: 'Marketing',
    subject: 'Marketing role at [Company], with 3 ideas',
    body: `Hi [Name],\n\nI'm applying for the [Marketing Role] position. Here are three ideas for [Company], each small enough to test in a week:\n\n1. [Idea, and why it fits their audience]\n2. [Idea, and why it fits their audience]\n3. [Idea, and why it fits their audience]\n\nI've run campaigns before at [Company / College Fest / Own Page]: [metric before and after].\n\nMy portfolio is here: [Link]. Which of the three would you try first?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 37, category: 'Domain Specific', label: 'Business development',
    subject: '[X] companies [Company] could sell to',
    body: `Hi [Name],\n\nBusiness development is easier to show than describe, so I made a list of [X] companies that look like a good fit for [Product], with the right contact at each: [Link]\n\nI picked them because [your logic in one sentence].\n\nI'm looking for a full-time BD role. At [Previous Company / Project], I contacted [number] leads and [result: meetings booked or deals closed].\n\nWould you like me to walk you through the list?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 38, category: 'Domain Specific', label: 'Operations',
    subject: 'Operations role | I cut [Process] from [X] to [Y]',
    body: `Hi [Name],\n\nAt [Previous Company / College Event], [process] used to take [X]. I [what you changed], and it now takes [Y].\n\nI'd like to do that kind of work full-time at [Company]. With [scale fact: number of cities, orders or stores], small process fixes must matter a lot.\n\nI'm comfortable with [Excel / Sheets / SQL], open to [shifts / field work / relocation], and can join from [Date].\n\nIs the [Role] opening still active?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 39, category: 'Domain Specific', label: 'Business analyst',
    subject: 'Business Analyst role | A dashboard I built',
    body: `Hi [Name],\n\nI'm applying for the Business Analyst opening at [Company]. Here's a dashboard I built using [public dataset / internship project, if you can share it]: [Link]\n\nThe question I started with was [question]. The answer turned out to be [finding], which would mean [decision a business could take].\n\nTools I use: [Excel / SQL / Power BI / Tableau]. I'm a [Year] [Degree] graduate and can join from [Date].\n\nCould we set up a short call?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 40, category: 'Domain Specific', label: 'HR',
    subject: 'HR / Talent role at [Company] | [Your Name]',
    body: `Hi [Name],\n\nI'm looking for a full-time role in [recruitment / HR operations / L&D], and I'd like to work with your team at [Company].\n\nAt [Previous Company / College Placement Cell], I [sourced X candidates / ran onboarding for X people / organised X interviews], and [result].\n\nI noticed [Company] has [number] openings live right now. If you need another pair of hands on the hiring side, I can join from [Date].\n\nWould you have 10 minutes this week?\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },

  // ── Follow-Ups ───────────────────────────────────────────────────────────
  {
    id: 41, category: 'Follow-Ups', label: 'No reply after 5 days',
    subject: 'Re: [Original subject]',
    body: `Hi [Name],\n\nFollowing up on my email from [Day] about the [Role] position.\n\nSince then, I've [something new: finished a course, published a project, received a reference]. I'm still very interested and can join from [Date].\n\nIs the role still open?\n\n[Your Name]\n[Phone]`,
  },
  {
    id: 42, category: 'Follow-Ups', label: 'Last follow-up',
    subject: 'Re: [Original subject]',
    body: `Hi [Name],\n\nI haven't heard back about the [Role] position, so I'll assume the timing isn't right and won't keep writing.\n\nIf something opens up in [Domain] later, I'd be glad to hear from you. My resume is attached again so it's easy to find.\n\nAll the best to you and the team.\n\n[Your Name]\n[LinkedIn] · [Phone]`,
  },
  {
    id: 43, category: 'Follow-Ups', label: 'Same day as the interview',
    subject: 'Thank you | [Role] interview, [Date]',
    body: `Hi [Name],\n\nThank you for your time today. I enjoyed our conversation, especially the part about [specific topic].\n\nYou asked about [question you could have answered better]. A clearer answer: [two sentences].\n\nI'm even more interested in the role after speaking to you. Please let me know if you need anything else from me.\n\n[Your Name]\n[Phone]`,
  },
  {
    id: 44, category: 'Follow-Ups', label: 'Waiting for a result',
    subject: '[Role] interview on [Date]: any update?',
    body: `Hi [Name],\n\nI interviewed for the [Role] position on [Date], and you mentioned I'd hear back by [Date].\n\nI wanted to check if there's an update, or if you need anything else from me. [Company] remains my first choice.\n\n[Only if true: I have another offer that I need to answer by [Date], so any idea of your timeline would help me plan.]\n\nThank you,\n[Your Name]\n[Phone]`,
  },
  {
    id: 45, category: 'Follow-Ups', label: 'After a rejection',
    subject: 'Thank you, and one question',
    body: `Hi [Name],\n\nThank you for letting me know about the [Role] position. I'm disappointed, but I appreciate the clear answer.\n\nIf you have a minute: what is the one thing that would have made me a stronger candidate? I'd like to work on it.\n\nI'd still like to join [Company] some day. May I get in touch again when a similar role opens?\n\n[Your Name]\n[LinkedIn]`,
  },

  // ── Subject Lines ────────────────────────────────────────────────────────
  {
    id: 46, category: 'Subject Lines', isSubjectLine: true,
    body: '[Role] | [Your Name] | Can join from [Date]',
  },
  {
    id: 47, category: 'Subject Lines', isSubjectLine: true,
    body: '[Result with a number] at [Previous Company], applying for [Role]',
  },
  {
    id: 48, category: 'Subject Lines', isSubjectLine: true,
    body: 'Referred by [Name] for [Role], Job ID [Number]',
  },
  {
    id: 49, category: 'Subject Lines', isSubjectLine: true,
    body: 'An idea for [Company] [Team], from a [Role] applicant',
  },
  {
    id: 50, category: 'Subject Lines', isSubjectLine: true,
    body: 'Is the [Role] position in [City] still open?',
  },
]
