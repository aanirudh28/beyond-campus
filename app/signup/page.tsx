'use client'

import { useState, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import OAuthButtons from '@/app/components/tracker/OAuthButtons'
import { AuthShell, Field, OrDivider, useLastAuth } from '@/app/components/AuthShell'
import { Label } from '@/app/components/brand'

/*
  Signup. Lowest possible effort to start: Google/LinkedIn first (one tap, no password to
  remember), then a 3-field form. The panel spells out exactly what is free so nobody wonders
  about a paywall, and the confirmation state tells them what to do next, with a resend.
*/

function SignupForm() {
  const searchParams = useSearchParams()
  const nextParam = searchParams.get('next') || '/tracker'
  const next = nextParam.startsWith('/') ? nextParam : '/tracker'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [resent, setResent] = useState(false)
  const lastUsed = useLastAuth()
  const router = useRouter()
  const supabase = createClient()

  const handleSignup = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!name.trim() || !email.trim() || !password) { setError('Fill in your name, email and a password.'); return }
    if (password.length < 6) { setError('Use at least 6 characters for your password.'); return }
    setLoading(true)
    setError('')

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() } },
    })

    if (error) {
      setError(error.message.toLowerCase().includes('already registered')
        ? 'You already have an account with this email. Log in instead, or use Google if that is how you signed up.'
        : error.message)
      setLoading(false)
      return
    }
    try { localStorage.setItem('bc_last_auth', 'email') } catch {}

    if (data.session) {
      await supabase.from('tracker_profiles').upsert(
        { user_id: data.session.user.id, email: email.trim(), name: name.trim() },
        { onConflict: 'user_id', ignoreDuplicates: true }
      )
      router.push(next)
    } else {
      // email confirmation is enabled on the project
      setNeedsConfirmation(true)
      setLoading(false)
    }
  }

  const resend = async () => {
    await supabase.auth.resend({ type: 'signup', email: email.trim() })
    setResent(true)
  }

  const loginHref = `/login?next=${encodeURIComponent(next)}`

  return (
    <AuthShell
      topRight={<>Have an account? <a href={loginHref}>Log in</a></>}
      panelTitle="Free with your account"
      panelItems={[
        { title: 'Unlimited applications', text: 'Track every company on one board, from applied to offer.' },
        { title: 'Follow-up reminders', text: 'Know who to nudge and when, so no conversation goes cold.' },
        { title: '5 AI cold emails a month', text: 'Written for the person and role, ready to edit and send.' },
        { title: 'Curated fresher jobs', text: 'Off-campus roles for non-tech grads, checked before they go up.' },
      ]}
    >
      {needsConfirmation ? (
        <div>
          <Label>One last step</Label>
          <h1 className="au-h">Check your inbox.</h1>
          <p className="au-sub">
            We sent a confirmation link to <strong style={{ color: 'var(--ink)' }}>{email}</strong>. Click it and
            you&apos;re in. It can take a minute, and it sometimes lands in spam or Promotions.
          </p>
          {resent
            ? <div className="au-ok">Sent again. Give it a minute.</div>
            : <p className="bc-fine">Nothing yet? <button className="bc-textlink" onClick={resend}>Send it again</button></p>}
        </div>
      ) : (
        <form onSubmit={handleSignup} noValidate>
          <Label>Free account</Label>
          <h1 className="au-h">Run your job hunt <span className="bc-mark">in one place.</span></h1>
          <p className="au-sub">Takes 30 seconds with Google. Free, and it stays free for tracking applications.</p>

          <OAuthButtons next={next} variant="light" lastUsed={lastUsed} />
          <OrDivider text="or sign up with email" />

          <Field label="Your name" type="text" autoComplete="name" placeholder="First and last name" value={name} onChange={e => setName(e.target.value)} />
          <Field label="Email" type="email" autoComplete="email" placeholder="you@gmail.com" value={email} onChange={e => setEmail(e.target.value)} />
          <Field label="Password" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} />

          {error && <div className="au-err" role="alert">{error}</div>}

          <button type="submit" className="bc-btn bc-btn-primary bc-btn-lg au-submit" disabled={loading}>
            {loading ? 'Creating your account…' : 'Create free account'}
          </button>
          <div className="au-trust"><span>No card needed</span><span>We never post for you</span><span>Your data stays private</span></div>
        </form>
      )}
    </AuthShell>
  )
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  )
}
