'use client'

import { useState, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import OAuthButtons from '@/app/components/tracker/OAuthButtons'
import { AuthShell, Field, OrDivider, useLastAuth } from '@/app/components/AuthShell'
import { Label } from '@/app/components/brand'

/*
  Login. The person already decided to come back, so the job is: get them in fast and never
  lose them to a dead end. Google/LinkedIn first (one tap), "last used" tag so they pick the
  method they signed up with, plain-English errors that say what to do next, and a working
  "forgot password" path. The side panel reminds them what is waiting inside.
*/

// Supabase error text -> what the student should do about it.
function friendly(msg: string) {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return "That email and password don't match. If you signed up with Google or LinkedIn, use that button above. Otherwise, reset your password."
  if (m.includes('email not confirmed')) return 'Please confirm your email first. Open the link we sent when you signed up (check spam too).'
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries in a short time. Wait a minute and try again.'
  return msg
}

function LoginForm() {
  const searchParams = useSearchParams()
  const next = searchParams.get('next') || '/dashboard'
  const safeNext = next.startsWith('/') ? next : '/dashboard'
  const forTracker = safeNext.startsWith('/tracker')

  const [mode, setMode] = useState<'login' | 'forgot' | 'sent'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(searchParams.get('error') || '')
  const lastUsed = useLastAuth()
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!email || !password) { setError('Enter your email and password.'); return }
    setLoading(true)
    setError('')
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      setError(friendly(error.message))
      setLoading(false)
      return
    }
    try { localStorage.setItem('bc_last_auth', 'email') } catch {}
    if (forTracker && data.user) {
      await supabase.from('tracker_profiles').upsert(
        { user_id: data.user.id, email: data.user.email, name: data.user.user_metadata?.name || null },
        { onConflict: 'user_id', ignoreDuplicates: true }
      )
    }
    router.push(safeNext)
  }

  const handleReset = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!email.includes('@')) { setError('Enter the email you signed up with.'); return }
    setLoading(true)
    setError('')
    // The callback signs them in, then sends them to the page where they pick a new password.
    document.cookie = `oauth_next=${encodeURIComponent('/reset-password')}; path=/; max-age=3600; SameSite=Lax`
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback` })
    setLoading(false)
    if (error) { setError(friendly(error.message)); return }
    setMode('sent')
  }

  const signupHref = `/signup${safeNext !== '/dashboard' ? `?next=${encodeURIComponent(safeNext)}` : ''}`

  return (
    <AuthShell
      topRight={<>New here? <a href={signupHref}>Create an account</a></>}
      panelTitle="Waiting inside your account"
      panelItems={forTracker ? [
        { title: 'Your applications', text: 'Every company, stage and note, exactly where you left them.' },
        { title: 'Follow-ups due', text: 'Reminders for the people who have gone quiet, so no lead goes cold.' },
        { title: 'Fresh jobs', text: 'New fresher roles from company career pages, checked by us.' },
      ] : [
        { title: 'Your sessions', text: 'Book your 1:1s and see how many you have done so far.' },
        { title: 'This week’s action items', text: 'What your mentor asked you to do, ready to tick off.' },
        { title: 'Interview prep kits', text: 'Got a call? Get a prep kit for that exact company and role.' },
      ]}
    >
      {mode === 'sent' ? (
        <div>
          <Label>Check your inbox</Label>
          <h1 className="au-h">Reset link sent.</h1>
          <p className="au-sub">
            We sent a link to <strong style={{ color: 'var(--ink)' }}>{email}</strong>. Open it on this device and
            you can set a new password. It can take a minute, and it sometimes lands in spam.
          </p>
          <button className="bc-btn bc-btn-outline" onClick={() => { setMode('login'); setError('') }}>Back to login</button>
        </div>
      ) : mode === 'forgot' ? (
        <form onSubmit={handleReset} noValidate>
          <Label>Forgot password</Label>
          <h1 className="au-h">Let&apos;s get you back in.</h1>
          <p className="au-sub">Enter the email you signed up with. We&apos;ll send a link to set a new password.</p>
          <Field label="Email" type="email" autoComplete="email" placeholder="you@gmail.com" value={email} onChange={e => setEmail(e.target.value)} autoFocus />
          {error && <div className="au-err" role="alert">{error}</div>}
          <button type="submit" className="bc-btn bc-btn-primary bc-btn-lg au-submit" disabled={loading}>
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
          <p className="bc-fine">
            Remembered it? <button type="button" className="bc-textlink" onClick={() => { setMode('login'); setError('') }}>Back to login</button>
          </p>
        </form>
      ) : (
        <form onSubmit={handleLogin} noValidate>
          <Label>{forTracker ? 'Job tracker' : 'Student dashboard'}</Label>
          <h1 className="au-h">Welcome back.</h1>
          <p className="au-sub">
            {forTracker
              ? 'Log in to pick up your job hunt where you left it.'
              : 'Log in to see your sessions, action items and prep kits.'}
          </p>

          <OAuthButtons next={safeNext} variant="light" lastUsed={lastUsed} />
          <OrDivider />

          <Field label="Email" type="email" autoComplete="email" placeholder="you@gmail.com" value={email} onChange={e => setEmail(e.target.value)} />
          <Field
            label="Password"
            aside={<button type="button" className="bc-textlink" style={{ fontSize: 13.5 }} onClick={() => { setMode('forgot'); setError('') }}>Forgot password?</button>}
            type={showPw ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--ink2)', margin: '-4px 0 16px', cursor: 'pointer' }}>
            <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} /> Show password
          </label>

          {error && <div className="au-err" role="alert">{error}</div>}

          <button type="submit" className="bc-btn bc-btn-primary bc-btn-lg au-submit" disabled={loading}>
            {loading ? 'Logging in…' : 'Log in'}
          </button>
          {lastUsed === 'email' && <p className="bc-fine">You last logged in with email and password.</p>}
        </form>
      )}
    </AuthShell>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
