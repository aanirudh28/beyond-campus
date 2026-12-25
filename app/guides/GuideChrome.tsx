'use client'

import { useEffect, useState } from 'react'

/* Reading progress bar + contents list that ticks off each section once the reader has passed it.
   Small, honest rewards: a visible sense of progress keeps people reading to the end. */

export interface TocItem { id: string; text: string }

function useActive(items: TocItem[]) {
  const [active, setActive] = useState(-1)
  const [pct, setPct] = useState(0)
  useEffect(() => {
    const on = () => {
      const art = document.getElementById('gd-article')
      if (art) {
        const r = art.getBoundingClientRect()
        const total = r.height - window.innerHeight * 0.6
        setPct(Math.max(0, Math.min(1, -r.top / (total > 0 ? total : 1))))
      }
      let idx = -1
      items.forEach((it, i) => {
        const el = document.getElementById(it.id)
        if (el && el.getBoundingClientRect().top < 140) idx = i
      })
      setActive(idx)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [items])
  return { active, pct }
}

const Tick = () => (
  <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden><path d="M2.5 6.2 5 8.5l4.5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

export function GuideProgress({ items }: { items: TocItem[] }) {
  const { pct } = useActive(items)
  return <div className="gd-progress" aria-hidden><span style={{ width: `${pct * 100}%` }} /></div>
}

export function GuideToc({ items }: { items: TocItem[] }) {
  const { active, pct } = useActive(items)
  const done = pct > 0.97 ? items.length : Math.max(0, active)
  return (
    <nav className="gd-toc" aria-label="In this guide">
      <div className="gd-toc-k"><span>In this guide</span><span>{done}/{items.length}</span></div>
      <ol>
        {items.map((it, i) => {
          const isDone = i < active || pct > 0.97
          const cls = isDone ? 'done' : i === active ? 'on' : ''
          return (
            <li key={it.id}>
              <a href={`#${it.id}`} className={cls}>
                <span className="gd-tick">{isDone ? <Tick /> : null}</span>
                <span>{it.text}</span>
              </a>
            </li>
          )
        })}
      </ol>
      <div className="gd-meter"><span style={{ width: `${Math.round(pct * 100)}%` }} /></div>
      <div className="gd-meter-l">{pct > 0.97 ? 'Finished. Nice work.' : `${Math.round(pct * 100)}% read`}</div>
    </nav>
  )
}
