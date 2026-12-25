// Light brand styles for /aptitude/free-mock-test (page + MockTest), on top of BRAND_CSS.
export const MOCK_CSS = `
  .mp-wrap { max-width:820px; margin:0 auto; padding:0 20px; }
  .mp-hero { padding-top:48px; padding-bottom:36px; }
  .mp-hero-grid { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); gap:44px; align-items:center; }
  @media (max-width:900px) { .mp-hero-grid { grid-template-columns:1fr; gap:26px; } }
  .mp-crumbs { font-size:13.5px; color:var(--ink2); margin-bottom:20px; display:flex; gap:8px; }
  .mp-crumbs a { color:var(--brand); font-weight:600; }
  .mp-h1 { font-family:var(--display); font-weight:800; font-size:clamp(40px, 5.6vw, 70px); line-height:.95; letter-spacing:-0.045em; margin:4px 0 20px; }
  .mp-glance { background:var(--brand); color:#fff; border-radius:26px; padding:24px; border-bottom:6px solid var(--brand-dark); box-shadow:0 24px 60px -28px rgba(24,48,110,.55); }
  .mp-glance-grid { display:grid; grid-template-columns:1fr 1fr; }
  .mp-glance-cell { padding:14px 4px; }
  .mp-glance-cell:nth-child(odd) { padding-right:16px; border-right:1px solid rgba(255,255,255,.16); }
  .mp-glance-cell:nth-child(even) { padding-left:20px; }
  .mp-glance-cell:nth-child(n+3) { border-top:1px solid rgba(255,255,255,.16); }
  .mp-glance-v { font-family:var(--display); font-weight:800; font-size:32px; letter-spacing:-0.03em; line-height:1; }
  .mp-glance-l { font-size:14px; opacity:.8; margin-top:4px; }
  .mp-glance-f { display:flex; gap:8px; align-items:center; font-size:14px; padding:16px 4px 2px; border-top:1px solid rgba(255,255,255,.16); margin-top:6px; }
  .mp-glance-f .bc-live { background:#4ADE80; }

  .mp-sec { padding:56px 0; border-top:1px solid var(--line); }
  .mp-h2 { font-family:var(--display); font-weight:800; font-size:clamp(28px, 3.4vw, 40px); line-height:1.02; letter-spacing:-0.035em; margin-bottom:12px; }
  .mp-p { color:var(--ink2); font-size:16.5px; line-height:1.65; margin-bottom:18px; max-width:640px; }
  .mp-p a { color:var(--brand); font-weight:700; }

  .mp-acc { display:grid; gap:8px; }
  .mp-acc details { background:var(--card); border:1px solid var(--line); border-radius:16px; transition:border-color .15s; }
  .mp-acc details[open] { border-color:#B9C8FF; }
  .mp-acc summary { list-style:none; cursor:pointer; padding:15px 18px; display:flex; justify-content:space-between; gap:14px; align-items:center; font-size:15.5px; font-weight:600; line-height:1.45; }
  .mp-acc summary::-webkit-details-marker { display:none; }
  .mp-acc summary::after { content:'+'; width:26px; height:26px; flex-shrink:0; border-radius:50%; background:var(--tint); color:var(--brand); display:flex; align-items:center; justify-content:center; font-size:19px; transition:transform .2s; }
  .mp-acc details[open] summary::after { transform:rotate(45deg); background:var(--brand-soft); }
  .mp-acc .mp-q { font-family:var(--mono); color:var(--brand); margin-right:8px; font-size:13.5px; }
  .mp-acc-b { padding:0 18px 16px; color:var(--ink2); font-size:15px; line-height:1.65; }
  .mp-acc-b .sc { color:var(--brand-dark); margin-top:6px; }

  .mp-table { overflow-x:auto; background:var(--card); border:1px solid var(--line); border-radius:18px; }
  .mp-table table { width:100%; border-collapse:collapse; font-size:14.5px; }
  .mp-table th { text-align:left; font-family:var(--mono); font-size:11.5px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--ink2); background:var(--tint); padding:12px 14px; white-space:nowrap; }
  .mp-table td { padding:12px 14px; border-top:1px solid var(--line); vertical-align:top; line-height:1.5; color:var(--ink2); }
  .mp-table td a { color:var(--ink); font-weight:700; }
  .mp-table td a:hover { color:var(--brand); }
  .mp-table .tier { font-size:12px; color:var(--ink2); }
  .mp-neg { display:inline-block; font-size:12px; font-weight:700; padding:3px 9px; border-radius:100px; }
  .mp-neg.y { background:#FDE8E8; color:#B91C1C; }
  .mp-neg.n { background:var(--green-soft); color:var(--green); }
  @media (max-width:640px) { .mp-hide { display:none; } }

  .mp-tips { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  @media (max-width:640px) { .mp-tips { grid-template-columns:1fr; } }
  .mp-tip { background:var(--card); border:1px solid var(--line); border-top:3px solid var(--brand); border-radius:18px; padding:20px; }
  .mp-tip-n { font-family:var(--display); font-weight:800; font-size:28px; color:var(--brand); letter-spacing:-0.03em; line-height:1; }
  .mp-tip h3 { font-size:17px; font-weight:700; margin:10px 0 6px; line-height:1.3; }
  .mp-tip p { color:var(--ink2); font-size:15px; line-height:1.55; }

  .mp-chips { display:flex; flex-wrap:wrap; gap:8px; }
  .mp-chip { font-size:14px; font-weight:600; padding:8px 15px; border-radius:100px; background:var(--card); border:1px solid var(--line); transition:border-color .15s, color .15s; }
  .mp-chip:hover { border-color:var(--brand); color:var(--brand); }
  .mp-dom { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); margin:18px 0 10px; }

  .mp-final { background:var(--ink); color:#fff; border-radius:28px; padding:44px 36px; text-align:center; }
  .mp-final h2 { font-family:var(--display); font-weight:800; font-size:clamp(28px, 3.6vw, 44px); letter-spacing:-0.04em; line-height:1; max-width:640px; margin:0 auto 14px; }
  .mp-final h2 span { color:var(--mark); }
  .mp-final p { opacity:.75; font-size:16.5px; line-height:1.6; max-width:540px; margin:0 auto 24px; }

  /* the test */
  .mk-bar { position:sticky; top:76px; z-index:20; margin:0 0 22px; padding:12px 16px 10px; border-radius:18px; background:rgba(255,255,255,.95); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); border:1px solid var(--line); box-shadow:0 12px 30px -22px rgba(18,18,18,.4); }
  .mk-bar-row { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
  .mk-bar-l { font-family:var(--mono); font-size:13px; color:var(--ink2); }
  .mk-clock { font-family:var(--mono); font-size:17px; font-weight:700; color:var(--ink); }
  .mk-clock.urgent { color:#DC2626; animation:mk-blink 1s steps(2) infinite; }
  @keyframes mk-blink { 50% { opacity:.55; } }
  .mk-bar-meter { height:5px; border-radius:100px; background:var(--tint); margin-top:10px; overflow:hidden; }
  .mk-bar-meter span { display:block; height:100%; background:var(--brand); border-radius:100px; transition:width .3s ease; }
  .mk .bc-btn:disabled { opacity:.45; cursor:default; }

  .mk-result { background:var(--brand); color:#fff; border-radius:26px; padding:28px 26px; margin-bottom:26px; scroll-margin-top:160px; border-bottom:6px solid var(--brand-dark); animation:mk-pop .45s ease; }
  .mk-result.good { background:var(--green); border-bottom-color:#0A5A3F; }
  @keyframes mk-pop { from { transform:scale(.97); opacity:0; } to { transform:none; opacity:1; } }
  .mk-result-top { display:flex; gap:24px; align-items:center; flex-wrap:wrap; }
  .mk-ring { position:relative; width:128px; height:128px; flex-shrink:0; }
  .mk-ring-n { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-family:var(--display); font-weight:800; font-size:40px; letter-spacing:-0.03em; }
  .mk-ring-n span { font-size:18px; opacity:.7; margin-left:2px; }
  .mk-result-k { font-family:var(--mono); font-size:11.5px; letter-spacing:.14em; text-transform:uppercase; opacity:.8; }
  .mk-result-h { font-family:var(--display); font-weight:800; font-size:clamp(30px, 4vw, 42px); letter-spacing:-0.035em; line-height:1; margin:6px 0 10px; }
  .mk-result-top p { font-size:16px; line-height:1.55; opacity:.9; max-width:440px; }
  .mk-secs { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin:22px 0 16px; }
  .mk-sec { background:rgba(255,255,255,.1); border-radius:14px; padding:12px 14px; }
  .mk-sec-row { display:flex; justify-content:space-between; gap:8px; font-size:13.5px; }
  .mk-sec-row b { font-family:var(--mono); }
  .mk-sec-meter { height:6px; border-radius:100px; background:rgba(255,255,255,.2); margin-top:8px; overflow:hidden; }
  .mk-sec-meter span { display:block; height:100%; background:#fff; border-radius:100px; transition:width .8s ease; }
  .mk-sec-meter span.full { background:#4ADE80; }
  .mk-work { font-size:14.5px; line-height:1.6; opacity:.9; margin-bottom:18px; }
  .mk-result-cta { display:flex; gap:10px; flex-wrap:wrap; }

  .mk-sec-h { display:flex; align-items:baseline; gap:12px; font-family:var(--display); font-weight:800; font-size:26px; letter-spacing:-0.03em; margin:36px 0 14px; }
  .mk-sec-h.first { margin-top:4px; }
  .mk-sec-h span { font-family:var(--mono); font-size:13px; font-weight:600; color:var(--brand); }
  .mk-q { background:var(--card); border:1px solid var(--line); border-radius:20px; padding:20px 20px 18px; margin-bottom:14px; transition:border-color .2s; }
  .mk-q.picked { border-color:#B9C8FF; }
  .mk-q-k { font-family:var(--mono); font-size:11.5px; letter-spacing:.1em; text-transform:uppercase; color:var(--brand); margin-bottom:10px; }
  .mk-q-stem { font-size:16.5px; line-height:1.6; color:var(--ink); margin-bottom:14px; white-space:pre-wrap; }
  .mk-qtable { overflow-x:auto; margin:0 0 14px; border:1px solid var(--line); border-radius:12px; }
  .mk-qtable table { border-collapse:collapse; font-size:14.5px; min-width:320px; width:100%; }
  .mk-qtable th { text-align:left; padding:9px 14px; background:var(--tint); font-family:var(--mono); font-size:11.5px; letter-spacing:.06em; text-transform:uppercase; color:var(--ink2); }
  .mk-qtable td { padding:9px 14px; border-top:1px solid var(--line); font-family:var(--mono); }
  .mk-opts { display:grid; gap:8px; }
  .mk-opt { display:flex; align-items:center; gap:12px; width:100%; text-align:left; padding:11px 14px; border-radius:14px; font:inherit; font-size:15.5px; color:var(--ink); background:var(--bg); border:1.5px solid var(--line); cursor:pointer; transition:border-color .15s, background .15s, transform .1s; }
  .mk-opt:hover:not(:disabled) { border-color:var(--brand); }
  .mk-opt:active:not(:disabled) { transform:scale(.99); }
  .mk-opt:disabled { cursor:default; }
  .mk-key { width:28px; height:28px; min-width:28px; border-radius:9px; display:inline-flex; align-items:center; justify-content:center; font-family:var(--mono); font-weight:700; font-size:12.5px; background:#fff; border:1px solid var(--line); color:var(--ink2); }
  .mk-opt.on { background:var(--brand-soft); border-color:var(--brand); }
  .mk-opt.on .mk-key { background:var(--brand); border-color:var(--brand); color:#fff; }
  .mk-opt.ok { background:var(--green-soft); border-color:var(--green); }
  .mk-opt.ok .mk-key { background:var(--green); border-color:var(--green); color:#fff; }
  .mk-opt.miss { background:#FDE8E8; border-color:#DC2626; }
  .mk-opt.miss .mk-key { background:#DC2626; border-color:#DC2626; color:#fff; }
  .mk-opt.dim { opacity:.5; }
  .mk-sol { margin-top:14px; padding:14px 16px; border-radius:14px; background:var(--bg); border-left:4px solid var(--brand); }
  .mk-sol p { font-size:15px; line-height:1.65; color:#2E2B26; }
  .mk-sol strong.ok { color:var(--green); }
  .mk-sol strong.miss { color:#DC2626; }
  .mk-sol .mk-short { margin-top:8px; font-size:14.5px; color:var(--brand-dark); }
  .mk-more { display:inline-block; margin-top:8px; font-size:14px; font-weight:700; color:var(--brand); }
`
