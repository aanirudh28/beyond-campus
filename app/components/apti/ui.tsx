'use client'

import { ReactNode, useEffect, useRef, useState } from 'react'

export const GRAD = '#2B50E8'
export const COLORS = {
  bg: '#FBF8F1',
  card: '#FFFFFF',
  cardSolid: '#FFFFFF',
  hair: '#E6E0D3',
  muted: '#57534B',
  muted2: '#8A8478',
  blue: '#2B50E8',
  blueSoft: '#2B50E8',
  purple: '#6A4BE0',
  correct: '#0F7A55',
  correctBg: 'rgba(15,122,85,0.10)',
  wrong: '#C2362B',
  wrongBg: 'rgba(194,54,43,0.10)',
  stretch: '#B45309',
  stretchBg: 'rgba(217,119,6,0.10)',
}

// Renders the tiny markdown subset the question bank uses (**bold** only) —
// no HTML injection surface.
export function MiniMd({ text }: { text: string }) {
  const parts = text.split('**')
  return (
    <>
      {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} style={{ color: '#121212' }}>{part}</strong> : <span key={i}>{part}</span>))}
    </>
  )
}

export function Mono({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return <span style={{ fontFamily: 'var(--mono)', ...style }}>{children}</span>
}

export function Chip({ children, color = COLORS.muted, bg = '#F4EFE4', style }: {
  children: ReactNode; color?: string; bg?: string; style?: React.CSSProperties
}) {
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: 10.5, fontWeight: 500, letterSpacing: 2,
      textTransform: 'uppercase', color, background: bg,
      padding: '5px 10px', borderRadius: 100, whiteSpace: 'nowrap', ...style,
    }}>
      {children}
    </span>
  )
}

export function Card({ children, style, className }: {
  children: ReactNode; style?: React.CSSProperties; className?: string
}) {
  return (
    <div className={className} style={{
      background: COLORS.card, border: `1px solid ${COLORS.hair}`,
      borderRadius: 20, padding: 22, boxShadow: '0 1px 2px rgba(18,18,18,0.04)', ...style,
    }}>
      {children}
    </div>
  )
}

export function PrimaryBtn({ children, onClick, disabled, style, className }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; style?: React.CSSProperties; className?: string
}) {
  return (
    <button
      className={className}
      onClick={onClick}
      disabled={disabled}
      style={{
        background: disabled ? '#E6E0D3' : GRAD,
        color: disabled ? COLORS.muted2 : '#fff',
        border: 'none', borderRadius: 100, padding: '16px 28px',
        fontWeight: 700, fontSize: 16, fontFamily: 'inherit', letterSpacing: 0.2,
        cursor: disabled ? 'default' : 'pointer', width: '100%',
        boxShadow: disabled ? 'none' : '0 6px 18px rgba(43,80,232,0.22)',
        transition: 'transform 0.2s, box-shadow 0.2s, background 0.2s',
        ...style,
      }}
    >
      {children}
    </button>
  )
}

// Animated count-up for rating numbers — the "number goes up" moment matters.
export function useCountUp(target: number, from?: number, durationMs = 700): number {
  const [value, setValue] = useState(from ?? target)
  const raf = useRef(0)
  useEffect(() => {
    const start = from ?? target
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / durationMs)
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(Math.round(start + (target - start) * eased))
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, from, durationMs])
  return value
}

export function CountUpNumber({ to, from, style }: { to: number; from?: number; style?: React.CSSProperties }) {
  const v = useCountUp(to, from)
  return <Mono style={style}>{v}</Mono>
}

// Animated SVG accuracy ring for the completion screen.
export function AccuracyRing({ correct, total, size = 128 }: { correct: number; total: number; size?: number }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { const t = setTimeout(() => setMounted(true), 150); return () => clearTimeout(t) }, [])
  const pct = total > 0 ? correct / total : 0
  const r = (size - 12) / 2
  const c = 2 * Math.PI * r
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E6E0D3" strokeWidth={9} />
        <defs>
          <linearGradient id="apti-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2B50E8" />
            <stop offset="100%" stopColor="#6A4BE0" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="url(#apti-ring)" strokeWidth={9} strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={mounted ? c * (1 - pct) : c}
          style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.2, 0.6, 0.2, 1)' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <Mono style={{ fontSize: 28, fontWeight: 600 }}>{correct}<span style={{ color: COLORS.muted2, fontSize: 18 }}>/{total}</span></Mono>
        <span style={{ fontSize: 11, color: COLORS.muted2, letterSpacing: 2, textTransform: 'uppercase', fontFamily: 'var(--mono)' }}>correct</span>
      </div>
    </div>
  )
}

export const DOMAIN_LABELS: Record<string, string> = {
  quant: 'Quant',
  logical: 'Logical',
  verbal: 'Verbal',
  di: 'DI',
  business: 'Business',
}

// Shared keyframes for the practice surfaces (house pattern: <style> tags).
export function AptiStyles() {
  return (
    <style>{`
      @keyframes apti-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes apti-sheet { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes apti-pop { 0% { transform: scale(0.85); opacity: 0; } 60% { transform: scale(1.04); } 100% { transform: scale(1); opacity: 1; } }
      @keyframes apti-glow { 0%, 100% { box-shadow: 0 0 24px rgba(43,80,232,0.18); } 50% { box-shadow: 0 0 40px rgba(106,75,224,0.32); } }
      @keyframes apti-flame { 0%, 100% { transform: scale(1) rotate(-2deg); } 50% { transform: scale(1.12) rotate(2deg); } }
      .apti-in { animation: apti-in 0.45s cubic-bezier(0.2, 0.6, 0.2, 1) both; }
      .apti-sheet { animation: apti-sheet 0.35s cubic-bezier(0.2, 0.6, 0.2, 1) both; }
      .apti-pop { animation: apti-pop 0.4s cubic-bezier(0.2, 0.6, 0.2, 1) both; }
      .apti-option:hover:not(:disabled) { border-color: #2B50E8 !important; transform: translateY(-1px); box-shadow: 0 4px 14px rgba(18,18,18,0.06); }
      .apti-option { transition: border-color 0.15s, background 0.15s, transform 0.15s, opacity 0.3s; }
      .apti-cta:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(43,80,232,0.3); }
    `}</style>
  )
}
