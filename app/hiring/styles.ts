// Styles shared by the hiring guides and forums (light 2026 brand, on top of BRAND_CSS).
export const HIRING_CSS = `
  .hg-hero { padding-top:72px; padding-bottom:40px; }
  .hg-themed .bc-logo-mark { background:#2B50E8; }
  .hg-firmlogo { height:44px; width:auto; display:block; margin-bottom:26px; }
  .hg-when { display:inline-block; font-size:12.5px; font-weight:700; padding:4px 12px; border-radius:100px; background:var(--hg-accent, var(--brand)); color:#fff; margin-bottom:8px; }
  .hg-deadline { display:inline-block; margin-top:14px; background:var(--hg-highlight, var(--brand)); color:#fff; font-weight:700; font-size:15px; padding:8px 18px; clip-path:polygon(0 0, 100% 0, 96% 100%, 0 100%); padding-right:28px; }
  .hg-disclaimer { font-size:13px; color:var(--ink2); margin-top:10px; }
  .hg-h1 { font-family:var(--display); font-weight:800; font-size:clamp(40px, 6vw, 76px); line-height:.96; letter-spacing:-0.045em; margin:6px 0 20px; }
  .hg-status { display:inline-flex; align-items:flex-start; gap:10px; margin-top:22px; padding:12px 16px; border-radius:16px; background:var(--card); border:1px solid var(--line); font-size:15px; line-height:1.5; max-width:640px; }
  .hg-status .bc-live { margin-top:7px; flex-shrink:0; }
  .hg-dot-off { width:8px; height:8px; border-radius:50%; background:#A8A29E; margin-top:7px; flex-shrink:0; }
  .hg-section { padding-top:48px; padding-bottom:48px; }
  .hg-facts { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; }
  @media (max-width:820px) { .hg-facts { grid-template-columns:1fr 1fr; } }
  @media (max-width:520px) { .hg-facts { grid-template-columns:1fr; } }
  .hg-fact { padding:18px 20px; }
  .hg-fact-l { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); margin-bottom:8px; }
  .hg-fact-v { font-weight:700; font-size:16px; line-height:1.4; }
  .hg-steps { display:flex; flex-direction:column; gap:12px; max-width:820px; }
  .hg-step { display:flex; gap:16px; padding:20px; }
  .hg-num { width:34px; height:34px; border-radius:50%; background:var(--brand); color:#fff; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-family:var(--display); }
  .hg-step h3 { font-size:17.5px; font-weight:700; margin-bottom:6px; display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
  .hg-step p, .hg-tip p { color:var(--ink2); font-size:15.5px; line-height:1.6; }
  .hg-tag { font-size:11.5px; font-weight:700; padding:3px 9px; border-radius:100px; }
  .hg-tag-official { background:var(--green-soft); color:var(--green); }
  .hg-tag-reported { background:#FDF0DC; color:#B45309; }
  .hg-two { display:grid; grid-template-columns:1fr 2fr; gap:28px; }
  @media (max-width:820px) { .hg-two { grid-template-columns:1fr; } }
  .hg-list { list-style:none; display:flex; flex-direction:column; gap:10px; }
  .hg-list li { padding-left:22px; position:relative; font-size:16px; line-height:1.5; }
  .hg-list li::before { content:''; position:absolute; left:0; top:8px; width:9px; height:9px; border-radius:3px; background:var(--brand); }
  .hg-tips { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  @media (max-width:640px) { .hg-tips { grid-template-columns:1fr; } }
  .hg-tip { padding:20px; }
  .hg-tip h3 { font-size:16.5px; font-weight:700; margin-bottom:6px; }
  .hg-h2 { font-family:var(--display); font-weight:800; font-size:clamp(28px, 3.6vw, 42px); line-height:1; letter-spacing:-0.035em; margin-bottom:22px; }
  .hg-band { background:var(--brand); color:#fff; border-radius:28px; padding:40px 36px; border-bottom:8px solid var(--hg-accent, var(--brand-dark)); }
  .hg-band p { opacity:.85; font-size:17px; line-height:1.55; max-width:620px; margin-top:12px; }
  .hg-sources { font-size:14px; color:var(--ink2); line-height:1.9; }
  .hg-sources a { text-decoration:underline; text-underline-offset:3px; }
  .hg-firms { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  @media (max-width:640px) { .hg-firms { grid-template-columns:1fr; } }
  .hg-firm { padding:24px; display:block; transition:border-color .15s; }
  .hg-firm:hover { border-color:var(--ink); }

  .fr-wrap { max-width:820px; margin:0 auto; padding:40px 20px 80px; }
  .fr-card { background:var(--card); border:1px solid var(--line); border-radius:20px; padding:20px; }
  .fr-ask textarea, .fr-reply textarea { width:100%; min-height:96px; resize:vertical; border:1px solid var(--line); border-radius:14px; padding:12px 14px; font:inherit; font-size:15.5px; background:#fff; color:var(--ink); }
  .fr-ask textarea:focus, .fr-reply textarea:focus { outline:none; border-color:var(--brand); }
  .fr-reply textarea { min-height:70px; }
  .fr-row { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:10px; flex-wrap:wrap; }
  .fr-thread { margin-top:14px; }
  .fr-meta { display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:13.5px; color:var(--ink2); margin-bottom:8px; }
  .fr-name { font-weight:700; color:var(--ink); }
  .fr-badge { font-size:11px; font-weight:700; padding:2px 8px; border-radius:100px; background:var(--brand-soft); color:var(--brand-dark); }
  .fr-badge-mentor { background:var(--green-soft); color:var(--green); }
  .fr-body { white-space:pre-wrap; font-size:15.5px; line-height:1.6; word-break:break-word; }
  .fr-replies { margin-top:14px; padding-left:16px; border-left:2px solid var(--line); display:flex; flex-direction:column; gap:14px; }
  .fr-actions { display:flex; gap:14px; margin-top:10px; font-size:13.5px; }
  .fr-link { background:none; border:none; font:inherit; font-weight:700; color:var(--brand); cursor:pointer; padding:0; }
  .fr-link-muted { color:var(--ink2); font-weight:600; }
  .fr-pin { font-size:11px; font-weight:700; padding:2px 8px; border-radius:100px; background:#FDF0DC; color:#B45309; }
  .fr-faq summary { cursor:pointer; font-weight:700; font-size:15.5px; padding:12px 0; list-style:none; display:flex; justify-content:space-between; gap:12px; }
  .fr-faq summary::-webkit-details-marker { display:none; }
  .fr-faq summary::after { content:'+'; color:var(--brand); font-size:20px; line-height:1; }
  .fr-faq details[open] summary::after { content:'\\2212'; }
  .fr-faq details { border-bottom:1px solid var(--line); }
  .fr-faq details:last-child { border-bottom:none; }
  .fr-faq p { color:var(--ink2); font-size:15px; line-height:1.6; padding-bottom:14px; }
  .fr-files { display:grid; gap:10px; margin-top:12px; }
  .fr-file { display:flex; gap:14px; align-items:flex-start; padding:14px; border:1px solid var(--line); border-radius:12px; text-decoration:none; color:inherit; transition:border-color .15s, background .15s; }
  .fr-file:hover { border-color:var(--brand); background:var(--brand-soft); }
  .fr-file strong { display:block; font-size:15.5px; }
  .fr-file-icon { flex:none; font:700 11px/1 var(--font-geist-mono, monospace); color:#fff; background:var(--brand); border-radius:6px; padding:8px 7px; margin-top:2px; }
  .fr-file-note { display:block; color:var(--ink2); font-size:14.5px; line-height:1.55; margin-top:4px; }
  .fr-file-credit { display:block; color:var(--ink3, var(--ink2)); font-size:12.5px; margin-top:6px; }
  .fr-err { color:#B42318; font-size:14px; }
`
