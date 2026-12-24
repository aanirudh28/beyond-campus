// Styles shared by the hiring guides (hg-*) and firm rooms (rm-*, fr-*), on top of BRAND_CSS.
// Themed firms set --brand (primary), --hg-accent (gold) and --hg-highlight (orange) via firmThemeStyle.
export const HIRING_CSS = `
  .hg-themed .bc-logo-mark { background:#2B50E8; }

  /* ---------- Guide ---------- */
  .hg-hero { padding-top:64px; padding-bottom:56px; }
  .hg-hero-grid { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); gap:48px; align-items:center; }
  @media (max-width:900px) { .hg-hero-grid { grid-template-columns:1fr; gap:32px; } }
  .hg-firmlogo { height:40px; width:auto; display:block; margin-bottom:28px; }
  .hg-h1 { font-family:var(--display); font-weight:800; font-size:clamp(42px, 6vw, 74px); line-height:.95; letter-spacing:-0.045em; margin:4px 0 18px; }
  .hg-intro { font-size:18px; line-height:1.55; color:var(--ink2); max-width:520px; margin-bottom:8px; }

  .hg-glance { background:var(--brand); color:#fff; border-radius:26px; padding:24px; border-bottom:6px solid var(--hg-accent, var(--brand-dark)); box-shadow:0 24px 60px -28px rgba(24,48,110,.55); }
  .hg-glance-status { display:flex; gap:10px; align-items:flex-start; font-size:14px; line-height:1.45; padding:0 4px 18px; border-bottom:1px solid rgba(255,255,255,.16); }
  .hg-glance-status .bc-live { margin-top:5px; flex-shrink:0; background:#4ADE80; }
  .hg-glance-grid { display:grid; grid-template-columns:1fr 1fr; }
  .hg-glance-cell { padding:18px 4px 4px; }
  .hg-glance-cell:nth-child(odd) { padding-right:16px; border-right:1px solid rgba(255,255,255,.16); }
  .hg-glance-cell:nth-child(even) { padding-left:20px; }
  .hg-glance-cell:nth-child(n+3) { border-top:1px solid rgba(255,255,255,.16); margin-top:14px; }
  .hg-glance-l { font-family:var(--mono); font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:var(--hg-accent, #fff); margin-bottom:6px; }
  .hg-glance-v { font-family:var(--display); font-weight:800; font-size:24px; letter-spacing:-0.02em; line-height:1.1; }
  .hg-glance-s { font-size:14px; opacity:.8; margin-top:3px; }

  .hg-section { padding-top:56px; padding-bottom:56px; border-top:1px solid var(--line); }
  .hg-sec-head { display:flex; align-items:baseline; gap:14px; margin-bottom:28px; }
  .hg-kicker { font-family:var(--mono); font-size:13px; font-weight:600; color:var(--hg-accent, var(--brand)); }
  .hg-h2 { font-family:var(--display); font-weight:800; font-size:clamp(28px, 3.4vw, 40px); line-height:1; letter-spacing:-0.035em; }

  .hg-tracks { display:grid; grid-template-columns:1fr 1fr; gap:14px; max-width:900px; }
  @media (max-width:700px) { .hg-tracks { grid-template-columns:1fr; } }
  .hg-track { padding:24px; }
  .hg-track-t { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); }
  .hg-track-need { font-family:var(--display); font-weight:800; font-size:24px; letter-spacing:-0.02em; color:var(--brand); margin:8px 0 14px; line-height:1.15; }
  .hg-checks { list-style:none; display:flex; flex-direction:column; gap:8px; }
  .hg-checks li { position:relative; padding-left:24px; font-size:15.5px; line-height:1.5; color:var(--ink2); }
  .hg-checks li::before { content:''; position:absolute; left:2px; top:6px; width:11px; height:6px; border-left:2.5px solid var(--hg-accent, var(--brand)); border-bottom:2.5px solid var(--hg-accent, var(--brand)); transform:rotate(-45deg); }
  .hg-note { margin-top:16px; display:inline-block; font-size:15px; font-weight:600; padding:10px 16px; border-radius:12px; background:#FDEDE4; color:#9A3412; border-left:4px solid var(--hg-highlight, #EA580C); }

  .hg-timeline { list-style:none; max-width:820px; }
  .hg-tl { display:grid; grid-template-columns:150px 36px 1fr; gap:0 18px; position:relative; padding-bottom:26px; }
  .hg-tl:not(:last-child)::after { content:''; position:absolute; left:calc(150px + 18px + 17px); top:36px; bottom:0; width:2px; background:var(--line); }
  .hg-tl-when { font-family:var(--mono); font-size:13px; font-weight:600; color:var(--ink2); padding-top:8px; text-align:right; }
  .hg-tl-dot { width:36px; height:36px; border-radius:50%; background:var(--brand); color:#fff; font-family:var(--display); font-weight:800; display:flex; align-items:center; justify-content:center; box-shadow:0 0 0 4px var(--bg); }
  .hg-tl:last-child .hg-tl-dot { background:var(--hg-accent, var(--brand)); }
  .hg-tl-body h3 { font-size:18px; font-weight:700; margin:6px 0 4px; }
  .hg-tl-body p { color:var(--ink2); font-size:15.5px; line-height:1.55; }
  @media (max-width:640px) {
    .hg-tl { grid-template-columns:36px 1fr; }
    .hg-tl-when { grid-column:2; grid-row:1; text-align:left; padding-top:0; font-size:12px; }
    .hg-tl-dot { grid-column:1; grid-row:1 / span 2; }
    .hg-tl-body { grid-column:2; }
    .hg-tl-body h3 { margin-top:2px; }
    .hg-tl:not(:last-child)::after { left:17px; }
  }
  .hg-fineprint { font-size:13.5px; color:var(--ink2); margin-top:4px; }

  .hg-traits { display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; max-width:900px; }
  @media (max-width:760px) { .hg-traits { grid-template-columns:1fr 1fr; } }
  @media (max-width:460px) { .hg-traits { grid-template-columns:1fr; } }
  .hg-trait { padding:16px 18px; border-radius:16px; background:var(--card); border:1px solid var(--line); border-top:3px solid var(--brand); font-weight:600; font-size:15.5px; line-height:1.4; }

  .hg-tips { display:grid; grid-template-columns:repeat(4, 1fr); gap:28px; }
  @media (max-width:900px) { .hg-tips { grid-template-columns:1fr 1fr; } }
  @media (max-width:500px) { .hg-tips { grid-template-columns:1fr; } }
  .hg-tip-n { font-family:var(--display); font-weight:800; font-size:34px; color:var(--hg-accent, var(--brand)); letter-spacing:-0.03em; display:block; line-height:1; margin-bottom:10px; }
  .hg-tip h3 { font-size:17px; font-weight:700; margin-bottom:6px; }
  .hg-tip p { color:var(--ink2); font-size:15px; line-height:1.55; }

  .hg-room { display:grid; grid-template-columns:1.1fr 1fr; gap:40px; align-items:center; background:var(--brand); color:#fff; border-radius:28px; padding:44px 40px; border-bottom:8px solid var(--hg-accent, var(--brand-dark)); }
  @media (max-width:860px) { .hg-room { grid-template-columns:1fr; padding:32px 24px; gap:28px; } }
  .hg-room-k { font-family:var(--mono); font-size:11.5px; letter-spacing:.14em; text-transform:uppercase; color:var(--hg-accent, #fff); margin-bottom:10px; }
  .hg-room-h { font-family:var(--display); font-weight:800; font-size:clamp(28px, 3.4vw, 40px); letter-spacing:-0.035em; line-height:1; }
  .hg-room p { opacity:.85; font-size:16.5px; line-height:1.55; margin:12px 0 4px; max-width:460px; }
  .hg-room-list { list-style:none; display:flex; flex-direction:column; gap:2px; background:rgba(255,255,255,.08); border-radius:18px; padding:8px; }
  .hg-room-list li { display:flex; gap:12px; align-items:center; padding:11px 12px; font-size:15px; font-weight:600; line-height:1.35; }
  .hg-room-list li + li { border-top:1px solid rgba(255,255,255,.1); }
  .hg-room-list svg { flex-shrink:0; color:var(--hg-accent, #fff); }

  .hg-sources { font-size:13.5px; color:var(--ink2); line-height:1.9; }
  .hg-sources a { text-decoration:underline; text-underline-offset:3px; }
  .hg-disclaimer { font-size:13px; color:var(--ink2); margin-top:8px; }
  .hg-dot-off { width:8px; height:8px; border-radius:50%; background:#A8A29E; margin-top:5px; flex-shrink:0; }

  /* Hiring index */
  .hg-fact-l { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); margin-bottom:8px; }
  .hg-firms { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  @media (max-width:640px) { .hg-firms { grid-template-columns:1fr; } }
  .hg-firm { padding:24px; display:block; transition:border-color .15s; }
  .hg-firm:hover { border-color:var(--ink); }

  /* ---------- Room ---------- */
  .rm-wrap { max-width:1120px; margin:0 auto; padding:0 20px; }
  .rm-banner { background:var(--brand); color:#fff; border-bottom:6px solid var(--hg-accent, var(--brand-dark)); }
  .rm-banner-in { display:flex; align-items:center; gap:20px; padding-top:34px; padding-bottom:34px; }
  .rm-logo { background:#fff; border-radius:18px; padding:12px 16px; display:flex; align-items:center; flex-shrink:0; }
  .rm-logo img { height:30px; width:auto; display:block; }
  .rm-title { font-family:var(--display); font-weight:800; font-size:clamp(30px, 4vw, 44px); letter-spacing:-0.035em; line-height:1; }
  .rm-sub { opacity:.85; font-size:16px; margin-top:8px; }
  @media (max-width:560px) { .rm-banner-in { flex-direction:column; align-items:flex-start; gap:14px; } }

  .rm-tabs { display:flex; gap:4px; border-bottom:1px solid var(--line); margin:8px 0 24px; overflow-x:auto; }
  .rm-tabs button { background:none; border:none; font:inherit; font-weight:700; font-size:15px; color:var(--ink2); padding:16px 14px 14px; border-bottom:3px solid transparent; cursor:pointer; white-space:nowrap; }
  .rm-tabs button.on { color:var(--brand); border-bottom-color:var(--hg-accent, var(--brand)); }

  .rm-grid { display:grid; grid-template-columns:minmax(0,1fr) 300px; gap:24px; align-items:start; padding-bottom:80px; }
  @media (max-width:900px) { .rm-grid { grid-template-columns:1fr; } .rm-side { order:-1; } .rm-side .rm-card:not(.rm-next) { display:none; } }
  .rm-card { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:20px; }
  .rm-side { display:flex; flex-direction:column; gap:14px; position:sticky; top:84px; }
  .rm-side-k { font-family:var(--mono); font-size:11px; letter-spacing:.14em; text-transform:uppercase; color:var(--ink2); margin-bottom:10px; }
  .rm-next { background:var(--brand); color:#fff; border:none; border-bottom:4px solid var(--hg-accent, var(--brand-dark)); }
  .rm-next .rm-side-k { color:var(--hg-accent, #fff); }
  .rm-next-n { font-family:var(--display); font-weight:800; font-size:36px; letter-spacing:-0.03em; line-height:1; }
  .rm-next-l { opacity:.85; margin-top:6px; font-size:15px; }
  .rm-dates { list-style:none; display:flex; flex-direction:column; gap:9px; font-size:14px; }
  .rm-dates li { display:grid; grid-template-columns:56px 1fr; gap:8px; }
  .rm-dates li span { font-family:var(--mono); font-size:12.5px; color:var(--ink2); padding-top:1px; }
  .rm-dates li.past { opacity:.45; text-decoration:line-through; }
  .rm-dates li.next { font-weight:700; color:var(--brand); }
  .rm-rules { list-style:decimal; padding-left:18px; display:flex; flex-direction:column; gap:8px; font-size:14px; line-height:1.5; color:var(--ink2); margin-bottom:14px; }
  .rm-gate { margin:32px 0 80px; max-width:640px; }
  .rm-gate h2 { font-size:21px; font-weight:800; margin-bottom:8px; }
  .rm-gate p { line-height:1.6; }

  .rm-ask-btn { width:100%; display:flex; align-items:center; justify-content:space-between; gap:12px; cursor:pointer; font:inherit; text-align:left; padding:12px 12px 12px 18px; transition:border-color .15s; }
  .rm-ask-btn:hover { border-color:var(--brand); }
  .rm-ask-fake { color:var(--ink2); font-size:15.5px; }
  .rm-compose { display:flex; flex-direction:column; gap:12px; }
  .rm-input { width:100%; border:1px solid var(--line); border-radius:12px; padding:12px 14px; font:inherit; font-size:15.5px; background:#fff; color:var(--ink); }
  .rm-input:focus { outline:none; border-color:var(--brand); }
  textarea.rm-input { min-height:96px; resize:vertical; }
  .rm-row { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
  .rm-flairs { display:flex; gap:6px; flex-wrap:wrap; }
  .rm-flair { display:inline-block; font-size:12px; font-weight:700; padding:3px 10px; border-radius:100px; background:var(--brand-soft); color:var(--brand-dark); }
  .rm-flair-btn { border:1.5px solid transparent; cursor:pointer; font-family:inherit; padding:5px 12px; }
  .rm-flair-btn.on { background:var(--brand); color:#fff; }

  .rm-filters { display:flex; gap:6px; flex-wrap:wrap; margin:18px 0 12px; }
  .rm-filters button { font:inherit; font-size:13.5px; font-weight:600; padding:6px 13px; border-radius:100px; border:1px solid var(--line); background:var(--card); color:var(--ink2); cursor:pointer; }
  .rm-filters button.on { background:var(--ink); color:#fff; border-color:var(--ink); }

  .rm-post { padding:0; margin-bottom:10px; overflow:hidden; transition:border-color .15s; }
  .rm-post:hover { border-color:#CFC7B6; }
  .rm-post.pinned { border-left:4px solid var(--hg-accent, var(--brand)); }
  .rm-post-head { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:16px 18px 0; }
  .rm-post-main { display:block; width:100%; text-align:left; background:none; border:none; font:inherit; color:inherit; cursor:pointer; padding:10px 18px 4px; }
  .rm-tags { display:flex; gap:6px; margin-bottom:8px; }
  .rm-answered { font-size:12px; font-weight:700; padding:3px 10px; border-radius:100px; background:var(--green-soft); color:var(--green); }
  .rm-pin { font-size:11.5px; font-weight:700; color:#8A6A08; display:flex; align-items:center; gap:5px; }
  .rm-pin::before { content:''; width:7px; height:7px; border-radius:50%; background:var(--hg-accent, #CF9D0C); }
  .rm-post-t { font-size:18px; font-weight:700; line-height:1.35; letter-spacing:-0.01em; }
  .rm-post-x { color:var(--ink2); font-size:15px; line-height:1.55; margin-top:6px; white-space:pre-wrap; word-break:break-word; }
  .rm-post-x.clamp { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
  .rm-post-foot { display:flex; gap:4px; padding:6px 10px 10px; }
  .rm-foot-btn { display:inline-flex; align-items:center; gap:6px; background:none; border:none; font:inherit; font-size:13.5px; font-weight:700; color:var(--ink2); padding:7px 10px; border-radius:100px; cursor:pointer; }
  .rm-foot-btn:hover { background:var(--tint); color:var(--ink); }
  .rm-meta { display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:13.5px; }
  .rm-name { font-weight:700; }
  .rm-dim { color:var(--ink2); }
  .rm-av { width:26px; height:26px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; background:var(--tint); color:var(--ink2); }
  .rm-av-team { background:var(--brand); color:#fff; }
  .rm-av-mentor { background:var(--hg-accent, var(--green)); color:#fff; }
  .rm-badge { font-size:11px; font-weight:700; padding:2px 8px; border-radius:100px; background:var(--brand-soft); color:var(--brand-dark); }
  .rm-badge-mentor { background:#FBEFC8; color:#7A5A00; }
  .rm-thread { border-top:1px solid var(--line); background:var(--bg); padding:16px 18px 18px; display:flex; flex-direction:column; gap:12px; }
  .rm-reply { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:14px 16px; }
  .rm-reply.staff { border-left:3px solid var(--hg-accent, var(--green)); }
  .rm-reply-b { white-space:pre-wrap; word-break:break-word; font-size:15px; line-height:1.6; margin-top:8px; }
  .rm-reply-box { display:flex; flex-direction:column; gap:8px; }
  .rm-reply-box textarea.rm-input { min-height:70px; }

  .rm-kit { display:flex; flex-direction:column; gap:16px; }
  .rm-kit .rm-card { padding:26px; }
  .rm-h { font-family:var(--display); font-weight:800; font-size:24px; letter-spacing:-0.025em; margin-bottom:14px; }
  .rm-lede { color:var(--ink2); font-size:15px; line-height:1.55; margin-bottom:14px; }
  .rm-plan { list-style:none; display:flex; flex-direction:column; }
  .rm-plan > li { display:grid; grid-template-columns:118px 1fr; gap:16px; padding:16px 0; border-top:1px solid var(--line); }
  .rm-plan > li:first-child { border-top:none; padding-top:4px; }
  .rm-plan-when { font-family:var(--mono); font-size:12.5px; font-weight:600; color:var(--brand); padding-top:3px; }
  .rm-plan h3 { font-size:16.5px; font-weight:700; margin-bottom:6px; }
  .rm-plan ul { list-style:disc; padding-left:18px; color:var(--ink2); font-size:15px; line-height:1.55; display:flex; flex-direction:column; gap:4px; }
  @media (max-width:560px) { .rm-plan > li { grid-template-columns:1fr; gap:4px; } }
  .rm-tests { display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; }
  @media (max-width:640px) { .rm-tests { grid-template-columns:1fr; } }
  .rm-tests div { background:var(--bg); border-radius:14px; padding:14px; display:flex; flex-direction:column; gap:4px; font-size:14px; line-height:1.45; color:var(--ink2); }
  .rm-tests strong { color:var(--ink); font-size:15px; }
  .rm-parts { list-style:none; display:flex; flex-direction:column; gap:16px; }
  .rm-parts li { display:flex; gap:14px; }
  .rm-part-n { width:30px; height:30px; border-radius:50%; background:var(--brand); color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:14px; }
  .rm-parts h3 { font-size:16.5px; font-weight:700; margin-bottom:3px; }
  .rm-parts p { color:var(--ink2); font-size:15px; line-height:1.5; }
  .rm-eg { margin-top:6px; padding:8px 12px; border-left:3px solid var(--hg-accent, var(--brand)); background:var(--bg); border-radius:0 10px 10px 0; font-size:14px !important; }
  .rm-cases { list-style:none; }
  .rm-cases li { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:11px 0; border-top:1px solid var(--line); font-size:15px; font-weight:600; }
  .rm-case-tags { display:flex; gap:6px; flex-shrink:0; }
  .rm-sector { font-size:12px; font-weight:600; color:var(--ink2); padding:3px 9px; border-radius:100px; background:var(--tint); }
  .rm-worked, .rm-solo { font-size:12px; font-weight:700; padding:3px 9px; border-radius:100px; }
  .rm-worked { background:var(--green-soft); color:var(--green); }
  .rm-solo { background:#FBEFC8; color:#7A5A00; }
  .rm-video { display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; }
  @media (max-width:760px) { .rm-video { grid-template-columns:1fr 1fr; } }
  .rm-video > div { background:var(--bg); border-radius:14px; padding:14px; border-top:3px solid var(--brand); }
  .rm-video-t { font-family:var(--mono); font-size:12px; font-weight:600; color:var(--brand); margin-bottom:6px; }
  .rm-video h3 { font-size:15px; font-weight:700; margin-bottom:4px; }
  .rm-video p { font-size:13.5px; color:var(--ink2); line-height:1.5; }
  .rm-checks { list-style:none; display:flex; gap:8px 18px; flex-wrap:wrap; margin-top:14px; font-size:14px; color:var(--ink2); }
  .rm-checks li::before { content:'✓ '; color:var(--green); font-weight:800; }
  .rm-reading { display:grid; grid-template-columns:repeat(4, 1fr); gap:16px; }
  @media (max-width:760px) { .rm-reading { grid-template-columns:1fr 1fr; } }
  .rm-reading ul { list-style:none; display:flex; flex-direction:column; gap:6px; font-size:14.5px; font-weight:600; line-height:1.4; }

  .fr-link { background:none; border:none; font:inherit; font-weight:700; color:var(--brand); cursor:pointer; padding:0; }
  .fr-link-muted { color:var(--ink2); font-weight:600; }
  .fr-err { color:#B42318; font-size:14px; }
  .fr-files { display:grid; gap:10px; }
  .fr-file { display:flex; gap:14px; align-items:flex-start; padding:16px; border:1px solid var(--line); border-radius:14px; text-decoration:none; color:inherit; transition:border-color .15s, background .15s; }
  .fr-file:hover { border-color:var(--brand); background:var(--bg); }
  .fr-file strong { display:block; font-size:16px; }
  .fr-file-icon { flex:none; font:700 11px/1 var(--mono); color:#fff; background:var(--hg-highlight, var(--brand)); border-radius:6px; padding:9px 7px; margin-top:2px; }
  .fr-file-note { display:block; color:var(--ink2); font-size:14.5px; line-height:1.55; margin-top:4px; }
  .fr-file-credit { display:block; color:var(--ink2); opacity:.8; font-size:12.5px; margin-top:6px; }
`
