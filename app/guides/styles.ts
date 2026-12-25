// Styles for /guides and /guides/[slug], layered on top of BRAND_CSS (light 2026 brand kit).
export const GUIDE_CSS = `
  /* progress bar */
  .gd-progress { position:fixed; top:0; left:0; right:0; height:3px; z-index:120; background:transparent; }
  .gd-progress span { display:block; height:100%; width:0; background:var(--brand); transition:width .1s linear; }

  /* hero */
  .gd-hero { padding-top:48px; padding-bottom:40px; }
  .gd-crumbs { font-size:13.5px; color:var(--ink2); margin-bottom:22px; display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .gd-crumbs a { font-weight:600; color:var(--brand); }
  .gd-hero-grid { display:grid; grid-template-columns:minmax(0,1.2fr) minmax(0,1fr); gap:48px; align-items:center; }
  @media (max-width:940px) { .gd-hero-grid { grid-template-columns:1fr; gap:28px; } }
  .gd-h1 { font-family:var(--display); font-weight:800; font-size:clamp(34px, 4.2vw, 54px); line-height:.98; letter-spacing:-0.045em; margin:4px 0 22px; }
  .gd-by { display:flex; align-items:center; gap:12px; font-size:14.5px; }
  .gd-av { width:42px; height:42px; border-radius:50%; background:var(--brand); color:#fff; font-family:var(--display); font-weight:800; font-size:19px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
  .gd-by strong { display:block; font-size:15px; }
  .gd-by > div > span { color:var(--ink2); }
  .gd-pills { display:flex; gap:8px; flex-wrap:wrap; margin-top:20px; }
  .gd-pill { font-size:13px; font-weight:600; padding:6px 12px; border-radius:100px; background:var(--card); border:1px solid var(--line); color:var(--ink2); display:inline-flex; align-items:center; gap:7px; }

  .gd-answer { background:var(--brand); color:#fff; border-radius:26px; padding:28px 28px 26px; border-bottom:6px solid var(--brand-dark); box-shadow:0 24px 60px -28px rgba(24,48,110,.55); }
  .gd-answer-k { font-family:var(--mono); font-size:11.5px; letter-spacing:.14em; text-transform:uppercase; opacity:.8; margin-bottom:12px; display:flex; align-items:center; gap:8px; }
  .gd-answer p { font-size:17px; line-height:1.6; }
  .gd-answer strong { font-weight:700; }
  .gd-answer a { text-decoration:underline; text-underline-offset:3px; }

  /* body grid */
  .gd-grid { display:grid; grid-template-columns:minmax(0,1fr) 270px; gap:56px; align-items:start; padding-top:8px; padding-bottom:72px; }
  @media (max-width:1020px) { .gd-grid { grid-template-columns:1fr; } .gd-side { display:none; } }
  .gd-main { max-width:740px; min-width:0; }
  .gd-side { position:sticky; top:92px; display:flex; flex-direction:column; gap:14px; }
  .gd-toc { background:var(--card); border:1px solid var(--line); border-radius:20px; padding:20px 18px; }
  .gd-toc-k { font-family:var(--mono); font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:var(--ink2); margin-bottom:12px; display:flex; justify-content:space-between; }
  .gd-toc ol { list-style:none; display:flex; flex-direction:column; gap:2px; }
  .gd-toc a { display:grid; grid-template-columns:20px 1fr; gap:8px; align-items:start; font-size:13.5px; line-height:1.4; color:var(--ink2); padding:6px 6px; border-radius:10px; transition:background .15s, color .15s; }
  .gd-toc a:hover { background:var(--tint); color:var(--ink); }
  .gd-toc a.on { background:var(--brand-soft); color:var(--brand-dark); font-weight:700; }
  .gd-tick { width:18px; height:18px; border-radius:50%; border:1.5px solid var(--line); display:flex; align-items:center; justify-content:center; margin-top:1px; transition:all .25s; }
  .gd-toc a.done .gd-tick { background:var(--green); border-color:var(--green); color:#fff; }
  .gd-toc a.on .gd-tick { border-color:var(--brand); }
  .gd-meter { height:6px; border-radius:100px; background:var(--tint); overflow:hidden; margin-top:14px; }
  .gd-meter span { display:block; height:100%; background:var(--green); border-radius:100px; transition:width .4s ease; }
  .gd-meter-l { font-size:12.5px; color:var(--ink2); margin-top:8px; }
  .gd-side-cta { background:var(--ink); color:#fff; border-radius:20px; padding:20px; }
  .gd-side-cta h3 { font-family:var(--display); font-weight:800; font-size:20px; letter-spacing:-0.02em; line-height:1.1; margin-bottom:8px; }
  .gd-side-cta p { font-size:14px; opacity:.75; line-height:1.5; margin-bottom:14px; }

  .gd-mtoc { display:none; background:var(--card); border:1px solid var(--line); border-radius:18px; margin-bottom:28px; }
  @media (max-width:1020px) { .gd-mtoc { display:block; } }
  .gd-mtoc summary { cursor:pointer; padding:16px 18px; font-weight:700; font-size:15px; list-style:none; display:flex; justify-content:space-between; }
  .gd-mtoc summary::-webkit-details-marker { display:none; }
  .gd-mtoc summary::after { content:'+'; color:var(--brand); font-size:20px; line-height:1; }
  .gd-mtoc[open] summary::after { content:'–'; }
  .gd-mtoc ol { padding:0 18px 16px 38px; display:flex; flex-direction:column; gap:8px; font-size:14.5px; color:var(--ink2); }
  .gd-mtoc a { color:var(--ink2); }

  /* prose */
  .gd-prose { font-size:17.5px; line-height:1.75; color:#2E2B26; }
  .gd-prose > *:first-child { margin-top:0; }
  .gd-prose p { margin:0 0 20px; }
  .gd-prose h2 { font-family:var(--display); font-weight:800; font-size:clamp(27px, 3.2vw, 36px); line-height:1.05; letter-spacing:-0.035em; color:var(--ink); margin:56px 0 18px; scroll-margin-top:90px; }
  .gd-prose h3 { font-size:21px; font-weight:700; letter-spacing:-0.01em; line-height:1.3; color:var(--ink); margin:36px 0 12px; scroll-margin-top:90px; }
  .gd-prose strong { color:var(--ink); font-weight:700; }
  .gd-prose a { color:var(--brand); font-weight:600; text-decoration:underline; text-decoration-color:var(--mark); text-decoration-thickness:2px; text-underline-offset:3px; }
  .gd-prose a:hover { text-decoration-color:var(--brand); }
  .gd-prose ul, .gd-prose ol { margin:0 0 22px; padding-left:0; list-style:none; display:flex; flex-direction:column; gap:10px; }
  .gd-prose ul > li { position:relative; padding-left:26px; }
  .gd-prose ul > li::before { content:''; position:absolute; left:3px; top:9px; width:11px; height:6px; border-left:2.5px solid var(--brand); border-bottom:2.5px solid var(--brand); transform:rotate(-45deg); }
  .gd-prose ol { counter-reset:gd; }
  .gd-prose ol > li { counter-increment:gd; position:relative; padding-left:38px; }
  .gd-prose ol > li::before { content:counter(gd); position:absolute; left:0; top:2px; width:26px; height:26px; border-radius:50%; background:var(--brand); color:#fff; font-size:13px; font-weight:800; display:flex; align-items:center; justify-content:center; }
  .gd-prose blockquote { background:var(--card); border:1px solid var(--line); border-left:4px solid var(--brand); border-radius:0 16px 16px 0; padding:18px 22px; margin:0 0 22px; font-size:16px; }
  .gd-prose blockquote p:last-child { margin-bottom:0; }
  .gd-prose code { font-family:var(--mono); font-size:.86em; background:var(--tint); border:1px solid var(--line); padding:2px 6px; border-radius:6px; }
  .gd-prose pre { background:var(--ink); color:#fff; border-radius:14px; padding:16px 18px; overflow-x:auto; margin:0 0 22px; }
  .gd-prose pre code { background:none; border:none; color:inherit; padding:0; }
  .gd-prose hr { border:none; border-top:1px solid var(--line); margin:40px 0; }
  .gd-table { overflow-x:auto; margin:0 0 24px; background:var(--card); border:1px solid var(--line); border-radius:18px; }
  .gd-prose table { width:100%; border-collapse:collapse; font-size:15px; line-height:1.5; }
  .gd-prose th { text-align:left; font-family:var(--mono); font-size:11.5px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--ink2); background:var(--tint); padding:12px 16px; white-space:nowrap; }
  .gd-prose td { padding:12px 16px; border-top:1px solid var(--line); vertical-align:top; }
  .gd-prose td:first-child { font-weight:600; color:var(--ink); }
  .gd-prose tr:hover td { background:#FDFBF6; }

  /* mid-article nudge */
  .gd-nudge { display:grid; grid-template-columns:auto 1fr auto; gap:18px; align-items:center; background:var(--lilac); border-radius:22px; padding:22px 24px; margin:44px 0 8px; }
  @media (max-width:640px) { .gd-nudge { grid-template-columns:1fr; gap:12px; } }
  .gd-nudge-i { width:48px; height:48px; border-radius:14px; background:#fff; display:flex; align-items:center; justify-content:center; font-size:24px; }
  .gd-nudge-k { font-family:var(--mono); font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:var(--brand-dark); margin-bottom:4px; }
  .gd-nudge h3 { font-size:18px; font-weight:800; letter-spacing:-0.01em; line-height:1.25; }
  .gd-nudge p { font-size:14.5px; color:var(--ink2); line-height:1.5; margin-top:4px; }

  /* finish */
  .gd-done { display:flex; gap:14px; align-items:center; background:var(--green-soft); border-radius:18px; padding:16px 20px; margin:48px 0 18px; }
  .gd-done-i { width:36px; height:36px; border-radius:50%; background:var(--green); color:#fff; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
  .gd-done strong { color:var(--green); font-size:16px; display:block; }
  .gd-done div > span { font-size:14.5px; color:var(--ink2); }

  .gd-room { display:grid; grid-template-columns:1.1fr 1fr; gap:36px; align-items:center; background:var(--brand); color:#fff; border-radius:28px; padding:40px 36px; border-bottom:8px solid var(--brand-dark); }
  @media (max-width:860px) { .gd-room { grid-template-columns:1fr; padding:30px 22px; gap:24px; } }
  .gd-room-k { font-family:var(--mono); font-size:11.5px; letter-spacing:.14em; text-transform:uppercase; opacity:.8; margin-bottom:10px; }
  .gd-room-h { font-family:var(--display); font-weight:800; font-size:clamp(28px, 3.4vw, 40px); letter-spacing:-0.035em; line-height:1; }
  .gd-room-h span { color:var(--mark); }
  .gd-room p { opacity:.85; font-size:16.5px; line-height:1.55; margin:12px 0 22px; max-width:440px; }
  .gd-room-list { list-style:none; display:flex; flex-direction:column; background:rgba(255,255,255,.08); border-radius:18px; padding:8px; }
  .gd-room-list li { display:flex; gap:12px; align-items:center; padding:12px; font-size:15px; font-weight:600; line-height:1.35; }
  .gd-room-list li + li { border-top:1px solid rgba(255,255,255,.1); }
  .gd-room-list svg { flex-shrink:0; color:#4ADE80; }

  .gd-proof { display:flex; align-items:center; gap:10px 10px; flex-wrap:wrap; margin-top:18px; font-size:14px; color:var(--ink2); }
  .gd-proof b { font-family:var(--display); font-weight:800; font-size:15px; color:var(--ink); padding:5px 12px; background:var(--card); border:1px solid var(--line); border-radius:100px; letter-spacing:-0.01em; }

  /* tiles (keep reading + index) */
  .gd-tiles { display:grid; grid-template-columns:repeat(3, 1fr); gap:14px; }
  @media (max-width:860px) { .gd-tiles { grid-template-columns:1fr; } }
  .gd-tile { display:flex; flex-direction:column; justify-content:space-between; gap:18px; border-radius:22px; padding:24px; min-height:190px; transition:transform .18s ease, box-shadow .18s ease; }
  .gd-tile:hover { transform:translateY(-3px); box-shadow:0 18px 40px -24px rgba(18,18,18,.35); }
  .gd-tile-k { font-family:var(--mono); font-size:11px; letter-spacing:.14em; text-transform:uppercase; opacity:.75; }
  .gd-tile h3 { font-family:var(--display); font-weight:800; font-size:21px; line-height:1.12; letter-spacing:-0.025em; margin-top:10px; }
  .gd-tile-f { font-size:13.5px; font-weight:700; display:flex; justify-content:space-between; }
  .bc .gd-t-blue { background:var(--brand); color:#fff; }
  .bc .gd-t-ink { background:var(--ink); color:#fff; }
  .bc .gd-t-green { background:var(--green-soft); color:#0B3D2B; }
  .bc .gd-t-peach { background:var(--peach); color:#5A2A0E; }
  .bc .gd-t-lilac { background:var(--lilac); color:#2A1E66; }
  .bc .gd-t-paper { background:var(--card); border:1px solid var(--line); }

  /* index */
  .gx-hero { padding-top:64px; padding-bottom:40px; }
  .gx-h1 { font-family:var(--display); font-weight:800; font-size:clamp(44px, 6.4vw, 86px); line-height:.94; letter-spacing:-0.05em; margin:6px 0 22px; max-width:900px; }
  .gx-filters { display:flex; gap:8px; flex-wrap:wrap; margin-top:26px; }
  .gx-grid { display:grid; grid-template-columns:repeat(6, 1fr); gap:14px; padding-bottom:80px; }
  .gx-grid > .gd-tile { grid-column:span 2; }
  .gx-grid > .gd-tile.big { grid-column:span 4; min-height:280px; }
  .gx-grid > .gd-tile.big h3 { font-size:clamp(28px, 3.2vw, 40px); max-width:560px; }
  .gx-grid > .gd-tile.big p { max-width:520px; }
  .gx-grid > .gd-tile.wide { grid-column:span 3; }
  .gd-tile p { font-size:14.5px; line-height:1.5; opacity:.8; margin-top:10px; }
  @media (max-width:900px) { .gx-grid { grid-template-columns:1fr; } .gx-grid > .gd-tile, .gx-grid > .gd-tile.big, .gx-grid > .gd-tile.wide { grid-column:auto; } }
`
