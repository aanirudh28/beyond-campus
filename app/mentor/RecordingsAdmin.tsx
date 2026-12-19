'use client'

import { useState } from 'react'
import { Empty } from '@/app/components/sessions/ui'
import { cohortKey, sortRecordings } from '@/lib/recordings'
import type { TeamData, Post, Flash } from './StudentsTab'

/** Founders: add / remove group-session recordings per cohort. Members see them on their dashboard. */
export default function RecordingsAdmin({ team, post, busy, flash, reload }: { team: TeamData; post: Post; busy: boolean; flash: Flash; reload: () => void }) {
  const cohorts = [...new Set(team.members.map(m => m.cohort).filter((c): c is string => !!c))].sort()
  const [cohort, setCohort] = useState(cohorts[cohorts.length - 1] || '')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [date, setDate] = useState('')

  const recs = team.recordings || []
  const byCohort = [...new Set(recs.map(r => r.cohort))].sort().map(c => ({ cohort: c, list: sortRecordings(recs.filter(r => r.cohort === c)) }))
  const memberCount = (c: string) => team.members.filter(m => cohortKey(m.cohort) === cohortKey(c)).length

  const save = async () => {
    if (await post('/api/mentor/team', { action: 'save_recording', cohort, title, url, recordedOn: date })) {
      flash(`Added. ${memberCount(cohort)} ${cohort} member${memberCount(cohort) === 1 ? '' : 's'} can watch it on their dashboard.`)
      setTitle(''); setUrl(''); setDate(''); reload()
    }
  }

  const remove = async (id: string, t: string) => {
    if (!confirm(`Remove "${t}" from the dashboard? Students will no longer see it.`)) return
    if (await post('/api/mentor/team', { action: 'delete_recording', id })) { flash('Recording removed.'); reload() }
  }

  return (
    <section>
      <h2 className="ss-h2">Session recordings ({recs.length})</h2>
      {team.recordingsReady === false && (
        <div className="ss-card" style={{ marginBottom: 12, borderColor: 'rgba(252,211,77,0.5)' }}>
          <div style={{ fontSize: 14, color: '#fcd34d' }}>One-time setup: run <code>supabase/cohort-recordings.sql</code> in the Supabase SQL editor, then refresh.</div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
        {byCohort.map(g => (
          <div key={g.cohort} className="ss-card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>{g.cohort} <span className="ss-muted" style={{ fontSize: 12.5, fontWeight: 500 }}>· visible to {memberCount(g.cohort)} member{memberCount(g.cohort) === 1 ? '' : 's'}</span></div>
            {g.list.map((r, i) => (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderTop: i ? '1px solid rgba(255,255,255,0.08)' : undefined, flexWrap: 'wrap' }}>
                <span className="ss-muted" style={{ fontSize: 12.5, width: 24 }}>{i + 1}.</span>
                <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ flex: '1 1 200px', fontSize: 14, color: '#fff' }}>{r.title} ↗</a>
                {r.recorded_on && <span className="ss-muted" style={{ fontSize: 12.5 }}>{r.recorded_on}</span>}
                <button className="ss-btn ss-btn-danger ss-btn-sm" disabled={busy} onClick={() => remove(r.id, r.title)}>Remove</button>
              </div>
            ))}
          </div>
        ))}
        {!recs.length && team.recordingsReady !== false && <Empty>No recordings yet. Add the first one below.</Empty>}
      </div>

      <div className="ss-card">
        <div style={{ fontWeight: 700, marginBottom: 14 }}>Add a recording</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 14 }}>
          <div>
            <label className="ss-label">Cohort *</label>
            <input className="ss-input" list="rec-cohorts" value={cohort} onChange={e => setCohort(e.target.value)} placeholder="Cohort 4" />
            <datalist id="rec-cohorts">{cohorts.map(c => <option key={c} value={c} />)}</datalist>
          </div>
          <div>
            <label className="ss-label">Session title *</label>
            <input className="ss-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Resume: Fundamentals" />
          </div>
          <div>
            <label className="ss-label">Video link *</label>
            <input className="ss-input" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.loom.com/share/…" />
          </div>
          <div>
            <label className="ss-label">Session date</label>
            <input className="ss-input" type="date" value={date} onChange={e => setDate(e.target.value)} style={{ colorScheme: 'dark' }} />
          </div>
        </div>
        <button className="ss-btn" disabled={busy || !cohort.trim() || !title.trim() || !url.trim()} onClick={save}>Add recording</button>
        <p className="ss-muted" style={{ fontSize: 12, margin: '12px 0 0', lineHeight: 1.6 }}>
          Shows on the dashboard of every member whose cohort label matches (case and spaces don&apos;t matter). Loom links play right inside the dashboard; YouTube or Drive links open in a new tab.
          {cohort.trim() && !memberCount(cohort) && <><br /><span style={{ color: '#fcd34d' }}>No members are labelled &ldquo;{cohort.trim()}&rdquo; yet, so nobody will see this until they are.</span></>}
        </p>
      </div>
    </section>
  )
}
