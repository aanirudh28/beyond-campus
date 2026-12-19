'use client'

import { useState } from 'react'
import { Empty } from '@/app/components/sessions/ui'
import { createClient } from '@/lib/supabase/client'
import { cohortKey, fileLabel, sortRecordings } from '@/lib/recordings'
import type { TeamData, Post, Flash } from './StudentsTab'

/** Founders: add / remove group-session recordings per cohort. Members see them on their dashboard. */
export default function RecordingsAdmin({ team, post, busy, flash, reload }: { team: TeamData; post: Post; busy: boolean; flash: Flash; reload: () => void }) {
  const cohorts = [...new Set(team.members.map(m => m.cohort).filter((c): c is string => !!c))].sort()
  const [cohort, setCohort] = useState(cohorts[cohorts.length - 1] || '')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [date, setDate] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState<string | null>(null) // recording id being uploaded to

  const recs = team.recordings || []
  const byCohort = [...new Set(recs.map(r => r.cohort))].sort().map(c => ({ cohort: c, list: sortRecordings(recs.filter(r => r.cohort === c)) }))
  const memberCount = (c: string) => team.members.filter(m => cohortKey(m.cohort) === cohortKey(c)).length

  /** Upload files straight to private storage with a one-time token from the server. Returns how many worked. */
  const uploadFiles = async (recordingId: string, list: File[]) => {
    if (!list.length) return 0
    const tooBig = list.filter(f => f.size > 50 * 1024 * 1024)
    if (tooBig.length) flash(`${tooBig.map(f => f.name).join(', ')} is over 50 MB and was skipped.`, 'err')
    setUploading(recordingId)
    const supabase = createClient()
    let ok = 0
    for (const f of list.filter(x => x.size <= 50 * 1024 * 1024)) {
      const res = await post('/api/mentor/team', { action: 'material_upload_url', recordingId, fileName: f.name })
      if (!res) continue
      const { error } = await supabase.storage.from(String(res.bucket)).uploadToSignedUrl(String(res.path), String(res.token), f, { contentType: f.type || 'application/octet-stream' })
      if (error) flash(`Upload failed for ${f.name}. Try again.`, 'err')
      else ok++
    }
    setUploading(null)
    return ok
  }

  const save = async () => {
    const res = await post('/api/mentor/team', { action: 'save_recording', cohort, title, url, recordedOn: date })
    if (res) {
      const up = res.id ? await uploadFiles(String(res.id), files) : 0
      flash(`Added${up ? ` with ${up} file${up === 1 ? '' : 's'}` : ''}. ${memberCount(cohort)} ${cohort} member${memberCount(cohort) === 1 ? '' : 's'} can see it on their dashboard.`)
      setTitle(''); setUrl(''); setDate(''); setFiles([]); reload()
    }
  }

  const attach = async (recordingId: string, list: FileList | null) => {
    const n = await uploadFiles(recordingId, Array.from(list || []))
    if (n) { flash(`${n} file${n === 1 ? '' : 's'} attached.`); reload() }
  }

  const removeFile = async (path: string, name: string) => {
    if (!confirm(`Remove ${name}? Students will no longer see it.`)) return
    if (await post('/api/mentor/team', { action: 'delete_material', path })) { flash('File removed.'); reload() }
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
              <div key={r.id} style={{ padding: '8px 0', borderTop: i ? '1px solid rgba(255,255,255,0.08)' : undefined }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="ss-muted" style={{ fontSize: 12.5, width: 24 }}>{i + 1}.</span>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ flex: '1 1 200px', fontSize: 14, color: '#fff' }}>{r.title} ↗</a>
                  {r.recorded_on && <span className="ss-muted" style={{ fontSize: 12.5 }}>{r.recorded_on}</span>}
                  <label className="ss-btn ss-btn-ghost ss-btn-sm" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                    {uploading === r.id ? 'Uploading…' : '+ Attach PDF'}
                    <input type="file" multiple hidden disabled={!!uploading} accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                      onChange={e => { attach(r.id, e.target.files); e.target.value = '' }} />
                  </label>
                  <button className="ss-btn ss-btn-danger ss-btn-sm" disabled={busy} onClick={() => remove(r.id, r.title)}>Remove</button>
                </div>
                {(r.materials || []).length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0 0 34px' }}>
                    {(r.materials || []).map(m => (
                      <span key={m.path} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, padding: '4px 6px 4px 10px', borderRadius: 100, background: 'rgba(255,255,255,0.07)' }}>
                        <a href={m.url} target="_blank" rel="noopener noreferrer" style={{ color: '#fff' }}>📄 {fileLabel(m.name).title}</a>
                        <button aria-label={`Remove ${m.name}`} disabled={busy} onClick={() => removeFile(m.path, m.name)}
                          style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontSize: 15, lineHeight: 1 }}>×</button>
                      </span>
                    ))}
                  </div>
                )}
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
        <div style={{ marginBottom: 14 }}>
          <label className="ss-label">Session PDFs / slides (optional, up to 50 MB each)</label>
          <input type="file" multiple accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg" className="ss-input"
            onChange={e => setFiles(Array.from(e.target.files || []))} />
          {files.length > 0 && <div className="ss-muted" style={{ fontSize: 12.5, marginTop: 6 }}>{files.length} file{files.length === 1 ? '' : 's'} will be attached: {files.map(f => f.name).join(', ')}</div>}
        </div>
        <button className="ss-btn" disabled={busy || !!uploading || !cohort.trim() || !title.trim() || !url.trim()} onClick={save}>{uploading ? 'Uploading files…' : 'Add recording'}</button>
        <p className="ss-muted" style={{ fontSize: 12, margin: '12px 0 0', lineHeight: 1.6 }}>
          Shows on the dashboard of every member whose cohort label matches (case and spaces don&apos;t matter). Loom links play right inside the dashboard; YouTube or Drive links open in a new tab. Attached files are private: only that cohort&apos;s students can open them.
          {cohort.trim() && !memberCount(cohort) && <><br /><span style={{ color: '#fcd34d' }}>No members are labelled &ldquo;{cohort.trim()}&rdquo; yet, so nobody will see this until they are.</span></>}
        </p>
      </div>
    </section>
  )
}
