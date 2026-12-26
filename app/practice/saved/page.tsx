'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { COLORS, AptiStyles, MiniMd, PrimaryBtn } from '@/app/components/apti/ui'
import AptiNav from '@/app/components/apti/Nav'
import { startSession } from '@/app/components/apti/practice'

interface Saved { id: string; stem: string; title: string | null; skill: string }

export default function SavedPage() {
  const [items, setItems] = useState<Saved[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    fetch('/api/apti/flag')
      .then((r) => {
        if (r.status === 401) { router.push('/login?next=/practice/saved'); return null }
        if (!r.ok) throw new Error('load failed')
        return r.json()
      })
      .then((d: { questions: Saved[] } | null) => { if (d && !cancelled) setItems(d.questions) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const practise = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    const r = await startSession({ kind: 'saved' })
    if ('setId' in r) { router.push(`/practice/set/${r.setId}`); return }
    setError(r.error)
    setBusy(false)
  }

  const remove = async (id: string) => {
    const before = items
    setItems((x) => x?.filter((q) => q.id !== id) ?? null)
    const res = await fetch('/api/apti/flag', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: id, action: 'unsave' }),
    }).catch(() => null)
    if (!res?.ok) { setItems(before); setError('Could not remove that question. Try again.') }
  }

  return (
    <main style={{ minHeight: '100vh' }}>
      <AptiStyles />
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 20px 130px' }}>
        <h1 style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 'clamp(34px, 6vw, 46px)', lineHeight: 1.05, marginBottom: 10 }}>Saved questions</h1>
        {failed && <p style={{ color: COLORS.muted, padding: '30px 0' }}>We could not load your saved questions. Refresh the page to try again.</p>}
        {!items && !failed && <p role="status" style={{ color: COLORS.muted, padding: '30px 0' }}>Loading…</p>}
        {error && <p role="alert" style={{ color: COLORS.wrong, margin: '10px 0' }}>{error}</p>}
        {items?.length === 0 && (
          <p style={{ color: COLORS.muted, fontSize: 16.5, lineHeight: 1.6 }}>
            Tap <strong style={{ color: COLORS.muted }}>Save</strong> on any question while you practise, and it will wait for you here.{' '}
            <Link href="/practice/map" style={{ color: COLORS.blue, fontWeight: 700 }}>Pick a topic →</Link>
          </p>
        )}
        {items && items.length > 0 && (
          <>
            <PrimaryBtn onClick={practise} disabled={busy} style={{ width: 'auto', margin: '10px 0 22px' }}>
              Practise {Math.min(10, items.length)} saved question{items.length === 1 ? '' : 's'} →
            </PrimaryBtn>
            {items.map((q) => (
              <article key={q.id} style={{ borderTop: `1px solid ${COLORS.hair}`, padding: '16px 0', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 14 }}>
                <div>
                  <p style={{ fontSize: 14, color: COLORS.muted, marginBottom: 4 }}>{q.skill}{q.title && `, ${q.title}`}</p>
                  <p style={{ fontSize: 16, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}><MiniMd text={q.stem} /></p>
                </div>
                <button onClick={() => remove(q.id)} style={{ background: 'none', border: 'none', font: 'inherit', fontSize: 14.5, fontWeight: 600, color: COLORS.muted, cursor: 'pointer', alignSelf: 'start', padding: 8 }}>Remove</button>
              </article>
            ))}
          </>
        )}
      </div>
      <AptiNav active="saved" />
    </main>
  )
}
