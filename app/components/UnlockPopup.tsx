'use client'

import { useState, useEffect } from 'react'
import { getAttribution } from '@/lib/attribution'

export interface UnlockPopupProps {
  isOpen: boolean
  onClose: () => void
  onEmailUnlock: () => void
  resourceName: string
  localStorageKey: string
  showEmailOption: boolean
  emailAlreadySubmitted: boolean
}

export default function UnlockPopup({
  isOpen, onClose, onEmailUnlock, resourceName, localStorageKey, showEmailOption, emailAlreadySubmitted,
}: UnlockPopupProps) {
  const [email, setEmail]                   = useState('')
  const [submittingEmail, setSubmittingEmail] = useState(false)
  const [emailDone, setEmailDone]           = useState(false)
  const [payLoading, setPayLoading]         = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  useEffect(() => {
    if (typeof window === 'undefined' || (window as any).Razorpay) return
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.async = true
    document.head.appendChild(s)
  }, [])

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setSubmittingEmail(true)
    try {
      await fetch('/api/capture-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, resource: `${resourceName} - Email Unlock`, attribution: getAttribution() }),
      })
    } catch {}
    localStorage.setItem(`${localStorageKey}EmailUnlocked`, 'true')
    localStorage.setItem('userEmail', email)
    setEmailDone(true)
    setSubmittingEmail(false)
    onEmailUnlock()
  }

  const handleResourcePack = async () => {
    const buyerEmail = (email || localStorage.getItem('userEmail') || '').trim()
    setPayLoading(true)
    try {
      const res = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: 'resource_pack' }),
      })
      const { orderId, amount, key } = await res.json()
      const rzp = new (window as any).Razorpay({
        key,
        amount,
        currency: 'INR',
        order_id: orderId,
        name: 'Beyond Campus',
        description: 'Resource Pack: everything unlocked',
        prefill: { email: buyerEmail },
        theme: { color: '#2B50E8' },
        handler: async (response: any) => {
          try {
            await fetch('/api/save-resource-purchase', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: buyerEmail, paymentId: response.razorpay_payment_id }),
            })
          } catch {}
          localStorage.setItem('resourcePackUnlocked', 'true')
          if (buyerEmail) localStorage.setItem('userEmail', buyerEmail)
          onClose()
          window.location.reload()
        },
      })
      rzp.open()
    } catch (err) {
      console.error('Payment error:', err)
    }
    setPayLoading(false)
  }

  if (!isOpen) return null

  const showEmailSection = showEmailOption && !emailAlreadySubmitted && !emailDone

  return (
    <>
      <style>{`
        @keyframes popupIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        .unlock-popup-card { animation: popupIn 0.25s ease forwards; }
        @media(max-width:640px){
          .unlock-popup-outer { align-items:flex-end !important; padding:0 !important; }
          .unlock-popup-card { border-radius:28px 28px 0 0 !important; max-width:100% !important; width:100% !important; }
        }
      `}</style>

      <div
        className="unlock-popup-outer"
        onClick={e => { if (e.target === e.currentTarget) onClose() }}
        style={{ position:'fixed', inset:0, zIndex:1000, background:'rgba(18,18,18,0.5)', backdropFilter:'blur(6px)', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}
      >
        <div
          className="unlock-popup-card"
          style={{ background:'#FFFFFF', border:'1px solid var(--line)', borderRadius:28, overflow:'hidden', width:'90%', maxWidth:540, maxHeight:'90vh', overflowY:'auto', position:'relative' }}
        >
          {/* Top section */}
          <div style={{ background:'linear-gradient(135deg,var(--brand-soft),var(--lilac))', padding:'28px 32px 24px', position:'relative' }}>
            <button onClick={onClose} style={{ position:'absolute', top:18, right:18, background:'none', border:'none', color:'#8A8478', fontSize:22, cursor:'pointer', lineHeight:1, padding:6 }}>×</button>
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:2, color:'#8A8478', textTransform:'uppercase', marginBottom:10 }}>BEYOND CAMPUS RESOURCES</div>
            <h2 style={{ fontFamily:'var(--display)', fontSize:28, fontWeight:800, color:'#121212', letterSpacing:'-0.035em', lineHeight:1.1, marginBottom:8 }}>
              Unlock the full {resourceName}
            </h2>
            <p style={{ fontSize:14, color:'#57534B', lineHeight:1.65, margin:0 }}>
              Join 700+ students who've used these resources to land internships off-campus.
            </p>
          </div>

          {/* Email section */}
          {showEmailSection && (
            <div style={{ padding:'20px 32px', borderBottom:'1px solid var(--line)' }}>
              <div style={{ fontSize:10, fontWeight:700, letterSpacing:2, color:'#8A8478', textTransform:'uppercase', marginBottom:12 }}>Step 1 · More, free, with your email</div>
              <form onSubmit={handleEmailSubmit} style={{ display:'flex', gap:10 }}>
                <input
                  type="email"
                  required
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{ flex:1, padding:'10px 16px', borderRadius:100, border:'1.5px solid var(--line)', background:'#fff', color:'#121212', fontSize:14, fontFamily:"var(--body)", outline:'none', minWidth:0 }}
                />
                <button
                  type="submit"
                  disabled={submittingEmail}
                  style={{ padding:'10px 18px', borderRadius:100, border:'none', background:'#2B50E8', color:'#fff', fontWeight:700, fontSize:14, cursor:submittingEmail?'wait':'pointer', fontFamily:"var(--body)", whiteSpace:'nowrap', flexShrink:0 }}
                >
                  {submittingEmail ? '...' : 'Unlock Free →'}
                </button>
              </form>
              <div style={{ fontSize:12, color:'#8A8478', marginTop:8 }}>✓ Instant access · No spam · Unsubscribe anytime</div>
            </div>
          )}

          {emailDone && (
            <div style={{ padding:'14px 32px', borderBottom:'1px solid var(--line)', background:'#DDF3E6' }}>
              <div style={{ fontSize:14, color:'#0F7A55', fontWeight:600 }}>✅ Unlocked! Scroll down, your new {resourceName} are waiting.</div>
            </div>
          )}

          {/* Divider */}
          <div style={{ display:'flex', alignItems:'center', gap:12, padding:'16px 32px' }}>
            <div style={{ flex:1, height:1, background:'#F4EFE4' }} />
            <span style={{ fontSize:10, fontWeight:700, letterSpacing:2, color:'#8A8478', textTransform:'uppercase', whiteSpace:'nowrap' }}>
              {showEmailSection ? 'WANT EVERYTHING? CHOOSE A PLAN BELOW' : 'UNLOCK FULL ACCESS'}
            </span>
            <div style={{ flex:1, height:1, background:'#F4EFE4' }} />
          </div>

          {/* Pricing cards */}
          <div style={{ padding:'0 32px 28px', display:'flex', flexDirection:'column', gap:12 }}>

            {/* Card 1: Resource Pack ₹299 */}
            <div style={{ background:'linear-gradient(135deg,var(--brand-soft),var(--lilac))', border:'1.5px solid #A9BCFF', borderRadius:16, padding:20, position:'relative' }}>
              <div style={{ position:'absolute', top:14, right:14, background:'#DCE4FF', border:'1px solid #A9BCFF', borderRadius:100, padding:'2px 10px', fontSize:10, fontWeight:700, color:'#2B50E8', letterSpacing:1 }}>BEST VALUE</div>
              <div style={{ display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontSize:16, fontWeight:700, color:'#121212', marginBottom:6 }}>Resource Pack</div>
                  <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:10 }}>
                    <span style={{ fontSize:22, fontWeight:800, color:'#2B50E8' }}>₹299</span>
                    <span style={{ fontSize:14, color:'#8A8478', textDecoration:'line-through' }}>₹999</span>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                    {['All 100 cold email templates: 50 for internships, 50 for jobs','All 20 LinkedIn DM scripts','Personalised company target list, built around your profile','Resume guide + template','Off-campus playbook','Job Tracker Pro: unlimited AI + analytics'].map(item => (
                      <div key={item} style={{ fontSize:12, color:'#57534B', display:'flex', alignItems:'center', gap:6 }}>
                        <span style={{ color:'#2B50E8', fontWeight:700, flexShrink:0 }}>✓</span> {item}
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  onClick={handleResourcePack}
                  disabled={payLoading}
                  style={{ padding:'14px 22px', borderRadius:100, background:'#2B50E8', color:'white', fontWeight:700, fontSize:14, border:'none', cursor:payLoading?'wait':'pointer', fontFamily:"var(--body)", boxShadow:'0 4px 16px rgba(18,18,18,0.1)', whiteSpace:'nowrap', flexShrink:0 }}
                >
                  {payLoading ? '...' : 'Unlock All →\n₹299'}
                </button>
              </div>
            </div>

            {/* Card 2: Summer ₹699 */}
            <div style={{ background:'linear-gradient(135deg,#FEF3C7,var(--peach))', border:'1px solid #F5C66B', borderRadius:16, padding:'16px 20px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontSize:15, fontWeight:700, color:'#121212', marginBottom:4 }}>Summer Internship Program</div>
                  <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:8 }}>
                    <span style={{ fontSize:14, fontWeight:700, color:'#B45309' }}>4 weeks · live · small batch</span>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
                    {['Everything in Resource Pack','4-week live program + mentor','Community + warm introductions'].map(item => (
                      <div key={item} style={{ fontSize:12, color:'#57534B', display:'flex', alignItems:'center', gap:6 }}>
                        <span style={{ color:'#B45309', flexShrink:0 }}>✓</span> {item}
                      </div>
                    ))}
                  </div>
                </div>
                <a href="/summer" style={{ display:'block', padding:'12px 20px', borderRadius:12, background:'#121212', color:'white', fontWeight:700, fontSize:14, textDecoration:'none', flexShrink:0, whiteSpace:'nowrap' }}>
                  Join Summer →
                </a>
              </div>
            </div>

            {/* Card 3: Placement Cohort */}
            <div style={{ background:'#F4EFE4', border:'1px solid var(--line)', borderRadius:16, padding:'16px 20px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontSize:15, fontWeight:700, color:'#121212', marginBottom:4 }}>8-Week Job Placement Cohort</div>
                  <div style={{ display:'flex', alignItems:'baseline', gap:8, marginBottom:8 }}>
                    <span style={{ fontSize:14, fontWeight:700, color:'#121212' }}>8 weeks · live · until placed</span>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
                    {['Everything in Resource Pack','8-week live program + mentor','Full-time job placement focus'].map(item => (
                      <div key={item} style={{ fontSize:12, color:'#57534B', display:'flex', alignItems:'center', gap:6 }}>
                        <span style={{ color:'#8A8478', flexShrink:0 }}>✓</span> {item}
                      </div>
                    ))}
                  </div>
                </div>
                <a href="/cohort" style={{ display:'block', padding:'12px 20px', borderRadius:12, border:'1.5px solid var(--line)', color:'#121212', fontWeight:700, fontSize:14, textDecoration:'none', flexShrink:0, whiteSpace:'nowrap' }}>
                  Join Cohort →
                </a>
              </div>
            </div>
          </div>

          {/* Bottom */}
          <div style={{ padding:'0 32px 24px', textAlign:'center' }}>
            <span style={{ fontSize:12, color:'#8A8478' }}>🔒 Payments secured by Razorpay</span>
          </div>
        </div>
      </div>
    </>
  )
}
