'use client'

import { LINKEDIN_POSTS } from '@/lib/results'
import { track } from '@/lib/analytics'

/*
  Posts students published about us on LinkedIn, shown as post-style cards that link to
  the original. Self-contained styles so it works inside both the landing page (.lp) and
  the brand-kit pages (.bc).
*/

const initials = (n: string) => n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()

export default function LinkedInPosts({ where }: { where: string }) {
  return (
    <div className="lip">
      <style>{CSS}</style>
      {LINKEDIN_POSTS.map(p => (
        <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" className="lip-card"
          onClick={() => track('cta_click', { cta: 'linkedin_post', location: where })}>
          <div className="lip-head">
            {p.photo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={p.photo} alt="" className="lip-av" />
              : <span className="lip-av">{initials(p.name)}</span>}
            <div style={{ minWidth: 0 }}>
              <div className="lip-name">{p.name}</div>
              <div className="lip-ctx">{p.context}</div>
            </div>
            <svg className="lip-in" width="22" height="22" viewBox="0 0 24 24" aria-label="LinkedIn"><rect width="24" height="24" rx="4" fill="#0A66C2" /><path fill="#fff" d="M7.1 9.6h2.4V18H7.1zM8.3 5.8a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zM11 9.6h2.3v1.2h.03c.32-.6 1.1-1.24 2.27-1.24 2.43 0 2.88 1.6 2.88 3.68V18h-2.4v-4.2c0-1-.02-2.3-1.4-2.3-1.4 0-1.6 1.1-1.6 2.2V18H11z" /></svg>
          </div>
          <p className="lip-hook">{p.hook}</p>
          <p className="lip-text">{p.excerpt}</p>
          <span className="lip-more">Read the full post on LinkedIn →</span>
        </a>
      ))}
    </div>
  )
}

const CSS = `
  .lip { display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:16px; }
  .lip-card { display:flex; flex-direction:column; background:#fff; border:1px solid #E6E0D3; border-radius:20px; padding:20px 22px;
    color:#121212 !important; text-decoration:none; transition:border-color .2s, box-shadow .2s, transform .2s; }
  .lip-card:hover { border-color:#0A66C2; box-shadow:0 18px 40px -26px rgba(10,102,194,0.45); transform:translateY(-2px); }
  .lip-head { display:flex; align-items:center; gap:12px; }
  .lip-av { width:46px; height:46px; border-radius:50%; object-fit:cover; flex-shrink:0; display:flex; align-items:center; justify-content:center;
    background:#DCE4FF; color:#1D3AB5; font-weight:800; font-size:16px; }
  .lip-name { font-weight:800; font-size:16px; }
  .lip-ctx { font-size:13.5px; color:#57534B; margin-top:1px; }
  .lip-in { margin-left:auto; flex-shrink:0; align-self:flex-start; }
  .lip-hook { font-family:var(--display, system-ui); font-weight:800; font-size:21px; line-height:1.2; letter-spacing:-0.02em; margin:18px 0 0; }
  .lip-text { font-size:15.5px; line-height:1.6; margin:10px 0 0; color:#3D3A35; }
  .lip-more { margin-top:auto; padding-top:14px; font-size:13.5px; font-weight:700; color:#0A66C2; }
`
