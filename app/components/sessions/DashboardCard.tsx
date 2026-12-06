'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fmtWhen, SESSION_TYPES, typeInfo } from '@/lib/sessions-shared'
import { CurriculumGrid } from './ui'

type Progress = { member: false } | { member: true; done: string[]; next: { type: string | null; startsAt: string | null } | null }

/** Dashboard block for cohort members: the 8 curriculum 1:1s with ticks + next session. */
export default function SessionsDashboardCard() {
  const [p, setP] = useState<Progress | null>(null)

  useEffect(() => {
    let alive = true
    fetch('/api/sessions/progress', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(json => { if (alive && json) setP(json) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  if (!p || !p.member) return null
  const done = new Set(p.done)

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(79,124,255,0.10), rgba(123,97,255,0.08))',
      border: '1px solid rgba(123,140,255,0.35)', borderRadius: 24, padding: '24px 28px', marginBottom: 16,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'white', marginBottom: 4 }}>
            📅 Your 1:1 mentor sessions · <span style={{ color: '#B9C8FF' }}>{done.size}/{SESSION_TYPES.length} done</span>
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
            {p.next?.startsAt
              ? <>Next up: <b style={{ color: 'white' }}>{typeInfo(p.next.type).label}</b> on {fmtWhen(p.next.startsAt)} IST</>
              : 'One session per week of the curriculum. Book your next one.'}
          </div>
        </div>
        <Link href="/sessions" style={{
          padding: '10px 18px', borderRadius: 12, fontSize: 14, fontWeight: 700, color: 'white', textDecoration: 'none',
          background: 'linear-gradient(135deg,#4F7CFF,#7B61FF)', whiteSpace: 'nowrap',
        }}>{p.next ? 'View session →' : 'Book a slot →'}</Link>
      </div>
      <CurriculumGrid done={done} />
    </div>
  )
}
