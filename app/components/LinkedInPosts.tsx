'use client'

import Image from 'next/image'
import { LINKEDIN_POSTS } from '@/lib/results'
import { track } from '@/lib/analytics'

/*
  Students' own LinkedIn posts, shown as real screenshots. Why screenshots and not retyped
  text: a screenshot of someone's post, with their face, timestamp and reactions, is proof a
  visitor can't dismiss as copy we wrote. Each card leads with an outcome tag (the result in
  one glance), tilts like a pinned photo, straightens on hover, and opens the real post.
  Desktop: two-column pinboard. Phone: a swipe row where the next card peeks in.
*/

// Two fixed columns, balanced by screenshot height (CSS columns split the floating tags).
const COLS = [['Rupankar M', 'Reesa Kaur'], ['Suhani Agarwal', 'Bhavna Sharma']]

export default function LinkedInPosts({ where }: { where: string }) {
  const byName = new Map(LINKEDIN_POSTS.map((p, i) => [p.name, { p, i }]))
  const placed = new Set(COLS.flat())
  const cols = COLS.map(c => c.map(n => byName.get(n)).filter(Boolean) as { p: (typeof LINKEDIN_POSTS)[number]; i: number }[])
  // anything new that isn't placed yet goes to the shorter-looking first column
  LINKEDIN_POSTS.forEach((p, i) => { if (!placed.has(p.name)) cols[i % 2].push({ p, i }) })

  return (
    <>
    <div className="lip">
      <style>{CSS}</style>
      {cols.map((col, c) => (
        <div key={c} className="lip-col">
          {col.map(({ p, i }) => (
            <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" className={`lip-card lip-t${i % 4}`}
              onClick={() => track('cta_click', { cta: 'linkedin_post', location: where, post: p.name })}>
              <span className="lip-tag"><span className="lip-dot" aria-hidden />{p.outcome}</span>
              <span className="lip-shot">
                <Image src={p.shot} alt={p.alt} width={p.w} height={p.h} sizes="(max-width: 700px) 86vw, 540px" quality={85} />
              </span>
              <span className="lip-foot">
                <span><span className="lip-by">Posted by </span><strong>{p.name}</strong></span>
                <span className="lip-open">Read the full post ↗</span>
              </span>
            </a>
          ))}
        </div>
      ))}
    </div>
    <p className="lip-swipe" aria-hidden>Swipe for more →</p>
    </>
  )
}

const CSS = `
  .lip { display:grid; grid-template-columns:1fr 1fr; gap:28px; align-items:start; }
  .lip-col { display:flex; flex-direction:column; gap:40px; }
  .lip-card { display:block; position:relative; padding:30px 12px 0; background:#fff; border-radius:18px;
    border:1px solid #E6E0D3; box-shadow:0 1px 2px rgba(18,18,18,0.05), 0 26px 50px -30px rgba(18,18,18,0.4);
    color:#121212 !important; text-decoration:none; transition:transform .25s ease, box-shadow .25s ease; }
  .lip-t0 { transform:rotate(-1.1deg); } .lip-t1 { transform:rotate(0.9deg); } .lip-t2 { transform:rotate(0.6deg); } .lip-t3 { transform:rotate(-0.8deg); }
  .lip-card:hover { transform:rotate(0) translateY(-4px); box-shadow:0 1px 2px rgba(18,18,18,0.05), 0 34px 60px -28px rgba(10,102,194,0.45); }
  .lip-tag { position:absolute; top:-13px; left:18px; z-index:2; display:inline-flex; align-items:center; gap:7px; padding:6px 12px; border-radius:100px;
    background:#121212; color:#fff; font-size:13px; font-weight:700; letter-spacing:-0.01em; box-shadow:0 8px 18px -8px rgba(0,0,0,0.5); }
  .lip-dot { width:7px; height:7px; border-radius:50%; background:#4ADE80; }
  .lip-shot { display:block; border-radius:10px; overflow:hidden; border:1px solid #EEE9DE; }
  .lip-shot img { display:block; width:100%; height:auto; }
  .lip-foot { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:12px 6px 14px; font-size:14px; color:#57534B; }
  .lip-foot strong { color:#121212; }
  .lip-open { font-weight:700; color:#0A66C2; white-space:nowrap; }
  .lip-swipe { display:none; }
  .lip-card:hover .lip-open { text-decoration:underline; text-underline-offset:3px; }
  @media (max-width:700px) {
    .lip-col { display:contents; }
    .lip-by { display:none; }
    .lip { display:flex; gap:16px; overflow-x:auto; scroll-snap-type:x mandatory; padding:22px 20px 8px; margin:0 -20px; scrollbar-width:none; align-items:flex-start; }
    .lip::-webkit-scrollbar { display:none; }
    .lip-card { flex:0 0 86%; scroll-snap-align:center; margin:0; transform:none !important; }
    .lip-foot { font-size:13px; }
    .lip-swipe { display:block; text-align:center; font-size:13px; font-weight:700; color:#57534B; margin-top:10px; }
  }
  @media (prefers-reduced-motion:reduce) { .lip-card { transition:none; } }
`
