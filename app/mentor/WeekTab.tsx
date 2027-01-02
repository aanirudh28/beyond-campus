'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  addDays, fmtDateLabel, fmtTime, istDate, istHM, istToIso, mondayOf, typeInfo, BOOKING_NOTICE_HOURS, SLOT_MINUTES,
  type Booking, type Mentor, type Slot,
} from '@/lib/sessions-shared'
import type { Flash, Post } from './StudentsTab'

type PortalData = { isAdmin: boolean; mentor: Mentor | null; week: string; slots: Slot[]; bookings: Booking[] }

// Grid rows: one per slot length (20 min). Default window 9 AM–11 PM; "more hours" adds 6–9 AM and 11 PM–midnight.
const pad = (n: number) => String(n).padStart(2, '0')
const rowsFor = (from: number, to: number) => {
  const out: string[] = []
  for (let m = from * 60; m < to * 60; m += SLOT_MINUTES) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`)
  return out
}
const DEFAULT_ROWS = rowsFor(9, 23)
const ALL_ROWS = rowsFor(6, 24)
// older 30-min slots (e.g. 10:30) land in the row they start in (10:20) and show their real time
const floorHM = (hm: string) => `${hm.slice(0, 3)}${pad(Math.floor(Number(hm.slice(3)) / SLOT_MINUTES) * SLOT_MINUTES)}`
const shortTime = (hm: string) => fmtTime(`2026-01-01T${hm}:00+05:30`).replace(':00', '').replace(' ', '')

type Draft = Map<string, 'add' | 'remove'>

export default function WeekTab({ data, mentor, load, post, busy, flash }: {
  data: PortalData; mentor: Mentor; load: (w?: string) => Promise<void>; post: Post; busy: boolean; flash: Flash
}) {
  const week = data.week
  const today = istDate()
  const dates = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const [meet, setMeet] = useState(mentor.meet_link || '')
  const [moreHours, setMoreHours] = useState(false)
  const [draft, setDraft] = useState<Draft>(new Map())
  const draftRef = useRef<Draft>(new Map())
  const drag = useRef<{ mode: 'add' | 'remove' } | null>(null)
  const lastPointer = useRef<string>('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inflight = useRef(false)
  const again = useRef(false)

  const bookingBySlot = useMemo(() => {
    const map = new Map<string, Booking>()
    for (const b of data.bookings) if (b.status !== 'cancelled') map.set(b.slot_id, b)
    return map
  }, [data.bookings])

  // cell key = 'YYYY-MM-DD|HH:MM' (IST)
  const slotByCell = useMemo(() => {
    const map = new Map<string, Slot>()
    for (const s of data.slots) map.set(`${istDate(s.starts_at)}|${floorHM(istHM(s.starts_at))}`, s)
    return map
  }, [data.slots])

  const rowsNeedMore = data.slots.some(s => !DEFAULT_ROWS.includes(floorHM(istHM(s.starts_at))))
  const rows = moreHours || rowsNeedMore ? ALL_ROWS : DEFAULT_ROWS

  const setD = (d: Draft) => { draftRef.current = d; setDraft(d) }

  const commit = async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    if (inflight.current) { again.current = true; return }
    const batch = new Map(draftRef.current)
    if (!batch.size) return
    inflight.current = true
    const add: string[] = []
    const remove: string[] = []
    for (const [key, mode] of batch) {
      const [d, t] = key.split('|')
      if (mode === 'add') add.push(istToIso(d, t))
      else { const s = slotByCellRef.current.get(key); if (s) remove.push(s.id) }
    }
    const res = await post('/api/mentor', { action: 'set_slots', add, remove })
    if (res && Number(res.skipped) > 0) flash(`${res.skipped} change${Number(res.skipped) === 1 ? '' : 's'} skipped (already booked, in the past or overlapping).`, 'err')
    await load(week)
    const left = new Map(draftRef.current)
    for (const [k, v] of batch) if (left.get(k) === v) left.delete(k)
    setD(left)
    inflight.current = false
    if (again.current || left.size) { again.current = false; commit() }
  }

  // commit needs the latest slot map even when called from a stale closure
  const slotByCellRef = useRef(slotByCell)
  useEffect(() => { slotByCellRef.current = slotByCell }, [slotByCell])

  // finish a mouse drag anywhere on the page
  useEffect(() => {
    const up = () => { if (drag.current) { drag.current = null; commit() } }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  })

  const editable = (date: string, hm: string) => {
    if (new Date(istToIso(date, hm)).getTime() <= Date.now()) return false
    const s = slotByCell.get(`${date}|${hm}`)
    return !s || s.status === 'open'
  }

  const stateOf = (key: string): 'none' | 'open' | 'booked' => {
    const s = slotByCell.get(key)
    const d = draft.get(key)
    if (s?.status === 'booked') return 'booked'
    if (d === 'add') return 'open'
    if (d === 'remove') return 'none'
    return s ? 'open' : 'none'
  }

  const apply = (key: string, mode: 'add' | 'remove') => {
    const isOpen = !!slotByCell.get(key)
    const next = new Map(draftRef.current)
    if ((mode === 'add') === isOpen) next.delete(key) // back to how it is on the server
    else next.set(key, mode)
    setD(next)
  }

  const onDown = (e: React.PointerEvent, date: string, hm: string) => {
    lastPointer.current = e.pointerType
    if (e.pointerType !== 'mouse' || !editable(date, hm)) return
    e.preventDefault()
    const key = `${date}|${hm}`
    const mode = stateOf(key) === 'open' ? 'remove' : 'add'
    drag.current = { mode }
    apply(key, mode)
  }
  const onEnter = (date: string, hm: string) => {
    if (drag.current && editable(date, hm)) apply(`${date}|${hm}`, drag.current.mode)
  }
  const onClick = (date: string, hm: string) => {
    if (lastPointer.current === 'mouse' || !editable(date, hm)) return
    const key = `${date}|${hm}`
    apply(key, stateOf(key) === 'open' ? 'remove' : 'add')
    // touch: batch quick taps, save shortly after the last one
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(commit, 900)
  }

  const go = (w: string) => { setD(new Map()); load(w) }
  const copyLast = async () => {
    const res = await post('/api/mentor', { action: 'copy_week', week })
    if (res) { flash(res.added ? `Copied ${res.added} slot${res.added === 1 ? '' : 's'} from last week.` : 'Nothing new to copy from last week.'); load(week) }
  }
  const toggleRepeat = async () => {
    const on = !mentor.repeat_weekly
    const res = await post('/api/mentor', { action: 'set_repeat', on })
    if (res) {
      flash(on
        ? `Repeat is on. ${res.added ? `Copied ${res.added} slot${res.added === 1 ? '' : 's'} into next week. ` : ''}Your slots will carry forward every week.`
        : 'Repeat is off. Slots won’t carry forward anymore.')
      load(week)
    }
  }
  const saveMeet = async () => {
    if (await post('/api/mentor', { action: 'update_profile', meetLink: meet })) { flash('Meeting link saved.'); load(week) }
  }

  const keys = [...slotByCell.keys(), ...draft.keys()]
  const counts = { open: 0, booked: 0 }
  for (const k of new Set(keys)) { const st = stateOf(k); if (st === 'open') counts.open++; if (st === 'booked') counts.booked++ }
  const saving = draft.size > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{GRID_CSS}</style>

      <div className="ss-card" style={!mentor.meet_link ? { borderColor: '#F5B451' } : undefined}>
        <label className="ss-label" htmlFor="meet">Your meeting link {!mentor.meet_link && <span style={{ color: '#B45309' }}>· add this so mentees can join</span>}</label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input id="meet" className="ss-input" style={{ flex: '1 1 260px' }} value={meet} onChange={e => setMeet(e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" />
          <button className="ss-btn ss-btn-ghost" disabled={busy || meet === (mentor.meet_link || '')} onClick={saveMeet}>Save</button>
        </div>
      </div>

      <div className="ss-card" style={{ padding: '18px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => go(addDays(week, -7))} aria-label="Previous week">←</button>
            <div style={{ fontWeight: 700, fontSize: 15, minWidth: 140, textAlign: 'center' }}>{fmtDateLabel(week)} – {fmtDateLabel(addDays(week, 6))}</div>
            <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={() => go(addDays(week, 7))} aria-label="Next week">→</button>
            {week !== mondayOf(today) && <button className="ss-btn ss-btn-ghost ss-btn-sm" onClick={() => go(mondayOf(today))}>Today</button>}
          </div>
          <button className="ss-btn ss-btn-ghost ss-btn-sm" disabled={busy} onClick={copyLast}>⧉ Copy last week</button>
        </div>

        <button type="button" className={`wk-repeat${mentor.repeat_weekly ? ' on' : ''}`} onClick={toggleRepeat} disabled={busy} aria-pressed={!!mentor.repeat_weekly}>
          <span className="wk-switch"><span /></span>
          <span style={{ textAlign: 'left' }}>
            <span style={{ display: 'block', fontWeight: 700, fontSize: 14, color: '#121212' }}>Repeat my slots every week</span>
            <span style={{ display: 'block', fontSize: 12.5, color: '#57534B', lineHeight: 1.5 }}>
              {mentor.repeat_weekly
                ? 'On. Each day your slots are copied to the same day next week. Just remove any you can’t make.'
                : 'Set your week once and it carries forward automatically.'}
            </span>
          </span>
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '16px 0 10px' }}>
          <div style={{ fontSize: 13, color: '#57534B' }}>
            <b style={{ color: '#121212' }}>Tap a box</b> to open a {SLOT_MINUTES}-min slot, tap again to remove it.<span className="wk-desk-only"> Click and drag to fill several.</span> Students can only book {BOOKING_NOTICE_HOURS}+ hours ahead.
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: saving ? '#B45309' : '#0F7A55' }}>
            {saving ? 'Saving…' : `✓ ${counts.open} open · ${counts.booked} booked`}
          </div>
        </div>

        <div className="wk-grid" style={{ userSelect: 'none' }}>
          <div />
          {dates.map(d => (
            <div key={d} className={`wk-day${d === today ? ' today' : ''}`}>
              <span>{fmtDateLabel(d).split(',')[0].split(' ')[0]}</span>
              <b>{Number(d.slice(8))}</b>
            </div>
          ))}
          {rows.map(hm => (
            <Row key={hm} hm={hm} dates={dates} stateOf={stateOf} editable={editable} slotByCell={slotByCell}
              bookingBySlot={bookingBySlot} draft={draft} onDown={onDown} onEnter={onEnter} onClick={onClick} />
          ))}
        </div>

        {!rowsNeedMore && (
          <button className="ss-btn ss-btn-ghost ss-btn-sm" style={{ marginTop: 12 }} onClick={() => setMoreHours(v => !v)}>
            {moreHours ? 'Show fewer hours' : 'Show early morning & late night'}
          </button>
        )}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 14, fontSize: 12, color: '#57534B' }}>
          <span><i className="wk-key open" /> Open for booking</span>
          <span><i className="wk-key booked" /> Booked</span>
          <span><i className="wk-key reserved" /> 🔒 Reserved for one student</span>
          <span><i className="wk-key" /> Not available</span>
        </div>
      </div>
    </div>
  )
}

function Row({ hm, dates, stateOf, editable, slotByCell, bookingBySlot, draft, onDown, onEnter, onClick }: {
  hm: string; dates: string[]
  stateOf: (k: string) => 'none' | 'open' | 'booked'
  editable: (d: string, hm: string) => boolean
  slotByCell: Map<string, Slot>; bookingBySlot: Map<string, Booking>; draft: Draft
  onDown: (e: React.PointerEvent, d: string, hm: string) => void
  onEnter: (d: string, hm: string) => void
  onClick: (d: string, hm: string) => void
}) {
  return (
    <>
      <div className="wk-time">{hm.endsWith(':00') ? shortTime(hm) : ''}</div>
      {dates.map(d => {
        const key = `${d}|${hm}`
        const st = stateOf(key)
        const can = editable(d, hm)
        const slot = slotByCell.get(key)
        const b = slot && st === 'booked' ? bookingBySlot.get(slot.id) : undefined
        const offGrid = slot && istHM(slot.starts_at) !== hm ? istHM(slot.starts_at) : null
        const label = `${fmtDateLabel(d)} ${shortTime(hm)}`
        const reservedFor = st === 'open' && !draft.has(key) ? slot?.reserved_for : null
        return (
          <button key={d} type="button"
            className={`wk-cell ${st}${reservedFor ? ' reserved' : ''}${draft.has(key) ? ' pending' : ''}${can ? '' : ' locked'}`}
            onPointerDown={e => onDown(e, d, hm)} onPointerEnter={() => onEnter(d, hm)} onClick={() => onClick(d, hm)}
            aria-label={`${label}: ${st === 'booked' ? 'booked' : st === 'open' ? 'open, tap to remove' : 'tap to open'}`}
            title={b ? `${b.mentee_name || b.mentee_email} · ${typeInfo(b.session_type).label}` : reservedFor ? `Reserved for ${reservedFor} (tap to remove)` : label}>
            {st === 'booked'
              ? <span className="wk-cell-txt">{typeInfo(b?.session_type).icon}<span className="wk-desk-only"> {(b?.mentee_name || b?.mentee_email || '').split(/[ @]/)[0]}</span></span>
              : reservedFor ? <span className="wk-cell-txt">🔒<span className="wk-desk-only"> {reservedFor.split('@')[0].slice(0, 8)}</span></span>
              : st === 'open' ? <span className="wk-cell-txt">{offGrid ? shortTime(offGrid) : '✓'}</span> : null}
          </button>
        )
      })}
    </>
  )
}

const GRID_CSS = `
  .wk-grid { display:grid; grid-template-columns:44px repeat(7, minmax(0, 1fr)); gap:3px; }
  .wk-day { text-align:center; font-size:11px; color:#57534B; padding-bottom:6px; line-height:1.2; font-family:var(--mono); text-transform:uppercase; letter-spacing:.06em; }
  .wk-day b { display:block; font-size:17px; color:#121212; font-family:var(--display); font-weight:800; letter-spacing:-0.02em; text-transform:none; }
  .wk-day.today b { color:#2B50E8; }
  .wk-time { font-size:10.5px; color:#57534B; text-align:right; padding-right:6px; transform:translateY(-6px); white-space:nowrap; font-family:var(--mono); }
  .wk-cell { height:26px; border-radius:7px; border:1px solid #E6E0D3; background:#FFFFFF; cursor:pointer; padding:0; font:inherit; color:#121212; min-width:0; overflow:hidden; transition:background .12s, border-color .12s; }
  .wk-cell:hover:not(.locked) { border-color:#2B50E8; background:#DCE4FF; }
  .wk-cell.open { background:#2B50E8; border-color:#2B50E8; color:#FFFFFF; }
  .wk-cell.open:hover:not(.locked) { background:#1D3AB5; }
  .wk-cell.open.reserved { background:#FFF1DC; border-color:#F5B451; color:#B45309; }
  .wk-cell.open.reserved:hover:not(.locked) { background:#FBE1B6; }
  .wk-key.reserved { background:#FFF1DC; border-color:#F5B451; }
  .wk-cell.booked { background:#DDF3E6; border-color:#9FD9BC; color:#0F7A55; cursor:default; }
  .wk-cell.pending { opacity:.6; }
  .wk-cell.locked:not(.booked) { cursor:not-allowed; background:repeating-linear-gradient(45deg, #F4EFE4 0 4px, #FBF8F1 4px 8px); }
  .wk-cell.locked.open { opacity:.45; background:#2B50E8; }
  .wk-cell-txt { font-size:11px; font-weight:700; white-space:nowrap; }
  .wk-key { display:inline-block; width:12px; height:12px; border-radius:3px; vertical-align:-2px; margin-right:5px; border:1px solid #E6E0D3; background:#FFFFFF; }
  .wk-key.open { background:#2B50E8; border-color:#2B50E8; }
  .wk-key.booked { background:#DDF3E6; border-color:#9FD9BC; }
  .wk-repeat { display:flex; align-items:center; gap:14px; width:100%; padding:12px 14px; border-radius:16px; background:#FFFFFF; border:1px solid #E6E0D3; cursor:pointer; font:inherit; color:#121212; }
  .wk-repeat.on { background:#DDF3E6; border-color:#9FD9BC; }
  .wk-switch { flex-shrink:0; width:40px; height:22px; border-radius:22px; background:#D6D0C3; position:relative; transition:background .2s; }
  .wk-switch span { position:absolute; top:3px; left:3px; width:16px; height:16px; border-radius:50%; background:white; transition:left .2s; box-shadow:0 1px 2px rgba(0,0,0,.2); }
  .wk-repeat.on .wk-switch { background:#0F7A55; }
  .wk-repeat.on .wk-switch span { left:21px; }
  @media(max-width:640px) { .wk-desk-only { display:none; } .wk-grid { grid-template-columns:34px repeat(7, minmax(0, 1fr)); gap:2px; } .wk-cell { height:30px; } }
`
