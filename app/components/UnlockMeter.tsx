'use client'

/*
  Progress meter for the gated resources (cold emails, DM scripts, resume guide, templates).
  Endowed progress + goal gradient: the visitor sees what they already have, how close "all" is,
  and exactly one next step (free email unlock first, then the ₹299 pack). Needs a .bc ancestor.
*/

export function UnlockMeter({ unlocked, total, noun, emailStep, onEmail, onPack, paid }: {
  unlocked: number
  total: number
  noun: string              // "scripts", "templates", "chapters"
  emailStep?: number        // how many more the free email unlock adds (omit if already used / not offered)
  onEmail?: () => void
  onPack: () => void
  paid: boolean
}) {
  const have = Math.min(unlocked, total)
  const pct = Math.round((have / total) * 100)
  return (
    <div className={`um${paid ? ' um-done' : ''}`}>
      <style>{UM_CSS}</style>
      <div className="um-top">
        <span className="um-k">{paid ? 'Everything unlocked' : 'Your progress'}</span>
        <span className="um-count"><b>{have}</b> of {total} {noun}</span>
      </div>
      <div className="um-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={have} aria-label={`${have} of ${total} ${noun} unlocked`}>
        <span style={{ width: `${Math.max(pct, 3)}%` }} />
      </div>
      {paid ? (
        <p className="um-msg">✓ All {total} {noun} are yours. Copy away.</p>
      ) : (
        <div className="um-actions">
          {emailStep && onEmail ? (
            <>
              <button className="bc-btn bc-btn-primary bc-btn-sm" onClick={onEmail}>Unlock {emailStep} more free →</button>
              <span className="um-or">just your email · or <button className="bc-textlink" onClick={onPack}>get all {total} for ₹299</button></span>
            </>
          ) : (
            <>
              <button className="bc-btn bc-btn-primary bc-btn-sm" onClick={onPack}>Unlock all {total} · ₹299</button>
              <span className="um-or">{total - have} more waiting · one-time, no subscription</span>
            </>
          )}
        </div>
      )}
    </div>
  )
}

const UM_CSS = `
  .um { background:#fff; border:1.5px solid var(--ink); border-radius:20px; padding:18px 20px; box-shadow:5px 5px 0 var(--ink); text-align:left; max-width:560px; margin:0 auto; }
  .um.um-done { border-color:var(--green); box-shadow:5px 5px 0 var(--green); }
  .um-top { display:flex; justify-content:space-between; align-items:baseline; gap:12px; margin-bottom:10px; }
  .um-k { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; color:var(--ink2); }
  .um-count { font-size:14px; color:var(--ink2); white-space:nowrap; }
  .um-count b { font-family:var(--display); font-size:22px; color:var(--ink); letter-spacing:-0.03em; }
  .um-bar { height:10px; border-radius:100px; background:var(--tint); overflow:hidden; }
  .um-bar span { display:block; height:100%; border-radius:100px; background:var(--brand); transition:width .7s cubic-bezier(.2,.8,.2,1); }
  .um-done .um-bar span { background:var(--green); }
  .um-msg { margin-top:12px; font-weight:700; color:var(--green); font-size:14.5px; }
  .um-actions { display:flex; align-items:center; flex-wrap:wrap; gap:8px 14px; margin-top:14px; }
  .um-or { font-size:13.5px; color:var(--ink2); }
  @media (prefers-reduced-motion:reduce) { .um-bar span { transition:none; } }
`
