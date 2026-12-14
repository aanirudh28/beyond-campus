'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AuthShell, Field } from '@/app/components/AuthShell'
import { Label } from '@/app/components/brand'

/* Landing spot for the reset-password email: /auth/callback signs the student in, then sends them here. */
export default function ResetPasswordPage() {
  const supabase = createClient()
  const router = useRouter()
  const [ready, setReady] = useState<'checking' | 'yes' | 'no'>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setReady(data.session ? 'yes' : 'no'))
  }, [supabase])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 6) { setError('Use at least 6 characters.'); return }
    if (password !== confirm) { setError("The two passwords don't match."); return }
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (error) { setError(error.message); return }
    try { localStorage.setItem('bc_last_auth', 'email') } catch {}
    setDone(true)
    setTimeout(() => router.push('/dashboard'), 1400)
  }

  return (
    <AuthShell
      topRight={<a href="/login">Back to login</a>}
      panelTitle="Waiting inside your account"
      panelItems={[
        { title: 'Your sessions', text: 'Book your 1:1s and see how many you have done so far.' },
        { title: 'Your applications', text: 'Every company, stage and note, exactly where you left them.' },
        { title: 'Interview prep kits', text: 'Got a call? Get a prep kit for that exact company and role.' },
      ]}
    >
      <Label>New password</Label>
      {ready === 'no' ? (
        <>
          <h1 className="au-h">This link has expired.</h1>
          <p className="au-sub">Reset links work once, on the device that asked for them. Ask for a fresh one and open it here.</p>
          <a href="/login" className="bc-btn bc-btn-primary bc-btn-lg">Get a new link</a>
        </>
      ) : done ? (
        <>
          <h1 className="au-h">Password saved.</h1>
          <p className="au-sub">Taking you to your dashboard…</p>
        </>
      ) : (
        <form onSubmit={save} noValidate>
          <h1 className="au-h">Pick a new password.</h1>
          <p className="au-sub">At least 6 characters. You&apos;ll stay logged in on this device.</p>
          <Field label="New password" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} autoFocus />
          <Field label="Type it again" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} />
          {error && <div className="au-err" role="alert">{error}</div>}
          <button type="submit" className="bc-btn bc-btn-primary bc-btn-lg au-submit" disabled={loading || ready === 'checking'}>
            {loading ? 'Saving…' : 'Save and continue'}
          </button>
        </form>
      )}
    </AuthShell>
  )
}
