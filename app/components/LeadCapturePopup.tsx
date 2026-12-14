'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { track } from '@/lib/analytics'
import { attributionForInsert } from '@/lib/attribution'

/*
  The "free 15-min call" form — the site's main conversion step. Built on honest persuasion only:
  1. Two-step form: easy taps first (goal, stage), contact details second. Small commitments → completion.
  2. Proof that matches the visitor: pick a goal, see a real student who got that kind of offer.
  3. Real people: the call is with the founders, shown with their faces.
  4. Concrete value: exactly what you leave the call with.
  5. Risk reversal + privacy line next to the phone field. No fake scarcity, no timers.
*/

const WHATSAPP_LINK = 'https://chat.whatsapp.com/HUe0nBmwKLWBIgnHaA6Pp0'

const GOALS = [
  { id: 'Consulting', proof: { photo: '/results/ayush.webp', line: 'Ayush → Associate Analyst, Highspring' } },
  { id: 'Finance', proof: { photo: '/results/ayushi-kacholia.webp', line: 'Ayushi, Delhi University → Commercial Banking, Citi' } },
  { id: "Founder's Office", proof: { photo: '/results/vyom.webp', line: "Vyom → Founder's Office, Tata 1mg (2 offers)" } },
  { id: 'Marketing', proof: { photo: '/results/suhani.webp', line: 'Suhani → Marketing Executive, Plum (3 offers)' } },
  { id: 'Ops / BD', proof: { photo: '/results/lakshay.webp', line: 'Lakshay → Program Management, Snabbit' } },
  { id: 'Not sure yet', proof: { photo: '/results/karnveer.webp', line: 'Karnveer, Christ University → Junior Banker, offer in 12 days' } },
]
const STAGES = ['Final year', 'Graduated', '2nd year or earlier']
const PRODUCTS: Record<string, string> = {
  'Internship Cohort': 'Internship Cohort',
  'Placement Cohort': 'Placement Cohort',
  'Strategy Session': 'Free call',
}

interface Props {
  isOpen: boolean
  onClose: () => void
  preselectedCohort?: string | null
}

export default function LeadCapturePopup({ isOpen, onClose, preselectedCohort }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [goal, setGoal] = useState('')
  const [stage, setStage] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  // reset shortly after closing
  useEffect(() => {
    if (isOpen) return
    const t = setTimeout(() => {
      setStep(1); setGoal(''); setStage(''); setName(''); setPhone(''); setEmail('')
      setErrors({}); setBusy(false); setSubmitError(null)
    }, 300)
    return () => clearTimeout(t)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey) }
  }, [isOpen, onClose])

  useEffect(() => { if (step === 2) setTimeout(() => nameRef.current?.focus(), 60) }, [step])

  const proof = GOALS.find(g => g.id === goal)?.proof
  const product = PRODUCTS[preselectedCohort || ''] || 'Free call'

  const next = () => {
    if (!goal || !stage) { setErrors({ step1: 'Pick one option in each row.' }); return }
    setErrors({})
    track('lead_step1', { goal, stage })
    setStep(2)
  }

  const submit = async () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Please add your name'
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) e.phone = 'Enter your 10-digit WhatsApp number'
    if (email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) e.email = 'That email looks off'
    if (Object.keys(e).length) { setErrors(e); return }
    setBusy(true); setSubmitError(null)
    const { error } = await createClient().from('consultation_leads').insert([{
      full_name: name.trim(),
      phone: digits.length === 10 ? `+91${digits}` : `+${digits}`,
      email: email.trim(),
      interested_in: `${product} · aiming for ${goal} · ${stage}`,
      source_page: typeof window !== 'undefined' ? window.location.pathname : 'unknown',
      ...attributionForInsert(),
    }])
    setBusy(false)
    if (error) {
      track('lead_submit_error', { message: error.message })
      setSubmitError('That didn’t go through. Try again, or message us on WhatsApp below.')
      return
    }
    track('lead_submit_success', { interested_in: product, goal, stage })
    setStep(3)
  }

  if (!isOpen) return null

  return (
    <div className="lc-bg" onClick={onClose}>
      <style>{CSS}</style>
      <div className="lc" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Book a free 15-minute call">
        <button className="lc-x" onClick={onClose} aria-label="Close">×</button>

        {step !== 3 && (
          <>
            <div className="lc-people">
              <Image src="/founders/anirudh.png" alt="Anirudh" width={88} height={88} />
              <Image src="/founders/sanya.png" alt="Sanya" width={88} height={88} />
              <span>You&apos;ll talk to <b>Anirudh</b> or <b>Sanya</b>, our co-founders</span>
            </div>
            <h2 className="lc-h">Get a plan for your job search in <span>15 minutes.</span></h2>
            <div className="lc-progress" aria-hidden><span style={{ width: step === 1 ? '50%' : '100%' }} /></div>
            <div className="lc-step">Step {step} of 2</div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="lc-q">What are you aiming for?</div>
            <div className="lc-chips">
              {GOALS.map(g => (
                <button key={g.id} type="button" className={`lc-chip${goal === g.id ? ' on' : ''}`} onClick={() => { setGoal(g.id); setErrors({}) }}>{g.id}</button>
              ))}
            </div>
            <div className="lc-q">Where are you right now?</div>
            <div className="lc-chips">
              {STAGES.map(s => (
                <button key={s} type="button" className={`lc-chip${stage === s ? ' on' : ''}`} onClick={() => { setStage(s); setErrors({}) }}>{s}</button>
              ))}
            </div>
            {proof && (
              <div className="lc-proof">
                <Image src={proof.photo} alt="" width={80} height={80} />
                <span><b>Students like you got here:</b><br />{proof.line}</span>
              </div>
            )}
            {errors.step1 && <div className="lc-err">{errors.step1}</div>}
            <button className="lc-btn" onClick={next}>Continue →</button>
            <ul className="lc-gets">
              <li>Why your applications aren&apos;t getting replies</li>
              <li>Which roles and companies fit your profile</li>
              <li>What to do in the next 2 weeks</li>
            </ul>
          </>
        )}

        {step === 2 && (
          <>
            <label className="lc-label" htmlFor="lc-name">Your name</label>
            <input id="lc-name" ref={nameRef} className={`lc-input${errors.name ? ' bad' : ''}`} value={name} autoComplete="name"
              onChange={e => { setName(e.target.value); setErrors(x => ({ ...x, name: '' })) }} placeholder="First and last name" />
            {errors.name && <div className="lc-err">{errors.name}</div>}

            <label className="lc-label" htmlFor="lc-phone">WhatsApp number</label>
            <div className={`lc-phone${errors.phone ? ' bad' : ''}`}>
              <span>+91</span>
              <input id="lc-phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} maxLength={14}
                onChange={e => { setPhone(e.target.value.replace(/[^\d ]/g, '')); setErrors(x => ({ ...x, phone: '' })) }}
                onKeyDown={e => { if (e.key === 'Enter') submit() }} placeholder="98765 43210" />
            </div>
            {errors.phone ? <div className="lc-err">{errors.phone}</div> : <div className="lc-note">🔒 Only used to schedule your call. We never share it.</div>}

            <label className="lc-label" htmlFor="lc-email">Email <span>(optional)</span></label>
            <input id="lc-email" type="email" className={`lc-input${errors.email ? ' bad' : ''}`} value={email} autoComplete="email"
              onChange={e => { setEmail(e.target.value); setErrors(x => ({ ...x, email: '' })) }} placeholder="you@email.com" />
            {errors.email && <div className="lc-err">{errors.email}</div>}

            {submitError && <div className="lc-err" style={{ marginTop: 12 }}>{submitError}</div>}
            <button className="lc-btn" onClick={submit} disabled={busy}>{busy ? 'Booking…' : 'Book my free call'}</button>
            <div className="lc-risk">Free. No payment, no obligation. If we can&apos;t help you, we&apos;ll say so.</div>
            <button className="lc-back" onClick={() => setStep(1)}>← Back</button>
          </>
        )}

        {step === 3 && (
          <div className="lc-done">
            <div className="lc-done-icon">✓</div>
            <h2 className="lc-h" style={{ textAlign: 'center' }}>You&apos;re booked in, {name.split(' ')[0]}.</h2>
            <ol className="lc-next">
              <li><b>Within 24 hours</b> we message you on WhatsApp.</li>
              <li><b>Pick a time</b> that suits you.</li>
              <li><b>15-minute call</b> with Anirudh or Sanya.</li>
            </ol>
            <div className="lc-while">
              <b>While you wait:</b> get your resume reviewed for free, so we can look at it on the call.
              <a href="/resources/resume-roast" className="lc-btn" style={{ marginTop: 12 }} onClick={() => track('lead_success_roast')}>Review my resume (30 sec)</a>
            </div>
            <button className="lc-back" style={{ display: 'block', margin: '12px auto 0' }} onClick={onClose}>Back to the website</button>
          </div>
        )}

        {step !== 3 && (
          <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="lc-wa" onClick={() => track('lead_whatsapp_click')}>
            Prefer to just message us? Chat on WhatsApp →
          </a>
        )}
      </div>
    </div>
  )
}

const CSS = `
  .lc-bg { position:fixed; inset:0; z-index:2000; background:rgba(18,18,18,0.55); backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px);
    display:flex; align-items:center; justify-content:center; padding:16px; animation:lc-fade .2s ease; }
  .lc { --ink:#121212; --ink2:#57534B; --line:#E6E0D3; --brand:#2B50E8; --brand-dark:#1D3AB5; --brand-soft:#DCE4FF; --mark:#BFD0FF; --green:#0F7A55; --green-soft:#DDF3E6;
    --display:var(--font-display), 'Bricolage Grotesque', system-ui, sans-serif; --body:var(--font-body), 'Instrument Sans', system-ui, sans-serif;
    position:relative; width:100%; max-width:460px; max-height:92vh; overflow-y:auto; background:#FBF8F1; color:var(--ink); border-radius:28px; padding:26px 24px 20px;
    font-family:var(--body); box-shadow:0 30px 80px -20px rgba(0,0,0,0.45); animation:lc-up .25s ease; }
  .lc *, .lc *::before, .lc *::after { box-sizing:border-box; }
  @keyframes lc-fade { from { opacity:0 } to { opacity:1 } }
  @keyframes lc-up { from { opacity:0; transform:translateY(24px) } to { opacity:1; transform:none } }
  @media (max-width:560px) {
    .lc-bg { align-items:flex-end; padding:0; }
    .lc { max-width:none; border-radius:24px 24px 0 0; max-height:94vh; padding:22px 18px calc(18px + env(safe-area-inset-bottom)); }
  }
  .wa-float { display:none !important; } /* the floating WhatsApp bubble would cover the form */
  .lc-x { position:absolute; top:14px; right:14px; width:34px; height:34px; border-radius:50%; border:none; background:rgba(18,18,18,0.06); font-size:20px; line-height:1; cursor:pointer; color:var(--ink); }
  .lc-people { display:flex; align-items:center; gap:0; margin-bottom:14px; padding-right:36px; font-size:13.5px; color:var(--ink2); }
  .lc-people img { width:40px; height:40px; border-radius:50%; object-fit:cover; object-position:center 20%; border:2.5px solid #FBF8F1; }
  .lc-people img + img { margin-left:-10px; }
  .lc-people span { margin-left:10px; line-height:1.35; }
  .lc-people b { color:var(--ink); }
  .lc-h { font-family:var(--display); font-weight:800; font-size:28px; line-height:1.02; letter-spacing:-0.04em; margin:0; }
  .lc-h span { background:linear-gradient(transparent 60%, var(--mark) 60%, var(--mark) 92%, transparent 92%); }
  .lc-progress { height:6px; border-radius:6px; background:var(--line); margin:16px 0 6px; overflow:hidden; }
  .lc-progress span { display:block; height:100%; background:var(--brand); border-radius:6px; transition:width .3s ease; }
  .lc-step { font-size:12px; font-weight:700; color:var(--ink2); margin-bottom:6px; }
  .lc-q { font-weight:700; font-size:15px; margin:14px 0 8px; }
  .lc-chips { display:flex; flex-wrap:wrap; gap:7px; }
  .lc-chip { padding:9px 14px; border-radius:100px; border:1.5px solid var(--line); background:#fff; font:inherit; font-size:14px; font-weight:600; color:var(--ink); cursor:pointer; transition:all .12s; }
  .lc-chip:hover { border-color:var(--ink); }
  .lc-chip.on { background:var(--brand); border-color:var(--brand); color:#fff; }
  .lc-proof { display:flex; gap:10px; align-items:center; margin-top:14px; padding:10px 12px; border-radius:14px; background:var(--green-soft); font-size:13.5px; line-height:1.4; animation:lc-up .2s ease; }
  .lc-proof img { width:40px; height:40px; border-radius:50%; object-fit:cover; object-position:center 25%; flex-shrink:0; }
  .lc-btn { display:flex; width:100%; justify-content:center; align-items:center; margin-top:16px; padding:15px; border-radius:100px; border:none; background:var(--brand); color:#fff !important;
    font:inherit; font-size:16px; font-weight:700; cursor:pointer; text-decoration:none; transition:background .15s; }
  .lc-btn:hover:not(:disabled) { background:var(--brand-dark); }
  .lc-btn:disabled { opacity:.6; cursor:wait; }
  .lc-gets { list-style:none; padding:0; margin:14px 0 0; display:flex; flex-direction:column; gap:6px; font-size:13.5px; color:var(--ink2); }
  .lc-gets li { position:relative; padding-left:22px; }
  .lc-gets li::before { content:''; position:absolute; left:3px; top:5px; width:10px; height:6px; border-left:2px solid var(--green); border-bottom:2px solid var(--green); transform:rotate(-45deg); }
  .lc-label { display:block; font-size:13.5px; font-weight:700; margin:14px 0 6px; }
  .lc-label span { font-weight:500; color:var(--ink2); }
  .lc-input { width:100%; padding:13px 16px; border-radius:14px; border:1.5px solid var(--line); background:#fff; font:inherit; font-size:16px; color:var(--ink); outline:none; }
  .lc-input:focus, .lc-phone:focus-within { border-color:var(--brand); box-shadow:0 0 0 3px var(--brand-soft); }
  .lc-phone { display:flex; align-items:center; border:1.5px solid var(--line); border-radius:14px; background:#fff; overflow:hidden; }
  .lc-phone span { padding:0 4px 0 16px; font-weight:700; color:var(--ink2); }
  .lc-phone input { flex:1; min-width:0; border:none; outline:none; padding:13px 16px 13px 6px; font:inherit; font-size:16px; background:transparent; color:var(--ink); }
  .lc-input.bad, .lc-phone.bad { border-color:#D93636; }
  .lc-err { font-size:13px; color:#B42318; margin-top:6px; }
  .lc-note { font-size:12.5px; color:var(--ink2); margin-top:6px; }
  .lc-risk { text-align:center; font-size:13px; color:var(--ink2); margin-top:10px; }
  .lc-back { background:none; border:none; font:inherit; font-size:13.5px; font-weight:600; color:var(--ink2); cursor:pointer; margin-top:8px; padding:4px 0; }
  .lc-back:hover { color:var(--ink); }
  .lc-wa { display:block; text-align:center; margin-top:14px; padding-top:14px; border-top:1px solid var(--line); font-size:13.5px; font-weight:700; color:#128C4B !important; text-decoration:none; }
  .lc-done { padding-top:8px; }
  .lc-done-icon { width:56px; height:56px; margin:4px auto 14px; border-radius:50%; background:var(--green-soft); color:var(--green); font-size:28px; font-weight:800; display:flex; align-items:center; justify-content:center; }
  .lc-next { margin:18px 0 0; padding-left:22px; display:flex; flex-direction:column; gap:8px; font-size:15px; line-height:1.45; }
  .lc-while { margin-top:18px; padding:16px; border-radius:16px; background:#fff; border:1px solid var(--line); font-size:14.5px; line-height:1.5; }
`
