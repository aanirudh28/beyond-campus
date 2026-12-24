// Plain, readable answers to what people search ("resume format for freshers",
// "which resume template should a fresher use"). The interactive pages above are
// mostly locked previews, so Google saw too little text to index them; these
// sections give the free, citable answer and point to the paid depth.

const SITE = 'https://www.beyond-campus.in'

const css = `
.rx{border-top:1px solid var(--line);padding:72px 20px 24px}
.rx-in{max-width:760px;margin:0 auto}
.rx-k{font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink2);margin-bottom:12px}
.rx h2{font-family:var(--display);font-size:clamp(26px,4vw,38px);font-weight:800;letter-spacing:-.03em;line-height:1.15;margin-bottom:16px}
.rx h3{font-family:var(--display);font-size:21px;font-weight:800;letter-spacing:-.02em;margin:40px 0 12px}
.rx p,.rx li{font-size:16px;line-height:1.75;color:#2B2A27}
.rx p{margin-bottom:14px}
.rx ol,.rx ul{padding-left:22px;margin-bottom:14px;display:grid;gap:8px}
.rx strong{color:var(--ink)}
.rx-lead{font-size:18px!important;color:var(--ink2)!important}
.rx-ba{display:grid;gap:12px;margin:8px 0 14px}
.rx-pair{border:1px solid var(--line);border-radius:14px;background:#fff;overflow:hidden}
.rx-pair div{padding:12px 16px;font-size:15px;line-height:1.6}
.rx-pair .w{background:#FBF1EE;color:#7A3B2E}
.rx-pair .s{background:#EEF7F1;color:#1C4D36}
.rx-pair b{font-family:var(--mono);font-size:11px;letter-spacing:.1em;text-transform:uppercase;display:block;margin-bottom:2px}
.rx table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:15px;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
.rx th,.rx td{text-align:left;padding:12px 14px;border-bottom:1px solid var(--line);vertical-align:top;line-height:1.55}
.rx th{font-family:var(--mono);font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink2);background:var(--tint)}
.rx tr:last-child td{border-bottom:0}
.rx a{color:var(--brand);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.rx-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px}
.rx-links a{text-decoration:none;padding:10px 18px;border-radius:100px;border:1.5px solid var(--line);background:#fff;font-size:14px;color:var(--ink)}
@media(max-width:640px){.rx{padding-top:56px}.rx th,.rx td{padding:10px}}
`

function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
}

const BULLETS: [string, string][] = [
  ['Handled social media for a D2C brand', 'Grew Instagram engagement from 2.1% to 5.8% in 8 weeks by rebuilding the content calendar and testing caption formats'],
  ['Did financial analysis for a startup', 'Built a 3-statement model for a Series B fintech; flagged ₹12L in cost savings that the CFO took to the board'],
  ['Worked on partnerships', 'Cold-emailed 45 B2B leads in 6 weeks; converted 4 into calls and 2 into signed deals worth ₹3.2L'],
]

export function ResumeGuideExplainer() {
  return (
    <section className="rx" aria-labelledby="rx-guide">
      <style>{css}</style>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'Resume format for freshers in India: what to write, section by section',
          dateModified: '2026-12-24',
          author: { '@type': 'Organization', name: 'Beyond Campus', url: SITE },
          publisher: { '@type': 'Organization', name: 'Beyond Campus', url: SITE },
          mainEntityOfPage: `${SITE}/resources/resume-guide`,
        }}
      />
      <div className="rx-in">
        <div className="rx-k">The short version</div>
        <h2 id="rx-guide">Resume format for freshers: what to write, section by section</h2>
        <p className="rx-lead">
          A fresher resume in India should be one page, single column, in reverse chronological order, with six sections.
          Recruiters spend under 10 seconds on the first pass, so every line has to earn its place.
        </p>

        <h3>The six sections, in this order</h3>
        <ol>
          <li><strong>Header.</strong> Name, phone, a professional email, a short LinkedIn URL and your city. No photo, date of birth or full address.</li>
          <li><strong>Education.</strong> College, degree, graduation year and CGPA if it is 7.5 or above. Skip 10th and 12th unless the result was exceptional.</li>
          <li><strong>Experience.</strong> Internships, live projects, freelance work or the family business. Company, role, dates, then two to four bullets each.</li>
          <li><strong>Projects.</strong> Case competitions, course projects and self-started work that shows the skill the role needs.</li>
          <li><strong>Positions of responsibility.</strong> Society roles, fests and clubs, written with outcomes (money raised, people led, events run).</li>
          <li><strong>Skills and languages.</strong> Tools you can actually use in an interview test, such as Excel, PowerPoint, SQL or Canva. Leave out MS Word and soft skills.</li>
        </ol>

        <h3>Write every bullet with one formula</h3>
        <p><strong>Action verb + what you did + a measurable result.</strong> Numbers make a bullet believable, even small ones. Here is the difference:</p>
        <div className="rx-ba">
          {BULLETS.map(([weak, strong]) => (
            <div className="rx-pair" key={weak}>
              <div className="w"><b>Weak</b>{weak}</div>
              <div className="s"><b>Strong</b>{strong}</div>
            </div>
          ))}
        </div>

        <h3>No internship yet? Fill the experience section anyway</h3>
        <ul>
          <li>A live project for a local business or a startup, even if it was unpaid.</li>
          <li>Case competitions, especially rounds you cleared, with the problem you solved.</li>
          <li>Work in a family business, written like any other job, with numbers.</li>
          <li>Leadership in a college society, where you ran a budget, a team or an event.</li>
        </ul>
        <p>Certifications help only when they match the role. Two relevant ones beat ten generic ones.</p>

        <h3>Formatting that gets past ATS software</h3>
        <ul>
          <li>One page. Single column. A standard font at 10 to 11 point.</li>
          <li>No photos, icons, skill bars, text boxes or graphics, which applicant tracking systems often can’t read.</li>
          <li>The same date format everywhere, and right-aligned dates.</li>
          <li>Send a PDF named <strong>Firstname_Lastname_Resume.pdf</strong>, unless the portal asks for Word.</li>
        </ul>

        <h3>Cut these today</h3>
        <ul>
          <li>An objective statement. It tells the recruiter what you want, which is not what they’re reading for.</li>
          <li>Personal details: date of birth, marital status, father’s name, a photo.</li>
          <li>Generic claims like “hardworking” or “team player” with no proof behind them.</li>
        </ul>

        <p>
          The seven chapters above go deeper: the rules to settle before you write, ATS keywords, domain-specific tips for
          consulting, finance, marketing and Founder’s Office roles, the eight most common mistakes, and a 10-minute review checklist.
        </p>
        <div className="rx-links">
          <a href="/resources/resume-templates">See the resume templates</a>
          <a href="/resources/resume-builder">Build your resume free</a>
          <a href="/resources/resume-roast">Get your resume roasted</a>
        </div>
      </div>
    </section>
  )
}

const FORMATS: [string, string, string][] = [
  ['LSE format (free)', 'Any background; consulting and finance', 'Classic single-column layout that every recruiter can scan and every ATS can parse.'],
  ['IIM format', 'MBA and commerce students; Big 4 and consulting', 'Structured, dense and familiar to recruiters who hire from business schools.'],
  ['Finance & Ops format', 'BBA and BCom students; finance and operations', 'Puts education and projects up front, with a section for positions of responsibility.'],
  ["Startup & Founder's Office", "Startups, Founder's Office and BD roles", 'Modern layout with room to show initiative and range across functions.'],
  ['Finance & FP&A', 'Finance-heavy roles; FP&A and investments', 'Tools and skills placed high, so Excel, modelling and valuation are seen first.'],
  ['Marketing & BD', 'Marketing, content, D2C and BD roles', 'Highlights campaigns, tools and numbers like reach, growth and conversions.'],
]

export function ResumeTemplatesExplainer() {
  return (
    <section className="rx" aria-labelledby="rx-tpl">
      <style>{css}</style>
      <div className="rx-in">
        <div className="rx-k">How to choose</div>
        <h2 id="rx-tpl">Which resume template should a fresher use?</h2>
        <p className="rx-lead">
          Pick the format the people hiring for your target role are used to reading. If you’re unsure, use the free
          LSE format: it is clean, one page and safe for every applicant tracking system.
        </p>

        <h3>The six formats compared</h3>
        <table>
          <thead>
            <tr><th>Format</th><th>Best for</th><th>Why it works</th></tr>
          </thead>
          <tbody>
            {FORMATS.map(([name, best, why]) => (
              <tr key={name}><td><strong>{name}</strong></td><td>{best}</td><td>{why}</td></tr>
            ))}
          </tbody>
        </table>

        <h3>What every fresher template must have</h3>
        <ul>
          <li><strong>One page.</strong> With under two years of experience, a second page only dilutes the first.</li>
          <li><strong>Reverse chronological order.</strong> Your latest and strongest work comes first.</li>
          <li><strong>A single column for ATS.</strong> Many company portals scan resumes by software before a person reads them. Columns, tables and graphics can scramble your details.</li>
          <li><strong>Clear section headings:</strong> Education, Experience, Projects, Positions of Responsibility, Skills.</li>
        </ul>

        <h3>Indian resume questions freshers ask</h3>
        <p><strong>Should I add a photo or date of birth?</strong> No. Neither helps you get shortlisted, and both take space from your work.</p>
        <p><strong>Resume or CV?</strong> For internships and fresher jobs in India, recruiters mean the same thing: a one-page summary of your education and work.</p>
        <p><strong>Word, Google Docs or PDF?</strong> Write it wherever is easiest, then send a PDF unless the application portal asks for a Word file.</p>
        <p><strong>Can I use a Canva template?</strong> Only if it is single column with real text, not images of text. Most designed templates fail ATS parsing.</p>

        <p>
          A template gives you the structure. What gets you shortlisted is what you write inside it, so read the free
          section-by-section guide before you fill one in.
        </p>
        <div className="rx-links">
          <a href="/resources/resume-guide">Read the resume guide</a>
          <a href="/resources/resume-builder">Use the free LSE template</a>
          <a href="/resources/resume-roast">Get your resume roasted</a>
        </div>
      </div>
    </section>
  )
}
