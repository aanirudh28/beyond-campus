import type { Guide } from '@/lib/guides'

export const jobApplicationTrackerGuide: Guide = {
  slug: 'job-application-tracker',
  title: 'Job Application Tracker for Students: Free Template, Best Apps and How to Use One',
  seoTitle: 'Job Application Tracker for Students: Free Template + Best Apps (India)',
  description:
    'What a job application tracker is, the 12 columns worth tracking, which sites help students track job applications (compared), a free Google Sheets and Excel template, and the follow-up routine that turns applications into interviews.',
  category: 'TOOLKIT',
  datePublished: '2026-12-24',
  dateModified: '2026-12-24',
  readMinutes: 8,
  md: String.raw`
**A job application tracker is one place where you log every job or internship you apply to, with its status, who you contacted and when to follow up next.** It can be a spreadsheet, a Notion board or an app. For students applying off campus, it is the difference between sending 80 applications into the void and running a search where every company gets a follow-up on time.

This guide covers what to track, the best free trackers compared, a free template you can download right now, and the weekly routine that makes the tracker actually pay off.

## Why you need a tracker (even if you only apply to 20 places)

An off-campus search is a volume game with a long tail. Most students who land internships this way apply to somewhere between 40 and 150 roles across a few months. Without a tracker, three things go wrong:

- **You forget to follow up.** A large share of replies come after the first follow-up, not the first email. If you can't see who is due, you never send it.
- **You apply twice, or to the wrong person.** Emailing the same recruiter two different pitches in a week looks careless.
- **You can't tell what's working.** Without numbers, you don't know whether your problem is the resume, the cold email or the roles you pick.

## What to track: the 12 columns that matter

| Column | Why it matters |
|---|---|
| Company | The obvious one. Add the team if the company is large. |
| Role | Exact title, so you prepare for the right interview. |
| Where you found it | Careers page, LinkedIn post, referral, job board. Tells you which source works. |
| Job link | Postings disappear. Save the link, and ideally a copy of the description. |
| Date applied | Drives every follow-up date. |
| Contact person | The recruiter, hiring manager or founder you reached out to. |
| Contact email or LinkedIn | So the follow-up goes to the same person. |
| Referral? | Referred applications convert far better. Track them separately. |
| Status | Wishlist, Applied, Followed up, Interviewing, Offer, Rejected or No response. |
| Last follow-up | Prevents follow-ups that are too close together. |
| Next step and date | The single most useful column. Sort by it every morning. |
| Notes | Interview rounds, names, what you promised to send. |

Keep statuses to that fixed list. Free-text statuses like "maybe" or "waiting?" make the tracker impossible to sort.

## Which sites help students track job applications?

Here are the realistic options for a student in India, compared:

| Tool | Cost | Best for | Watch out for |
|---|---|---|---|
| Google Sheets or Excel | Free | Full control, easy to share with a mentor | No reminders; you have to remember to open it |
| Notion board | Free for personal use | Students who already live in Notion | Takes time to set up; easy to over-design |
| LinkedIn "My Jobs" | Free | Jobs you saved or applied to on LinkedIn | Only tracks LinkedIn applications, no cold emails |
| Internshala or Naukri dashboards | Free | Applications made on that one platform | Each platform only sees its own applications |
| Huntr or Teal | Free plans, paid upgrades | Browser clipping of job posts | Built for the US market; Indian job sources fit less well |
| [Beyond Campus Job Tracker](/job-tracker) | Free, unlimited applications | Off-campus students sending cold emails and referral asks | Built for business roles, not tech roles |

The trap is splitting your search across five dashboards. Whichever tool you pick, every application, including cold emails and referral asks, should live in **one** place.

## Free job application tracker template (Google Sheets and Excel)

**[Download the free template (CSV)](/templates/job-application-tracker.csv)**. It has all 12 columns above and two example rows.

To use it in Google Sheets:

1. Open a blank sheet at sheets.new.
2. Go to **File, then Import, then Upload**, and choose the downloaded file.
3. Pick **Replace current sheet**. Delete the two example rows when you start.

In Excel, just open the file and save it as .xlsx.

Two upgrades worth two minutes each:

- **A follow-up flag.** Add a column with this formula in row 2 and drag it down: ${"`"}=IF(AND(I2="Applied", TODAY()-E2>=5), "Follow up today", "")${"`"}. It lights up any application older than five days that has had no follow-up.
- **Colour by status.** Use Format, then Conditional formatting, so Interviewing turns green and Rejected turns grey. You will see your pipeline at a glance.

If you'd rather not maintain formulas, the [free Beyond Campus tracker](/job-tracker) does this automatically: a board view, follow-up reminders and AI-drafted cold emails and follow-ups.

## The routine that makes a tracker worth it

A tracker only helps if you use it on a rhythm. This is the one that works for most students:

1. **Every day (10 minutes):** sort by "Next step date" and do everything due today. Add every new application the moment you send it, never at the end of the week.
2. **Follow-up rule:** first follow-up five working days after applying, second one a week after that, then mark it "No response" and move on. Short, polite and specific each time. Our [cold email to HR guide](/guides/cold-email-to-hr-for-internship) has follow-up wording.
3. **Every Sunday (15 minutes):** count three numbers. Applications sent, replies received and interviews booked. Divide replies by applications to get your reply rate.

Your reply rate tells you what to fix:

- **Very few replies?** The problem is usually the first impression: your resume or your opening line. Get your resume checked with the free [Resume Roast](/resources/resume-roast) and rewrite your first two sentences.
- **Replies but no interviews?** Your targeting is off. Apply to fewer, better-matched roles and lead with a referral where you can.
- **Interviews but no offers?** Your search is working. Shift your time to interview prep.

Want to know whether a recruiter even opened your email before you follow up? Read [how to know if someone read your email](/guides/how-to-know-if-someone-read-your-email).

## Common questions

**What is the best free job application tracker for students?** A simple Google Sheet is enough for most people. If you send many cold emails and forget follow-ups, use a tracker with reminders, such as the free [Beyond Campus Job Tracker](/job-tracker), which has no limit on applications.

**How many applications should I track at once?** Everything you have sent in the last two months. Archive anything marked Rejected or No response after that, so your active list stays readable.

**Should I track cold emails and LinkedIn messages too?** Yes. For off-campus roles, outreach to people often matters more than the application form. Log each outreach as its own row with the contact person filled in.

**What should a fresher put in the status column?** Use a fixed list: Wishlist, Applied, Followed up, Interviewing, Offer, Rejected, No response. A fixed list is what lets you sort and count.

New to applying off campus? Start with the [off-campus internship playbook](/guides/how-to-get-an-off-campus-internship-in-india) or, for full-time roles, the [off-campus placement guide](/guides/how-to-get-off-campus-placement). Then set up your tracker before you send the first application.
`,
}
