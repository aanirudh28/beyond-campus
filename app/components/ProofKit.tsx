'use client'

/*
  Social proof for the free tools and resource pages. Real data only:
  - company logos + "shortlisted or hired at" wording mirror the landing page's claim
  - "300+ students from 50+ colleges" is the landing page's own figure
  - student photos, companies and quotes come from lib/results.ts (students' own words)
  The quotes are about working with us, so they're framed as "from the team behind these
  offers", never as "this free template got me hired".
  Needs a .bc ancestor (brand CSS vars).
*/

import Image from 'next/image'
import Link from 'next/link'
import { RESULTS } from '@/lib/results'

// Same list and optical heights as the landing page strip (app/page.tsx COMPANY_LOGOS).
export const PROOF_LOGOS = [
  { name: 'BCG', src: '/logos/color/bcg.svg', h: 48 },
  { name: 'Bain & Company', src: '/logos/color/bain.svg', h: 17 },
  { name: 'Deloitte', src: '/logos/color/deloitte.svg', h: 22 },
  { name: 'EY', src: '/logos/color/ey.svg', h: 40 },
  { name: 'KPMG', src: '/logos/color/kpmg.svg', h: 30 },
  { name: 'Goldman Sachs', src: '/logos/color/goldman-sachs.svg', h: 34 },
  { name: 'Citi', src: '/logos/color/citi.svg', h: 32 },
  { name: 'American Express', src: '/logos/color/american-express.svg', h: 50 },
  { name: 'S&P Global', src: '/logos/color/snp-global.svg', h: 22 },
  { name: 'Macquarie Group', src: '/logos/color/macquarie.svg', h: 22 },
  { name: 'Aon', src: '/logos/color/aon.svg', h: 26 },
  { name: 'Razorpay', src: '/logos/color/razorpay.svg', h: 24 },
  { name: 'PhonePe', src: '/logos/color/phonepe.svg', h: 30 },
  { name: 'Zomato', src: '/logos/color/zomato.svg', h: 24 },
  { name: 'Blinkit', src: '/logos/color/blinkit.svg', h: 48 },
  { name: 'Nykaa', src: '/logos/color/nykaa.svg', h: 26 },
  { name: 'Tata 1mg', src: '/logos/color/tata-1mg.svg', h: 22 },
  { name: 'Urban Company', src: '/logos/color/urbancompany.svg', h: 32 },
]

const FACE_SLUGS = ['karnveer', 'suhani', 'ayushi', 'aagman', 'nida']

export function LogoMarquee({ label = 'Our students have been shortlisted or hired at' }: { label?: string }) {
  return (
    <div className="pk-logos-wrap">
      <style>{PK_CSS}</style>
      <p className="pk-logos-label">{label}</p>
      <div className="pk-logos" aria-label="Companies where our students were shortlisted or hired">
        <div className="pk-logos-track">
          {[0, 1].map(copy => PROOF_LOGOS.map(c => (
            <span key={`${copy}-${c.name}`} className="pk-logo-tile" aria-hidden={copy === 1 || undefined} title={c.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.src} alt={copy === 0 ? c.name : ''} style={{ height: c.h }} loading="lazy" />
            </span>
          )))}
        </div>
      </div>
    </div>
  )
}

/** Stack of real student faces + the landing page's headline number. */
export function FaceProof({ compact }: { compact?: boolean }) {
  const faces = FACE_SLUGS.map(s => RESULTS.find(r => r.slug === s)).filter(r => r?.photo) as (typeof RESULTS)[number][]
  return (
    <Link href="/results" className={`pk-faces${compact ? ' pk-faces-sm' : ''}`}>
      <style>{PK_CSS}</style>
      <span className="pk-stack" aria-hidden>
        {faces.map(r => <Image key={r.slug} src={r.photo!} alt="" width={72} height={72} quality={70} />)}
      </span>
      <span className="pk-faces-t">
        <b>300+ students</b> from 50+ colleges have worked with us. <span className="pk-faces-go">See where they work →</span>
      </span>
    </Link>
  )
}

const QUOTE_SLUGS = ['aagman', 'suhani', 'rupankar']

/** Three real students, their company and their own words. */
export function StudentQuotes() {
  const people = QUOTE_SLUGS.map(s => RESULTS.find(r => r.slug === s)).filter(r => r?.quote) as (typeof RESULTS)[number][]
  return (
    <div className="pk-quotes">
      <style>{PK_CSS}</style>
      {people.map((r, i) => (
        <figure key={r.slug} className={`pk-q pk-q${i}`} data-reveal>
          <span className="pk-q-tag"><span className="pk-dot" aria-hidden />Now at {r.company}</span>
          <blockquote>&ldquo;{r.quote}&rdquo;</blockquote>
          <figcaption>
            {r.photo
              ? <Image src={r.photo} alt={r.name} width={88} height={88} quality={70} className="pk-q-face" />
              : <span className="pk-q-face pk-q-init" aria-hidden>{r.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>}
            <span><b>{r.name}</b>{r.role && <small>{r.role}, {r.company}</small>}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

const PK_CSS = `
  .pk-logos-label { text-align:center; font-family:var(--mono); font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); margin:0 0 18px; }
  .pk-logos { position:relative; overflow:hidden; padding:4px 0 8px;
    -webkit-mask-image:linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); mask-image:linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
  .pk-logos-track { display:flex; gap:12px; width:max-content; animation:pk-marquee 48s linear infinite; }
  .pk-logos:hover .pk-logos-track { animation-play-state:paused; }
  @keyframes pk-marquee { from { transform:translateX(0) } to { transform:translateX(calc(-50% - 6px)) } }
  .pk-logo-tile { flex-shrink:0; width:164px; height:76px; display:flex; align-items:center; justify-content:center; padding:0 18px; background:#fff; border:1px solid var(--line); border-radius:16px; }
  .pk-logo-tile img { display:block; width:auto; max-width:100%; object-fit:contain; }
  @media (max-width:560px) { .pk-logo-tile { width:132px; height:64px; padding:0 14px; } .pk-logo-tile img { transform:scale(.85); } .pk-logos-track { animation-duration:36s; } }
  @media (prefers-reduced-motion:reduce) {
    .pk-logos { -webkit-mask-image:none; mask-image:none; }
    .pk-logos-track { animation:none; width:auto; flex-wrap:wrap; justify-content:center; }
    .pk-logo-tile[aria-hidden] { display:none; }
  }

  .pk-faces { display:inline-flex; align-items:center; gap:14px; text-align:left; }
  .pk-stack { display:inline-flex; flex-shrink:0; }
  .pk-stack img { width:40px; height:40px; border-radius:50%; border:2.5px solid var(--bg); object-fit:cover; margin-left:-12px; background:var(--tint); }
  .pk-stack img:first-child { margin-left:0; }
  .pk-faces-t { font-size:14.5px; line-height:1.45; color:var(--ink2); }
  .pk-faces-t b { color:var(--ink); }
  .pk-faces-go { font-weight:700; color:var(--brand); white-space:nowrap; }
  .pk-faces:hover .pk-faces-go { text-decoration:underline; text-underline-offset:3px; }
  .pk-faces-sm .pk-stack img { width:32px; height:32px; margin-left:-10px; }
  .pk-faces-sm .pk-stack img:first-child { margin-left:0; }
  .pk-faces-sm .pk-faces-t { font-size:13.5px; }

  .pk-quotes { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:16px; }
  @media (max-width:900px) { .pk-quotes { grid-template-columns:1fr; } }
  .pk-q { display:flex; flex-direction:column; gap:18px; background:#fff; border:1.5px solid var(--line); border-radius:24px; padding:24px; margin:0; }
  .pk-q1 { background:var(--brand); color:#fff; border-color:var(--brand); }
  .pk-q-tag { align-self:flex-start; display:inline-flex; align-items:center; gap:7px; font-size:12.5px; font-weight:700; padding:5px 11px; border-radius:100px; background:var(--green-soft); color:var(--green); }
  .pk-q1 .pk-q-tag { background:rgba(255,255,255,.16); color:#fff; }
  .pk-dot { width:7px; height:7px; border-radius:50%; background:currentColor; }
  .pk-q blockquote { font-family:var(--display); font-weight:700; font-size:clamp(20px, 1.9vw, 23px); line-height:1.25; letter-spacing:-0.02em; flex:1; margin:0; }
  .pk-q figcaption { display:flex; align-items:center; gap:12px; }
  .pk-q-face { width:44px; height:44px; border-radius:50%; object-fit:cover; flex-shrink:0; }
  .pk-q-init { display:inline-flex; align-items:center; justify-content:center; background:var(--tint); font-family:var(--display); font-weight:800; color:var(--ink2); }
  .pk-q figcaption b { display:block; font-size:15px; }
  .pk-q figcaption small { display:block; font-size:13px; color:var(--ink2); margin-top:1px; }
  .pk-q1 figcaption small { color:rgba(255,255,255,.75); }
`
