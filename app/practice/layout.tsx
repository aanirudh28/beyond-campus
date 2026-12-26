import type { ReactNode } from 'react'

// Light 2026 brand frame for every /practice screen: warm paper, ink text,
// Bricolage headlines, Instrument Sans body. Pages keep their own layout.
const PRACTICE_CSS = `
  body:has(.ap) { background:#FBF8F1; }
  body:has(.ap) .wa-float { display:none !important; }
  .ap { --display:var(--font-display), 'Bricolage Grotesque', system-ui, sans-serif;
    --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif;
    --ink:#121212; --ink2:#57534B; --line:#E6E0D3; --brand:#2B50E8; --brand-soft:#DCE4FF; --mark:#BFD0FF;
    min-height:100vh; background:#FBF8F1; color:#121212; font-family:var(--body); -webkit-font-smoothing:antialiased; }
  .ap h1, .ap h2, .ap h3 { letter-spacing:-0.035em; }
  .ap h1 em, .ap h2 em, .ap h3 em { font-style:normal !important; color:inherit !important;
    background:linear-gradient(transparent 60%, #BFD0FF 60%, #BFD0FF 92%, transparent 92%); padding:0 .05em; }
  .ap .mono-label { color:#57534B; }
  .ap button { color:inherit; }
  .ap ::selection { background:#DCE4FF; }
  .ap [aria-hidden][style*="aurora-drift"] { display:none; }
`

export default function PracticeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="ap">
      <style>{PRACTICE_CSS}</style>
      {children}
    </div>
  )
}
