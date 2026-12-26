'use client'

import { useState } from 'react'
import Link from 'next/link'
import QuestionContext from './QuestionContext'
import type { Figure } from '@/lib/apti-figure'

// Interactive sample question for public SEO pages (doc 11): answerable
// without signup — the reveal IS the conversion surface. Receives a
// founder-designated public question; its answer shipping in the page is by
// design, never a leak of the wider bank.

export interface PublicQuestionProps {
  stemMd: string
  passage?: string | null
  figure?: Figure | null
  options: { key: string; text: string; trap: string | null }[]
  answerKeys: string[] | null
  solutionMd: string
  shortcutMd: string | null
  trapExplanations: Record<string, string>
  skillName: string
  benchmarkSec: number
}

const strip = (s: string) => s.replace(/\*\*/g, '')

export default function PublicQuestion({ q }: { q: PublicQuestionProps }) {
  const [chosen, setChosen] = useState<string | null>(null)
  const revealed = chosen !== null
  const correct = revealed && (q.answerKeys ?? []).includes(chosen)
  const chosenTrap = revealed && !correct
    ? q.options.find((o) => o.key === chosen)?.trap ?? null
    : null
  const trapText = chosenTrap ? q.trapExplanations[chosenTrap] ?? null : null

  return (
    <div className="bc-card apti-in" style={{
      padding: '22px 22px 20px', marginBottom: 16,
      background: 'linear-gradient(180deg, #FFFFFF, #FFFFFF)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
        <span className="mono-label" style={{ fontSize: 10.5, color: '#2B50E8' }}>
          {q.skillName}
        </span>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: '#8A8478' }}>
          target {q.benchmarkSec}s
        </span>
      </div>
      <QuestionContext passage={q.passage} figure={q.figure} />
      <p style={{ fontSize: 15.5, lineHeight: 1.65, color: '#121212', margin: '0 0 16px', whiteSpace: 'pre-wrap' }}>
        {strip(q.stemMd)}
      </p>

      <div style={{ display: 'grid', gap: 8 }}>
        {q.options.map((o) => {
          const isAnswer = revealed && (q.answerKeys ?? []).includes(o.key)
          const isMiss = revealed && chosen === o.key && !isAnswer
          return (
            <button
              key={o.key}
              onClick={() => { if (!revealed) setChosen(o.key) }}
              disabled={revealed}
              className="apti-option"
              style={{
                display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left',
                padding: '12px 15px', borderRadius: 12, fontSize: 14.5, fontFamily: 'inherit',
                color: '#121212', cursor: revealed ? 'default' : 'pointer', width: '100%',
                background: isAnswer ? 'rgba(15,122,85,0.1)' : isMiss ? 'rgba(194,54,43,0.1)' : '#FFFFFF',
                border: `1px solid ${isAnswer ? 'rgba(15,122,85,0.5)' : isMiss ? 'rgba(194,54,43,0.5)' : '#E6E0D3'}`,
                opacity: revealed && !isAnswer && !isMiss ? 0.5 : 1,
              }}
            >
              <span style={{
                width: 26, height: 26, minWidth: 26, borderRadius: 8,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontFamily: 'var(--mono)', fontSize: 12,
                background: isAnswer ? '#0F7A55' : isMiss ? '#C2362B' : '#E6E0D3',
                color: isAnswer || isMiss ? '#FBF8F1' : '#3A3631',
              }}>
                {isAnswer ? '✓' : isMiss ? '✕' : o.key}
              </span>
              <span style={{ lineHeight: 1.5 }}>{o.text}</span>
            </button>
          )
        })}
      </div>

      {revealed && (
        <div className="apti-pop" style={{ marginTop: 16 }}>
          <p style={{ fontSize: 14.5, fontWeight: 700, color: correct ? '#0F7A55' : '#C2362B', margin: '0 0 10px' }}>
            {correct ? '✓ Correct.' : '✕ Not this one.'}
          </p>
          {trapText && (
            <div style={{ padding: '12px 15px', borderRadius: 10, marginBottom: 10, background: 'rgba(217,119,6,0.07)', borderLeft: '3px solid #B45309' }}>
              <p className="mono-label" style={{ fontSize: 10.5, color: '#B45309', margin: '0 0 6px' }}>The trap you hit</p>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: '#3A3631', margin: 0 }}>{strip(trapText)}</p>
            </div>
          )}
          <div style={{ padding: '12px 15px', borderRadius: 10, background: '#FFFFFF', border: '1px solid #E6E0D3' }}>
            <p className="mono-label" style={{ fontSize: 10.5, margin: '0 0 6px' }}>Solution</p>
            <p style={{ fontSize: 13.5, lineHeight: 1.65, color: '#3A3631', margin: 0, whiteSpace: 'pre-wrap' }}>{strip(q.solutionMd)}</p>
            {q.shortcutMd && (
              <p style={{ fontSize: 13, lineHeight: 1.6, color: '#6A4BE0', margin: '10px 0 0' }}>★ Fast way: {strip(q.shortcutMd)}</p>
            )}
          </div>
          <p style={{ fontSize: 13.5, color: '#57534B', lineHeight: 1.6, margin: '14px 0 0' }}>
            Want this kind of feedback on every question, at your level?{' '}
            <Link href="/login?next=/practice" style={{ color: '#2B50E8', fontWeight: 600 }}>
              Find your level in 8 questions →
            </Link>
          </p>
        </div>
      )}
    </div>
  )
}
