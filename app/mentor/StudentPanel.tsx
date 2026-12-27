'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { cvEmbedUrl } from '@/lib/cv-embed'
import { NoteSaver, type SendResult } from '@/lib/note-saver'
import { fmtDateLabel, fmtDay, fmtWhen, istDate, NOTE_MAX, type StudentCv, type StudentFile } from '@/lib/sessions-shared'
import { Avatar } from '@/app/components/sessions/ui'

export type StudentRef = { email: string; name: string }
/** Open a student's CV and notes. Pass the list they came from to get previous / next. */
export type OpenStudent = (s: StudentRef, list?: StudentRef[]) => void

const API = '/api/mentor/student'

// Notes being edited, by student. Kept outside the panel so a save in progress
// (or one waiting to retry) survives closing it.
const savers = new Map<string, NoteSaver>()

async function sendNote(email: string, body: string, rev: number): Promise<SendResult> {
  const payload = JSON.stringify({ email, body, rev })
  const res = await fetch(API, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload,
    // lets the save finish even if the tab is closed (browsers cap this at 64 KB)
    keepalive: new Blob([payload]).size < 60_000,
  })
  const json = await res.json().catch(() => ({}))
  if (res.status === 409 && json.conflict) return { kind: 'conflict', rev: json.rev, body: json.body }
  if (!res.ok || typeof json.rev !== 'number') return { kind: 'error', message: json.error || 'Could not save.' }
  return { kind: 'saved', rev: json.rev }
}

async function loadStudent(email: string): Promise<{ file: StudentFile; saver: NoteSaver | null } | { error: string }> {
  try {
    await savers.get(email)?.flush() // never read back a version older than what was just typed
    const res = await fetch(`${API}?email=${encodeURIComponent(email)}`, { cache: 'no-store' })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) return { error: json.error || 'Could not load this student.' }
    const file = json as StudentFile
    if (!file.note || file.notes !== 'ok') return { file, saver: null }
    const existing = savers.get(email)
    if (existing && !existing.settled) return { file, saver: existing }
    const saver = new NoteSaver(file.note, (body, rev) => sendNote(email, body, rev))
    savers.set(email, saver)
    return { file, saver }
  } catch {
    return { error: 'No connection. Check your internet and try again.' }
  }
}

export default function StudentPanel({ student, list, onOpen, onClose }: {
  student: StudentRef; list: StudentRef[]; onOpen: OpenStudent; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [pane, setPane] = useState<'cv' | 'notes'>('cv') // phones show one at a time

  useEffect(() => {
    const d = dialog.current
    d?.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow; d?.close() }
  }, [])

  const at = list.findIndex(s => s.email === student.email)
  const prev = at > 0 ? list[at - 1] : null
  const next = at >= 0 && at < list.length - 1 ? list[at + 1] : null

  return (
    <dialog ref={dialog} className="sp" aria-label={`CV and notes for ${student.name}`}
      onCancel={e => { e.preventDefault(); onClose() }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <style>{PANEL_CSS}</style>
      <div className="sp-in">
        <header className="sp-head">
          <Avatar name={student.name} size={40} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sp-name">{student.name}</div>
            <div className="ss-muted sp-email">{student.email}</div>
          </div>
          {list.length > 1 && at >= 0 && (
            <div className="sp-nav">
              <button className="sp-icon" disabled={!prev} onClick={() => prev && onOpen(prev, list)} aria-label="Previous student" title={prev?.name}>←</button>
              <span className="ss-muted">{at + 1} of {list.length}</span>
              <button className="sp-icon" disabled={!next} onClick={() => next && onOpen(next, list)} aria-label="Next student" title={next?.name}>→</button>
            </div>
          )}
          <button className="sp-icon" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className="sp-switch">
          <button className={`ss-chip${pane === 'cv' ? ' on' : ''}`} onClick={() => setPane('cv')}>CV</button>
          <button className={`ss-chip${pane === 'notes' ? ' on' : ''}`} onClick={() => setPane('notes')}>My notes</button>
        </div>

        <StudentBody key={student.email} email={student.email} first={student.name.split(/[ @]/)[0]} pane={pane} />
      </div>
    </dialog>
  )
}

function StudentBody({ email, first, pane }: { email: string; first: string; pane: 'cv' | 'notes' }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof loadStudent>> | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    loadStudent(email).then(d => { if (alive) setData(d) })
    return () => { alive = false }
  }, [email, attempt])

  if (!data) return <div className="sp-msg ss-muted">Loading…</div>
  if ('error' in data) {
    return (
      <div className="sp-msg">
        <p>{data.error}</p>
        <button className="ss-btn ss-btn-sm" onClick={() => { setData(null); setAttempt(a => a + 1) }}>Try again</button>
      </div>
    )
  }

  const { file, saver } = data
  return (
    <div className="sp-body" data-pane={pane}>
      <section className="sp-cv" aria-label="CV"><CvViewer cvs={file.cvs} first={first} /></section>
      <section className="sp-notes" aria-label="Notes">
        {saver ? <NoteEditor saver={saver} first={first} /> : (
          <div className="ss-muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
            {file.notes === 'setup' ? 'Notes are being switched on. Check back shortly.'
              : file.notes === 'error' ? 'Notes could not load. Close this and open it again.'
                : 'Only mentors can write notes. Notes from mentors show up here.'}
          </div>
        )}
        {file.otherNotes.map(n => (
          <div key={n.mentor + n.at} className="sp-other">
            <div className="ss-label">{n.mentor}&apos;s notes · {fmtWhen(n.at)}</div>
            <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{n.body}</div>
          </div>
        ))}
      </section>
    </div>
  )
}

function CvViewer({ cvs, first }: { cvs: StudentCv[]; first: string }) {
  const [picked, setPicked] = useState(0)
  const cv = cvs[picked]
  if (!cv) {
    return (
      <div className="sp-blank">
        <b>No CV yet</b>
        <span className="ss-muted">{first} hasn&apos;t added a resume link to a booking. It will show up here as soon as they do.</span>
      </div>
    )
  }
  const embed = cvEmbedUrl(cv.url)
  return (
    <>
      <div className="sp-bar">
        {cvs.length > 1 ? (
          <select className="ss-input" value={picked} onChange={e => setPicked(Number(e.target.value))} aria-label="CV version">
            {cvs.map((c, i) => <option key={c.url} value={i}>{i === 0 ? 'Latest' : 'Older'} · {fmtDay(c.at)} · {c.from}</option>)}
          </select>
        ) : <span className="ss-muted sp-from">Added {fmtDay(cv.at)} · {cv.from}</span>}
        <a href={cv.url} target="_blank" rel="noopener noreferrer" className="ss-btn ss-btn-ghost ss-btn-sm">Open in new tab ↗</a>
      </div>
      {embed ? (
        <>
          <iframe key={embed} src={embed} title={`${first}'s CV`} className="sp-frame" />
          <div className="ss-muted sp-hint">Asked for access? Open it in a new tab, or ask {first} to set the file to &ldquo;Anyone with the link&rdquo;.</div>
        </>
      ) : (
        <div className="sp-blank">
          <b>This CV opens in its own tab</b>
          <span className="ss-muted">Only Google Drive and Google Docs links can be previewed here.</span>
        </div>
      )}
    </>
  )
}

function NoteEditor({ saver, first }: { saver: NoteSaver; first: string }) {
  const { body, status, error } = useSyncExternalStore(saver.subscribe, saver.getState, saver.getState)
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    // leaving the tab, locking the phone or closing the panel all save straight away
    const flush = () => { void saver.flush() }
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [saver])

  // newest session on top, cursor ready under the date
  const addDate = () => {
    const head = `${fmtDateLabel(istDate())}\n`
    const text = `${head}${body ? `\n\n${body}` : ''}`
    if (text.length > NOTE_MAX) return // full: never push old notes off the end
    saver.edit(text)
    requestAnimationFrame(() => {
      const el = area.current
      if (!el) return
      el.focus()
      el.setSelectionRange(head.length, head.length)
      el.scrollTop = 0
    })
  }

  return (
    <>
      <div className="sp-bar">
        <b style={{ fontSize: 15 }}>My notes</b>
        <span role="status" className="sp-status" data-s={status}>
          {status === 'saved' ? (body ? '✓ Saved' : '') : status === 'error' ? `Not saved: ${error} Retrying…` : status === 'conflict' ? 'Paused' : 'Saving…'}
        </span>
        <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={addDate} disabled={status === 'conflict'}>+ Today</button>
      </div>
      {status === 'conflict' && (
        <div className="sp-conflict" role="alert">
          <div>You also changed this note in another tab or device.</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <button className="ss-btn ss-btn-sm" onClick={() => saver.resolve('both')}>Keep both</button>
            <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => saver.resolve('theirs')}>Use the other one</button>
          </div>
        </div>
      )}
      <textarea ref={area} className="ss-input sp-area" value={body} maxLength={NOTE_MAX} onChange={e => saver.edit(e.target.value)}
        aria-label={`Your notes on ${first}`} placeholder={`Anything you want to remember about ${first}: strengths, gaps, what to cover next time…`} />
      <div className="ss-muted sp-hint">Saves as you type. {first} can&apos;t see this. Only you and the founders can.</div>
    </>
  )
}

const PANEL_CSS = `
  .sp { width:min(1320px, calc(100vw - 32px)); height:calc(100dvh - 32px); max-width:none; max-height:none; margin:auto; padding:0; border:none; border-radius:22px; background:var(--card); color:var(--ink); overflow:hidden; }
  .sp::backdrop { background:rgba(18,18,18,0.45); }
  .sp-in { display:flex; flex-direction:column; height:100%; }
  .sp-head { display:flex; align-items:center; gap:12px; padding:14px 18px; border-bottom:1px solid var(--line); }
  .sp-name { font-family:var(--display); font-weight:800; font-size:20px; letter-spacing:-0.03em; }
  .sp-email { font-size:12.5px; }
  .sp-name, .sp-email, .sp-from { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .sp-nav { display:flex; align-items:center; gap:8px; font-size:13px; white-space:nowrap; }
  .sp-icon { width:36px; height:36px; flex-shrink:0; border-radius:50%; border:1px solid var(--line); background:var(--card); color:var(--ink); font:inherit; font-size:15px; cursor:pointer; }
  .sp-icon:hover:not(:disabled) { border-color:var(--ink); }
  .sp-icon:disabled { opacity:.35; cursor:default; }
  .sp-switch { display:none; }
  .sp-msg { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; padding:24px; font-size:14.5px; text-align:center; }
  .sp-body { flex:1; min-height:0; display:grid; grid-template-columns:minmax(0, 1.55fr) minmax(0, 1fr); }
  .sp-cv, .sp-notes { min-height:0; display:flex; flex-direction:column; gap:10px; padding:14px 18px; }
  .sp-cv { background:var(--tint); border-right:1px solid var(--line); }
  .sp-notes { overflow-y:auto; }
  .sp-bar { display:flex; align-items:center; gap:10px; min-height:36px; }
  .sp-bar select { flex:1; min-width:0; padding:8px 12px; font-size:13px; }
  .sp-from { flex:1; font-size:13px; }
  .sp-frame { flex:1; min-height:0; width:100%; border:1px solid var(--line); border-radius:14px; background:#fff; }
  .sp-blank { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; padding:24px; text-align:center; font-size:14px; line-height:1.6; border:1.5px dashed var(--line); border-radius:14px; background:var(--card); }
  .sp-hint { font-size:12px; line-height:1.5; }
  .sp-status { flex:1; font-size:12.5px; font-weight:600; color:var(--ink2); }
  .sp-status[data-s=saved] { color:var(--green); }
  .sp-status[data-s=error], .sp-status[data-s=conflict] { color:#B42318; }
  .sp-conflict { padding:12px 14px; border-radius:14px; background:#FFF1DC; border:1px solid #F5B451; font-size:13.5px; }
  .sp-area { flex:1 0 220px; resize:none; line-height:1.65; font-size:15px; }
  .sp-other { padding-top:12px; border-top:1px solid var(--line); font-size:14px; line-height:1.6; }
  @media(max-width:860px) {
    .sp { width:100vw; height:100dvh; border-radius:0; }
    .sp-head { padding:10px 12px; gap:8px; flex-wrap:wrap; }
    .sp-switch { display:flex; gap:8px; padding:10px 12px 0; }
    .sp-switch .ss-chip { flex:1; justify-content:center; }
    .sp-body { grid-template-columns:minmax(0, 1fr); }
    .sp-cv, .sp-notes { padding:10px 12px; }
    .sp-cv { background:none; border:none; }
    .sp-body[data-pane=cv] .sp-notes, .sp-body[data-pane=notes] .sp-cv { display:none; }
    .sp-area { font-size:16px; }
  }
  @media(max-width:520px) { .sp-nav { order:5; width:100%; justify-content:space-between; } }
`
