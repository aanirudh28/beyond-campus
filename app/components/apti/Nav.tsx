'use client'

import Link from 'next/link'

// Phones get a bottom tab bar with five thumb-sized tabs. Laptops get a sidebar
// with every destination, and the page moves over to make room for it.

function Icon({ name, active }: { name: string; active: boolean }) {
  const stroke = active ? 'url(#apti-nav-grad)' : '#57534B'
  const common = {
    width: 23, height: 23, viewBox: '0 0 24 24', fill: 'none',
    stroke, strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  }
  switch (name) {
    case 'today':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M8 3v4M16 3v4M3.5 10h17" />
          <path d="M9.5 14.5l1.8 1.8 3.4-3.4" />
        </svg>
      )
    case 'map':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="6.6" height="6.6" rx="1.6" />
          <rect x="13.4" y="4" width="6.6" height="6.6" rx="1.6" />
          <rect x="4" y="13.4" width="6.6" height="6.6" rx="1.6" />
          <rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.6" />
        </svg>
      )
    case 'mocks':
      return (
        <svg {...common}>
          <circle cx="12" cy="13.5" r="7" />
          <path d="M12 10.5v3l2.3 2.3M10 3.5h4M12 3.5v3" />
        </svg>
      )
    case 'plan':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.2" />
          <circle cx="12" cy="12" r="4.4" />
          <circle cx="12" cy="12" r="0.9" fill={stroke} />
        </svg>
      )
    case 'stats':
      return (
        <svg {...common}>
          <path d="M5 20V12.5M12 20V5.5M19 20v-5" />
        </svg>
      )
    case 'sets':
      return (
        <svg {...common}>
          <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
          <path d="M3.5 9.5h17M9.5 9.5V20" />
        </svg>
      )
    case 'saved':
      return (
        <svg {...common}>
          <path d="M6.5 4h11v16.5L12 16.6 6.5 20.5z" />
        </svg>
      )
    case 'history':
      return (
        <svg {...common}>
          <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5M12 8v4.2l2.8 1.8" />
        </svg>
      )
    case 'circles':
      return (
        <svg {...common}>
          <circle cx="9" cy="9" r="3.4" />
          <path d="M3 19.5c.5-3.4 2.9-5 6-5s5.5 1.6 6 5M15.5 5.9a3.4 3.4 0 0 1 0 6.2M17.5 14.9c2 .7 3.200 2.2 3.5 4.6" />
        </svg>
      )
    default:
      return null
  }
}

const TABS = [
  { key: 'today', href: '/practice', label: 'Today' },
  { key: 'map', href: '/practice/map', label: 'Topics' },
  { key: 'sets', href: '/practice/sets', label: 'Data sets' },
  { key: 'mocks', href: '/practice/mocks', label: 'Mocks' },
  { key: 'stats', href: '/practice/stats', label: 'Progress' },
] as const

const SIDE = [
  { title: 'Practise', items: [
    TABS[0], TABS[1],
    { key: 'sets', href: '/practice/sets', label: 'Data sets & passages' },
    { key: 'saved', href: '/practice/saved', label: 'Saved questions' },
  ] },
  { title: 'Test yourself', items: [
    TABS[3],
    { key: 'plan', href: '/practice/panic', label: 'Test-day plan' },
  ] },
  { title: 'Look back', items: [
    TABS[4],
    { key: 'history', href: '/practice/history', label: 'Past sessions' },
    { key: 'circles', href: '/practice/circles', label: 'Study with friends' },
  ] },
] as const

export type NavKey = (typeof TABS)[number]['key'] | 'saved' | 'plan' | 'history' | 'circles'

const NAV_CSS = `
  .ap-side { display:none; }
  .ap-side a { display:flex; align-items:center; gap:12px; padding:10px 12px; border-radius:12px; font-size:15px; font-weight:500; color:#57534B; transition:background .15s, color .15s; }
  .ap-side a:hover { background:#F1ECE1; color:#121212; }
  .ap-side a[aria-current] { background:#DCE4FF; color:#1D3AB5; font-weight:700; }
  .ap a:focus-visible, .ap button:focus-visible { outline:3px solid #8FA6F5; outline-offset:2px; }
  @media (min-width:1024px) {
    .ap-side { display:flex; flex-direction:column; position:fixed; top:0; left:0; bottom:0; width:248px; z-index:50; overflow-y:auto; background:#FFFFFF; border-right:1px solid #E6E0D3; padding:26px 16px 20px; }
    .ap:has(.ap-side) { padding-left:248px; }
    .ap-tabs { display:none !important; }
  }
`

// 'none' lights up nothing, for screens that live between tabs.
export default function AptiNav({ active }: { active: NavKey | 'none' }) {
  return (
    <>
      <style>{NAV_CSS}</style>
      {/* shared gradient for active icons */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
        <defs>
          <linearGradient id="apti-nav-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2B50E8" />
            <stop offset="100%" stopColor="#6A4BE0" />
          </linearGradient>
        </defs>
      </svg>

      <nav className="ap-side" aria-label="Practice">
        <Link href="/practice" style={{ padding: '0 12px', marginBottom: 26, fontFamily: 'var(--display)', fontWeight: 800, fontSize: 20, letterSpacing: -0.6, color: '#121212', background: 'none' }}>
          <span>Beyond Campus <span style={{ color: '#2B50E8' }}>Apti</span></span>
        </Link>
        {SIDE.map((group) => (
          <div key={group.title} style={{ marginBottom: 22 }}>
            <p style={{ fontSize: 13, color: '#57534B', padding: '0 12px', marginBottom: 6 }}>{group.title}</p>
            {group.items.map((item) => (
              <Link key={item.key} href={item.href} aria-current={item.key === active ? 'page' : undefined}>
                <Icon name={item.key} active={item.key === active} />{item.label}
              </Link>
            ))}
          </div>
        ))}
        <p style={{ marginTop: 'auto', padding: '12px', fontSize: 13, lineHeight: 1.5, color: '#57534B' }}>
          Free for every student. Every topic and level is open.
        </p>
      </nav>

      <nav className="ap-tabs" aria-label="Practice" style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
        background: 'rgba(251,248,241,0.94)',
        backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)',
        borderTop: '1px solid #E6E0D3',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}>
        <div style={{ maxWidth: 560, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {TABS.map((item) => {
            const isActive = item.key === active || (item.key === 'map' && active === 'saved')
            return (
              <Link key={item.key} href={item.href} aria-current={isActive ? 'page' : undefined} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                padding: '10px 4px 9px', position: 'relative',
              }}>
                {isActive && (
                  <span style={{ position: 'absolute', top: 0, width: 26, height: 3, borderRadius: '0 0 3px 3px', background: '#2B50E8' }} />
                )}
                <Icon name={item.key} active={isActive} />
                <span style={{ fontSize: 11, fontWeight: isActive ? 700 : 500, letterSpacing: 0.3, color: isActive ? '#2B50E8' : '#57534B' }}>
                  {item.label}
                </span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}
