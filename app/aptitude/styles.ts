// Light brand styles shared by the public /aptitude pages (hub, topics, companies,
// vendors, single questions). Used on top of BRAND_CSS and MOCK_CSS (mp-* classes).
export const APTI_CSS = `
  .bc .mono-label { color:#57534B; }
  .ap-steps { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:14px; }
  @media (max-width:760px) { .ap-steps { grid-template-columns:1fr; } }
  .ap-step { background:var(--card); border:1px solid var(--line); border-radius:22px; padding:22px; position:relative; }
  .ap-step-n { width:34px; height:34px; border-radius:50%; background:var(--brand); color:#fff; display:inline-flex; align-items:center; justify-content:center; font-weight:800; font-family:var(--display); margin-bottom:14px; }
  .ap-step h3 { font-size:18px; font-weight:700; margin-bottom:6px; letter-spacing:-0.01em; }
  .ap-step p { color:var(--ink2); font-size:15px; line-height:1.55; }
  .ap-step .ap-time { display:inline-block; margin-top:12px; font-family:var(--mono); font-size:12px; color:var(--brand-dark); background:var(--brand-soft); padding:4px 10px; border-radius:100px; }

  .ap-bento { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:14px; }
  @media (max-width:900px) { .ap-bento { grid-template-columns:1fr 1fr; } }
  @media (max-width:560px) { .ap-bento { grid-template-columns:1fr; } }
  .ap-tile { border-radius:22px; padding:24px; min-height:170px; display:flex; flex-direction:column; gap:8px; }
  .ap-tile .ap-emo { font-size:26px; line-height:1; margin-bottom:6px; }
  .ap-tile h3 { font-family:var(--display); font-weight:800; font-size:21px; letter-spacing:-0.02em; line-height:1.1; }
  .ap-tile p { font-size:15px; line-height:1.55; opacity:.82; }
  .bc .ap-t-blue { background:var(--brand); color:#fff; }
  .bc .ap-t-ink { background:var(--ink); color:#fff; }
  .bc .ap-t-green { background:var(--green-soft); color:#0B4A35; }
  .bc .ap-t-peach { background:var(--peach); color:#5A2A10; }
  .bc .ap-t-lilac { background:var(--lilac); color:#2E1F6B; }
  .bc .ap-t-paper { background:var(--card); border:1px solid var(--line); color:var(--ink); }
  .ap-wide { grid-column:span 2; }
  @media (max-width:560px) { .ap-wide { grid-column:auto; } }

  .ap-preview { background:var(--card); border:1px solid var(--line); border-radius:26px; padding:20px; box-shadow:0 24px 60px -30px rgba(18,18,18,.28); }
  .ap-pv-top { display:flex; justify-content:space-between; font-family:var(--mono); font-size:12px; color:var(--ink2); margin-bottom:12px; }
  .ap-pv-q { font-size:16px; line-height:1.55; font-weight:600; margin-bottom:14px; }
  .ap-pv-o { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:12px; font-size:14.5px; border:1px solid var(--line); margin-bottom:8px; }
  .ap-pv-o b { width:24px; height:24px; border-radius:7px; background:var(--tint); display:inline-flex; align-items:center; justify-content:center; font-family:var(--mono); font-size:12px; }
  .ap-pv-o.ok { background:var(--green-soft); border-color:#9FD8BE; color:#0B4A35; }
  .ap-pv-o.ok b { background:var(--green); color:#fff; }
  .ap-pv-o.no { background:#FDE8E8; border-color:#F3B9B9; color:#8E1F1F; }
  .ap-pv-o.no b { background:#C2362B; color:#fff; }
  .ap-pv-o .tag { margin-left:auto; font-size:12px; font-weight:700; }
  .ap-pv-trap { background:#FFF4E5; border-left:3px solid #D97706; border-radius:10px; padding:10px 12px; font-size:13.5px; line-height:1.55; color:#6B3A06; margin-top:4px; }
  .ap-pv-lvl { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:12px; padding-top:12px; border-top:1px solid var(--line); font-size:13.5px; color:var(--ink2); }
  .ap-pv-lvl b { font-family:var(--mono); color:var(--green); font-size:14px; }

  .ap-crumbs { font-size:13.5px; color:var(--ink2); margin-bottom:18px; display:flex; flex-wrap:wrap; gap:6px; }
  .ap-crumbs a { color:var(--brand); font-weight:600; }
  .ap-h1s { font-family:var(--display); font-weight:800; font-size:clamp(30px, 4.4vw, 50px); line-height:1.02; letter-spacing:-0.04em; margin:4px 0 16px; }
  .ap-qh1 { font-family:var(--display); font-weight:700; font-size:clamp(22px, 2.8vw, 30px); line-height:1.25; letter-spacing:-0.02em; margin:4px 0 12px; white-space:pre-line; }
  .ap-skillchips { display:flex; flex-wrap:wrap; gap:8px; margin-top:18px; }
  .ap-skillchip { font-size:13.5px; padding:6px 13px; border-radius:100px; background:var(--brand-soft); color:var(--brand-dark); font-weight:600; }

  .ap-quote { background:var(--lilac); border-radius:26px; padding:34px 30px; text-align:center; }
  .ap-quote p { font-family:var(--display); font-weight:700; font-size:clamp(20px, 2.4vw, 26px); line-height:1.3; letter-spacing:-0.02em; max-width:640px; margin:0 auto 10px; color:#2E1F6B; }
  .ap-quote span { font-size:14px; color:#4B3C8F; }

  .ap-card { background:var(--card); border:1px solid var(--line); border-radius:22px; padding:22px; }
  .ap-cols { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  @media (max-width:640px) { .ap-cols { grid-template-columns:1fr; } }
  .ap-kv { display:flex; justify-content:space-between; gap:14px; padding:11px 0; border-top:1px solid var(--line); font-size:15px; }
  .ap-kv:first-of-type { border-top:none; }
  .ap-kv span:first-child { color:var(--ink2); }
  .ap-kv span:last-child { font-weight:600; text-align:right; }
  .ap-list { display:grid; gap:10px; }
  .ap-list li { list-style:none; display:flex; gap:10px; font-size:15.5px; line-height:1.55; color:var(--ink2); }
  .ap-list li::before { content:'✓'; color:var(--green); font-weight:800; flex-shrink:0; }
  .ap-bar { height:8px; background:#EEE8DC; border-radius:100px; overflow:hidden; flex:1; }
  .ap-bar > div { height:100%; background:var(--brand); border-radius:100px; }
`
