'use client'

import { useEffect, useRef } from 'react'
import { COLORS } from './ui'

// Rough work, by finger, pen or mouse. The drawing stays until it is cleared,
// even when the pad is closed or the question changes.
export default function RoughPad({ open, onClose }: { open: boolean; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  useEffect(() => {
    const c = canvas.current
    if (!c || !open) return
    const fit = () => {
      const { width, height } = c.getBoundingClientRect()
      const scale = window.devicePixelRatio || 1
      const w = Math.round(width * scale), h = Math.round(height * scale)
      if (c.width === w && c.height === h) return
      const old = document.createElement('canvas')
      old.width = c.width
      old.height = c.height
      if (c.width && c.height) old.getContext('2d')?.drawImage(c, 0, 0)
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')
      if (!ctx) return
      if (old.width && old.height) ctx.drawImage(old, 0, 0)
      ctx.lineWidth = 2.2 * scale
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#1D3AB5'
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [open])

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget, r = c.getBoundingClientRect()
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height] as const
  }
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    const [x, y] = at(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.1, y)
    ctx.stroke()
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = e.currentTarget.getContext('2d')
    const [x, y] = at(e)
    ctx?.lineTo(x, y)
    ctx?.stroke()
  }
  const up = () => { drawing.current = false }
  const clear = () => {
    const c = canvas.current
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height)
  }

  const btn: React.CSSProperties = {
    background: 'none', border: 'none', font: 'inherit', fontSize: 14.5, fontWeight: 700, cursor: 'pointer', padding: '8px 10px',
  }
  return (
    <section aria-label="Rough work" className="sp-pad" style={{ display: open ? 'flex' : 'none' }}>
      <header style={{ display: 'flex', alignItems: 'center', padding: '6px 8px 6px 16px', borderBottom: `1px solid ${COLORS.hair}` }}>
        <strong style={{ flex: 1, fontSize: 15 }}>Rough work</strong>
        <button onClick={clear} style={btn}>Clear</button>
        <button onClick={onClose} style={{ ...btn, color: COLORS.blue }}>Close</button>
      </header>
      <canvas
        ref={canvas} aria-label="Drawing area"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{
          flex: 1, width: '100%', minHeight: 0, touchAction: 'none', cursor: 'crosshair',
          backgroundImage: 'linear-gradient(#EEF1FB 1px, transparent 1px), linear-gradient(90deg, #EEF1FB 1px, transparent 1px)', backgroundSize: '24px 24px',
        }}
      />
    </section>
  )
}
