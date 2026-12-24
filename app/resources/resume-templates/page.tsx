'use client'

import { FaceProof } from '@/app/components/ProofKit'
import { UnlockMeter } from '@/app/components/UnlockMeter'
import { BrandStyles } from '@/app/components/brand'
import { refreshResourceAccess } from '@/lib/resourceAccess'
import React, { useState, useEffect } from 'react'
import UnlockPopup from '../../components/UnlockPopup'
import { ResumeTemplatesExplainer } from '../ResumeExplainers'

/* ─────────────────────────────────────────────
   RESUME PLACEHOLDER CONTENT
───────────────────────────────────────────── */
const RESUME = {
  name: 'Rahul Mehta',
  college: '[Your College], Delhi',
  degree: 'BBA (Honours)',
  grad: 'Expected May 2025',
  cgpa: '8.1/10',
  phone: '+91 98XXX XXXXX',
  email: 'rahul.mehta@email.com',
  linkedin: 'linkedin.com/in/rahulmehta',
  exp: [
    {
      company: 'Bloom D2C Startup',
      role: 'Business Development Intern',
      duration: 'Jun–Aug 2024',
      bullets: [
        'Identified and cold-contacted 45 potential B2B partnership leads over 6 weeks',
        'Converted 4 leads into active discussions, contributing to 2 signed agreements worth ₹3.2L',
        'Built and maintained a CRM tracker for 60+ prospects using Notion and Google Sheets',
      ],
    },
    {
      company: 'College Finance Society',
      role: 'Research Analyst',
      duration: 'Aug 2023–Present',
      bullets: [
        'Prepared weekly market research reports on 3 sectors, distributed to 200+ members',
        'Co-authored a 12-page report on FMCG sector trends; presented to faculty panel of 5',
      ],
    },
  ],
  project: {
    name: 'Competitive Analysis — EdTech Sector',
    context: 'College Strategy Course',
    bullets: [
      'Analyzed 5 EdTech companies across pricing, positioning, and growth strategies',
      'Identified 3 untapped market opportunities; ranked 1st among 14 teams at college',
    ],
  },
  skills: 'MS Excel (Advanced), PowerPoint, Notion, Google Analytics (Basic), Canva',
  languages: 'English (Fluent), Hindi (Native)',
}

/* ─────────────────────────────────────────────
   RESUME HTML RENDERERS
───────────────────────────────────────────── */
function LSEResume() {
  return (
    <div style={{ fontFamily: 'Times New Roman, serif', fontSize: 10.5, lineHeight: 1.5, color: '#000', padding: '24px 28px', background: '#fff', width: 595 }}>
      <div style={{ textAlign: 'center', marginBottom: 10 }}>
        <div style={{ fontSize: 22, fontWeight: 'bold', letterSpacing: 1 }}>{RESUME.name}</div>
        <div style={{ fontSize: 10, color: '#333', marginTop: 4 }}>
          {RESUME.phone} · {RESUME.email} · {RESUME.linkedin} · Delhi
        </div>
      </div>
      <div style={{ borderBottom: '1.5px solid black', marginBottom: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 }}>Education</div>
      </div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 'bold' }}>{RESUME.college}</span>
          <span>{RESUME.grad}</span>
        </div>
        <div>{RESUME.degree} · CGPA: {RESUME.cgpa}</div>
      </div>
      <div style={{ borderBottom: '1.5px solid black', marginBottom: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 }}>Experience</div>
      </div>
      {RESUME.exp.map((e, i) => (
        <div key={i} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 'bold' }}>{e.company}</span>
            <span>{e.duration}</span>
          </div>
          <div style={{ fontStyle: 'italic' }}>{e.role}</div>
          {e.bullets.map((b, j) => <div key={j}>— {b}</div>)}
        </div>
      ))}
      <div style={{ borderBottom: '1.5px solid black', marginBottom: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 }}>Projects</div>
      </div>
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontWeight: 'bold' }}>{RESUME.project.name} <span style={{ fontWeight: 'normal', fontStyle: 'italic' }}>| {RESUME.project.context}</span></div>
        {RESUME.project.bullets.map((b, i) => <div key={i}>— {b}</div>)}
      </div>
      <div style={{ borderBottom: '1.5px solid black', marginBottom: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 }}>Skills &amp; Languages</div>
      </div>
      <div><span style={{ fontWeight: 'bold' }}>Skills:</span> {RESUME.skills}</div>
      <div><span style={{ fontWeight: 'bold' }}>Languages:</span> {RESUME.languages}</div>
    </div>
  )
}

function IIMResume() {
  return (
    <div style={{ fontFamily: 'Calibri, Arial, sans-serif', fontSize: 10, lineHeight: 1.4, color: '#000', padding: '24px 28px', background: '#fff', width: 595 }}>
      <div style={{ textAlign: 'center', marginBottom: 10 }}>
        <div style={{ fontSize: 20, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 2 }}>{RESUME.name}</div>
        <div style={{ fontSize: 9.5, marginTop: 4 }}>{RESUME.phone} · {RESUME.email} · {RESUME.linkedin}</div>
      </div>
      <div style={{ background: '#000', color: '#fff', fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', padding: '2px 6px', marginBottom: 6, marginTop: 10 }}>Education</div>
      <div style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 'bold' }}>{RESUME.college}</span>
          <span>{RESUME.grad}</span>
        </div>
        <div>{RESUME.degree} · CGPA: {RESUME.cgpa}</div>
      </div>
      <div style={{ background: '#000', color: '#fff', fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', padding: '2px 6px', marginBottom: 6 }}>Experience</div>
      {RESUME.exp.map((e, i) => (
        <div key={i} style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 'bold' }}>{e.company}</span>
            <span>{e.duration}</span>
          </div>
          <div style={{ fontStyle: 'italic', fontSize: 9.5 }}>{e.role}</div>
          {e.bullets.map((b, j) => <div key={j} style={{ paddingLeft: 10 }}>• {b}</div>)}
        </div>
      ))}
      <div style={{ background: '#000', color: '#fff', fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', padding: '2px 6px', marginBottom: 6 }}>Projects</div>
      <div style={{ marginBottom: 8 }}>
        <div style={{ fontWeight: 'bold' }}>{RESUME.project.name} <span style={{ fontWeight: 'normal' }}>| {RESUME.project.context}</span></div>
        {RESUME.project.bullets.map((b, i) => <div key={i} style={{ paddingLeft: 10 }}>• {b}</div>)}
      </div>
      <div style={{ background: '#000', color: '#fff', fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', padding: '2px 6px', marginBottom: 6 }}>Skills</div>
      <div>{RESUME.skills}</div>
      <div style={{ marginTop: 4 }}><span style={{ fontWeight: 'bold' }}>Languages:</span> {RESUME.languages}</div>
    </div>
  )
}

function FinanceOpsResume() {
  const eduRows = [
    { pct: '8.1 CGPA', degree: 'BBA (Honours)', institution: '[Your College], Delhi', year: '2025' },
    { pct: '92%',      degree: 'Class XII / CBSE', institution: 'Delhi Public School, Delhi', year: '2021' },
    { pct: '95%',      degree: 'Class X / CBSE',   institution: 'Delhi Public School, Delhi', year: '2019' },
  ]
  const projects = [
    { name: 'Competitive Analysis — EdTech Sector', bullets: ['Analyzed 5 EdTech firms across pricing, positioning, and unit economics', 'Identified 3 underserved segments; ranked 1st among 14 teams'] },
    { name: 'FMCG Sector Deep-Dive', bullets: ['Modeled revenue trends for 8 listed FMCG players using public filings', 'Co-authored 12-page report; presented to faculty panel of 5 professors'] },
  ]
  const positions = [
    { role: 'Vice President', org: 'Finance & Investment Society, [College]', year: '2023–24' },
    { role: 'Event Head', org: 'Annual Business Conclave', year: '2022–23' },
  ]
  const extras = [
    'Participated in IIM Calcutta Insight Case Competition — top 15 nationally',
    'NSS Volunteer Coordinator — led 3 community drives, 400+ beneficiaries',
  ]
  const sec = (label: string) => (
    <div style={{ borderBottom: '1.5px solid #000', marginBottom: 5, marginTop: 11, paddingBottom: 1 }}>
      <div style={{ fontSize: 10.5, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1 }}>{label}</div>
    </div>
  )
  const tdBase: React.CSSProperties = { border: '1px solid #bbb', padding: '3px 6px', fontSize: 9.5, verticalAlign: 'top' }
  return (
    <div style={{ fontFamily: 'Calibri, Arial, sans-serif', fontSize: 10, lineHeight: 1.5, color: '#000', padding: '22px 26px', background: '#fff', width: 595 }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 17, fontWeight: 'bold', letterSpacing: 1, textTransform: 'uppercase' }}>{RESUME.name}</div>
        <div style={{ fontSize: 9, marginTop: 3 }}>{RESUME.phone} | {RESUME.email} | {RESUME.linkedin} | Delhi</div>
      </div>

      {/* Education — table */}
      {sec('Education')}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 4 }}>
        <thead>
          <tr style={{ background: '#f0f0f0' }}>
            {['%/CGPA', 'Degree / Exam', 'Institution', 'Year'].map(h => (
              <th key={h} style={{ ...tdBase, fontWeight: 'bold', background: '#f0f0f0' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {eduRows.map((r, i) => (
            <tr key={i}>
              <td style={tdBase}>{r.pct}</td>
              <td style={tdBase}>{r.degree}</td>
              <td style={tdBase}>{r.institution}</td>
              <td style={tdBase}>{r.year}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Work Experience */}
      {sec('Work Experience')}
      {RESUME.exp.map((e, i) => (
        <div key={i} style={{ marginBottom: 7 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 'bold' }}>{e.company} | {e.role}</span>
            <span style={{ fontSize: 9.5 }}>{e.duration}</span>
          </div>
          {e.bullets.map((b, j) => <div key={j} style={{ paddingLeft: 12 }}>• {b}</div>)}
        </div>
      ))}

      {/* Academic Projects — two-column table */}
      {sec('Academic Projects')}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 4 }}>
        <tbody>
          {projects.map((p, i) => (
            <tr key={i} style={{ verticalAlign: 'top' }}>
              <td style={{ ...tdBase, width: '28%', fontWeight: 'bold' }}>{p.name}</td>
              <td style={tdBase}>{p.bullets.map((b, j) => <div key={j}>• {b}</div>)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Positions of Responsibility */}
      {sec('Positions of Responsibility')}
      {positions.map((p, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
          <span><strong>{p.role}</strong>, {p.org}</span>
          <span style={{ fontSize: 9.5 }}>{p.year}</span>
        </div>
      ))}

      {/* Extra-Curriculars */}
      {sec('Extra-Curriculars')}
      {extras.map((e, i) => <div key={i} style={{ paddingLeft: 12 }}>• {e}</div>)}
    </div>
  )
}

function StartupResume() {
  return (
    <div style={{ fontFamily: 'DM Sans, Inter, sans-serif', fontSize: 10.5, lineHeight: 1.6, color: '#121212', padding: '24px 28px', background: '#fff', width: 595 }}>
      <div style={{ borderLeft: '4px solid #A9BCFF', paddingLeft: 12, marginBottom: 14 }}>
        <div style={{ fontSize: 22, fontWeight: 800, color: '#121212' }}>{RESUME.name}</div>
        <div style={{ fontSize: 10, color: '#475569', marginTop: 2 }}>{RESUME.phone} · {RESUME.email} · {RESUME.linkedin}</div>
      </div>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#2B50E8', marginBottom: 6 }}>Education</div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700 }}>{RESUME.college}</span>
          <span style={{ color: '#475569' }}>{RESUME.grad}</span>
        </div>
        <div style={{ color: '#475569' }}>{RESUME.degree} · CGPA: {RESUME.cgpa}</div>
      </div>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#2B50E8', marginBottom: 6 }}>Experience</div>
      {RESUME.exp.map((e, i) => (
        <div key={i} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 700 }}>{e.company}</span>
            <span style={{ color: '#475569' }}>{e.duration}</span>
          </div>
          <div style={{ color: '#64748b' }}>{e.role}</div>
          {e.bullets.map((b, j) => <div key={j} style={{ paddingLeft: 10 }}>· {b}</div>)}
        </div>
      ))}
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#2B50E8', marginBottom: 6 }}>Projects</div>
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontWeight: 700 }}>{RESUME.project.name} <span style={{ fontWeight: 400, color: '#64748b' }}>| {RESUME.project.context}</span></div>
        {RESUME.project.bullets.map((b, i) => <div key={i} style={{ paddingLeft: 10 }}>· {b}</div>)}
      </div>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#2B50E8', marginBottom: 8 }}>Skills</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {RESUME.skills.split(',').map((s, i) => (
          <span key={i} style={{ padding: '2px 8px', borderRadius: 100, background: '#DCE4FF', border: '1px solid #A9BCFF', fontSize: 9.5, color: '#2B50E8', fontWeight: 600 }}>{s.trim()}</span>
        ))}
      </div>
      <div style={{ marginTop: 8 }}><span style={{ fontWeight: 700 }}>Languages:</span> {RESUME.languages}</div>
    </div>
  )
}

function FinanceResume() {
  return (
    <div style={{ fontFamily: 'Georgia, serif', fontSize: 10.5, lineHeight: 1.5, color: '#000', padding: '24px 28px', background: '#fff', width: 595 }}>
      <div style={{ textAlign: 'center', marginBottom: 10 }}>
        <div style={{ fontSize: 20, fontWeight: 'bold', color: '#121212' }}>{RESUME.name}</div>
        <div style={{ fontSize: 10, color: '#444', marginTop: 4 }}>{RESUME.phone} · {RESUME.email} · {RESUME.linkedin}</div>
      </div>
      <div style={{ background: '#F4EFE4', border: '1px solid var(--line)', borderRadius: 4, padding: '6px 10px', marginBottom: 12, marginTop: 6 }}>
        <div style={{ fontSize: 9.5, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1, color: '#121212', marginBottom: 4 }}>Key Tools &amp; Skills</div>
        <div style={{ fontSize: 10 }}>{RESUME.skills}</div>
      </div>
      <div style={{ borderBottom: '2px solid var(--line)', marginBottom: 6 }}>
        <div style={{ fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1.5, color: '#121212' }}>Education</div>
      </div>
      <div style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 'bold' }}>{RESUME.college}</span>
          <span>{RESUME.grad}</span>
        </div>
        <div>{RESUME.degree} · CGPA: {RESUME.cgpa}</div>
      </div>
      <div style={{ borderBottom: '2px solid var(--line)', marginBottom: 6 }}>
        <div style={{ fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1.5, color: '#121212' }}>Experience</div>
      </div>
      {RESUME.exp.map((e, i) => (
        <div key={i} style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 'bold' }}>{e.company}</span>
            <span>{e.duration}</span>
          </div>
          <div style={{ fontStyle: 'italic' }}>{e.role}</div>
          {e.bullets.map((b, j) => <div key={j} style={{ paddingLeft: 10 }}>— {b}</div>)}
        </div>
      ))}
      <div style={{ borderBottom: '2px solid var(--line)', marginBottom: 6 }}>
        <div style={{ fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 1.5, color: '#121212' }}>Projects</div>
      </div>
      <div>
        <div style={{ fontWeight: 'bold' }}>{RESUME.project.name} <span style={{ fontWeight: 'normal' }}>| {RESUME.project.context}</span></div>
        {RESUME.project.bullets.map((b, i) => <div key={i} style={{ paddingLeft: 10 }}>— {b}</div>)}
      </div>
      <div style={{ marginTop: 8 }}><span style={{ fontWeight: 'bold' }}>Languages:</span> {RESUME.languages}</div>
    </div>
  )
}

function MarketingResume() {
  return (
    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10.5, lineHeight: 1.6, color: '#121212', padding: '24px 28px', background: '#fff', width: 595 }}>
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 900, color: '#121212', letterSpacing: -0.5 }}>{RESUME.name}</div>
        <div style={{ display: 'flex', gap: 16, fontSize: 10, color: '#6b7280', marginTop: 4, flexWrap: 'wrap' }}>
          <span>{RESUME.phone}</span>
          <span>{RESUME.email}</span>
          <span>{RESUME.linkedin}</span>
        </div>
      </div>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#1D3AB5', marginBottom: 6 }}>Education</div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700 }}>{RESUME.college}</span>
          <span style={{ color: '#6b7280' }}>{RESUME.grad}</span>
        </div>
        <div style={{ color: '#4b5563' }}>{RESUME.degree} · CGPA: {RESUME.cgpa}</div>
      </div>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#1D3AB5', marginBottom: 6 }}>Experience</div>
      {RESUME.exp.map((e, i) => (
        <div key={i} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 700 }}>{e.company}</span>
            <span style={{ color: '#6b7280' }}>{e.duration}</span>
          </div>
          <div style={{ color: '#6b7280' }}>{e.role}</div>
          {e.bullets.map((b, j) => <div key={j} style={{ paddingLeft: 10 }}>• {b}</div>)}
        </div>
      ))}
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#1D3AB5', marginBottom: 6 }}>Projects</div>
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontWeight: 700 }}>{RESUME.project.name} <span style={{ fontWeight: 400, color: '#6b7280' }}>| {RESUME.project.context}</span></div>
        {RESUME.project.bullets.map((b, i) => <div key={i} style={{ paddingLeft: 10 }}>• {b}</div>)}
      </div>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: '#1D3AB5', marginBottom: 6 }}>Skills &amp; Tools</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 16px' }}>
        {RESUME.skills.split(',').map((s, i) => (
          <div key={i} style={{ fontSize: 10 }}>• {s.trim()}</div>
        ))}
      </div>
      <div style={{ marginTop: 8 }}><span style={{ fontWeight: 700 }}>Languages:</span> {RESUME.languages}</div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   TEMPLATE DATA
───────────────────────────────────────────── */
type TemplateItem = {
  id: number
  name: string
  badge: 'FREE' | 'PREMIUM'
  domain: string
  style: string
  tags: string[]
  description: string
  useLink?: string
  Render: () => React.ReactElement
}

const TEMPLATES: TemplateItem[] = [
  { id: 1, name: 'LSE Format', badge: 'FREE', domain: 'Consulting', style: 'Classic', tags: ['All backgrounds', 'Consulting & Finance', 'Classic'], description: 'Clean single-column serif format. Universally respected by Indian and global recruiters.', useLink: '/resources/resume-builder', Render: LSEResume },
  { id: 2, name: 'IIM Format', badge: 'PREMIUM', domain: 'Consulting', style: 'Structured', tags: ['Commerce & MBA', 'Big 4 & Consulting', 'Structured'], description: 'The gold standard for Indian business school applications.', Render: IIMResume },
  { id: 3, name: 'Finance & Ops Format', badge: 'PREMIUM', domain: 'Finance', style: 'Classic', tags: ['Commerce & BBA', 'Finance & Operations', 'ATS-friendly'], description: 'Table-based education, two-column projects, POR section. ATS-safe and widely used across commerce colleges.', Render: FinanceOpsResume },
  { id: 4, name: "Startup & Founder's Office", badge: 'PREMIUM', domain: "Founder's Office", style: 'Modern', tags: ['Startup roles', "Founder's Office & BD", 'Modern'], description: "For growth-stage startups and Founder's Office roles. Clean sans-serif with personality.", Render: StartupResume },
  { id: 5, name: 'Finance & FP&A', badge: 'PREMIUM', domain: 'Finance', style: 'Classic', tags: ['Finance backgrounds', 'FP&A & Investment', 'Numbers-forward'], description: 'Designed for finance-heavy roles. Skills and tools section prominently placed.', Render: FinanceResume },
  { id: 6, name: 'Marketing & BD', badge: 'PREMIUM', domain: 'Marketing', style: 'Modern', tags: ['Marketing & BD', 'D2C & Startups', 'Dynamic'], description: 'For marketing, content, and BD roles where tools and campaigns matter.', Render: MarketingResume },
]

const DOMAIN_FILTERS = ['All', 'Consulting', 'Finance', "Founder's Office", 'Marketing', 'Operations']
const STYLE_FILTERS  = ['All', 'Classic', 'Modern', 'Structured']

/* ─────────────────────────────────────────────
   PAGE
───────────────────────────────────────────── */
export default function ResumeTemplatesPage() {
  const [fullyUnlocked, setFullyUnlocked]   = useState(false)
  const [showPopup, setShowPopup]           = useState(false)
  const [previewIdx, setPreviewIdx]         = useState<number | null>(null)
  const [domainFilter, setDomainFilter]     = useState('All')
  const [styleFilter, setStyleFilter]       = useState('All')
  const [compareMode, setCompareMode]       = useState(false)
  const [compareSelected, setCompareSelected] = useState<number[]>([])
  const [showCompareModal, setShowCompareModal] = useState(false)

  useEffect(() => {
    setFullyUnlocked(localStorage.getItem('resourcePackUnlocked') === 'true')
    refreshResourceAccess().then(r => { if (r) setFullyUnlocked(r.full) })
  }, [])

  // Keyboard nav for preview modal
  useEffect(() => {
    if (previewIdx === null) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewIdx(null)
      if (e.key === 'ArrowRight') setPreviewIdx(i => i !== null ? (i + 1) % TEMPLATES.length : null)
      if (e.key === 'ArrowLeft')  setPreviewIdx(i => i !== null ? (i - 1 + TEMPLATES.length) % TEMPLATES.length : null)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [previewIdx])

  const isLocked = (t: TemplateItem) => t.badge === 'PREMIUM' && !fullyUnlocked

  const filteredTemplates = TEMPLATES.filter(t => {
    if (domainFilter !== 'All' && t.domain !== domainFilter) return false
    if (styleFilter  !== 'All' && t.style  !== styleFilter)  return false
    return true
  })

  const toggleCompare = (idx: number) => {
    setCompareSelected(prev => {
      if (prev.includes(idx)) return prev.filter(i => i !== idx)
      if (prev.length >= 2)   return [prev[1], idx]
      return [...prev, idx]
    })
  }


  const previewT = previewIdx !== null ? TEMPLATES[previewIdx] : null
  const [cmpA, cmpB] = compareSelected.length === 2
    ? [TEMPLATES[compareSelected[0]], TEMPLATES[compareSelected[1]]]
    : [null, null]

  return (
    <main className="bc" style={{ minHeight: '100vh', fontFamily: 'var(--body)' }}>
      <BrandStyles />
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        a{text-decoration:none;color:inherit}

        .template-card{
          background:#FFFFFF;border:1px solid var(--line);
          border-radius:20px;overflow:hidden;
          transition:border-color 0.2s,box-shadow 0.2s,transform 0.2s,opacity 0.2s;
          display:flex;flex-direction:column;
        }
        .template-card:hover{border-color:#A9BCFF;box-shadow:0 8px 32px rgba(18,18,18,0.1)}
        .template-card.locked-card{border-color:var(--line)}
        .template-card.dimmed{opacity:0.35}
        .template-card.compare-selected{border:2px solid var(--brand);box-shadow:0 0 0 3px rgba(18,18,18,0.1)}

        .preview-thumbnail{
          width:100%;height:260px;overflow:hidden;background:#f0f0f0;
          position:relative;flex-shrink:0;cursor:pointer;
        }
        .preview-thumbnail-inner{
          position:absolute;top:0;left:0;
          transform-origin:top left;
          transform:scale(0.35);
          width:calc(100% / 0.35);
        }
        .thumb-overlay{
          position:absolute;inset:0;
          background:transparent;
          display:flex;align-items:center;justify-content:center;
          transition:background 0.2s;
          pointer-events:none;
        }
        .preview-thumbnail:hover .thumb-overlay{background:rgba(18,18,18,0.45);pointer-events:auto}
        .thumb-overlay-text{
          color:#fff;font-size:14px;font-weight:700;
          opacity:0;transition:opacity 0.2s;letter-spacing:0.5px;
        }
        .preview-thumbnail:hover .thumb-overlay-text{opacity:1}

        .badge-free{
          position:absolute;top:10px;right:10px;
          padding:3px 10px;border-radius:100px;
          background:var(--green);color:#fff;
          font-size:10px;font-weight:800;letter-spacing:0.5px;
        }
        .badge-premium{
          position:absolute;top:10px;right:10px;
          padding:3px 10px;border-radius:100px;
          background:var(--brand);color:#fff;
          font-size:10px;font-weight:800;letter-spacing:0.5px;
        }

        .tag-pill{
          padding:4px 10px;border-radius:100px;
          background:var(--tint);border:1px solid var(--line);
          color:var(--ink2);font-size:11px;font-weight:600;white-space:nowrap;
        }

        .filter-pill{
          padding:7px 16px;border-radius:100px;
          font-size:12px;font-weight:700;
          cursor:pointer;border:1px solid var(--line);
          background:transparent;color:var(--ink2);
          font-family:var(--body);transition:all 0.15s;white-space:nowrap;
        }
        .filter-pill:hover{background:var(--tint);color:var(--ink)}
        .filter-pill.active{background:var(--brand-soft);border-color:#A9BCFF;color:var(--brand)}
        .filter-pill.compare-active{background:#FEF3C7;border-color:#F5C66B;color:#B45309}

        .action-btn{
          display:inline-flex;align-items:center;justify-content:center;
          padding:9px 18px;border-radius:10px;
          font-size:13px;font-weight:700;font-family:var(--body);
          cursor:pointer;transition:all 0.15s;border:none;flex:1;
        }
        .action-btn-primary{background:var(--brand);color:#fff;box-shadow:0 2px 12px rgba(18,18,18,0.1)}
        .action-btn-primary:hover{opacity:0.9}
        .action-btn-outline{background:transparent;border:1px solid var(--line) !important;color:var(--ink2)}
        .action-btn-outline:hover{background:var(--tint);color:var(--ink)}
        .action-btn-lock{background:var(--tint);border:1px solid var(--line) !important;color:#8A8478;cursor:pointer}
        .action-btn-lock:hover{background:var(--brand-soft);border-color:#A9BCFF !important;color:var(--brand)}

        .modal-overlay{
          position:fixed;inset:0;z-index:1000;
          background:rgba(251,248,241,0.94);backdrop-filter:blur(8px);
          display:flex;align-items:center;justify-content:center;padding:20px;
        }
        .modal-card{
          background:#fff;border-radius:16px;overflow:hidden;
          max-width:700px;width:100%;max-height:90vh;
          display:flex;flex-direction:column;position:relative;
        }
        .modal-body{overflow-y:auto;flex:1;padding:0}
        .modal-footer{
          background:#fff;border-top:1px solid #e5e7eb;
          padding:16px 24px;display:flex;gap:10px;
          align-items:center;justify-content:space-between;flex-wrap:wrap;
        }
        .modal-nav-btn{
          position:absolute;top:50%;transform:translateY(-50%);
          width:40px;height:40px;border-radius:50%;
          background:rgba(18,18,18,0.45);border:1px solid var(--line);
          color:var(--ink);font-size:18px;cursor:pointer;
          display:flex;align-items:center;justify-content:center;
          z-index:10;transition:background 0.15s;
        }
        .modal-nav-btn:hover{background:rgba(18,18,18,0.45)}
        .modal-nav-prev{left:-52px}
        .modal-nav-next{right:-52px}

        .compare-modal{
          background:#FFFFFF;border-radius:20px;overflow:auto;
          max-width:1200px;width:100%;max-height:90vh;
          display:flex;flex-direction:column;
        }

        .unlock-banner{
          display:flex;align-items:center;justify-content:space-between;
          flex-wrap:wrap;gap:10px;
          background:var(--brand-soft);border:1px solid #A9BCFF;
          border-radius:10px;padding:10px 16px;margin-bottom:24px;
        }
        .unlock-banner-btn{
          padding:5px 14px;border-radius:100px;
          background:var(--brand-soft);border:1px solid #A9BCFF;
          color:var(--brand);font-size:12px;font-weight:700;cursor:pointer;
          font-family:var(--body);
        }
        .unlock-banner-btn:hover{background:var(--brand-soft)}

        .filter-scroll::-webkit-scrollbar{display:none}

        @media(max-width:900px){.template-grid{grid-template-columns:repeat(2,1fr) !important}}
        @media(max-width:580px){
          .template-grid{grid-template-columns:1fr !important}
          .top-bar-title{display:none}
          .modal-nav-prev{left:-8px}.modal-nav-next{right:-8px}
        }
      `}</style>

      <UnlockPopup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        onEmailUnlock={() => {}}
        resourceName="Resume Templates"
        localStorageKey="resumeTemplates"
        showEmailOption={false}
        emailAlreadySubmitted={false}
      />

      {/* ── PREVIEW MODAL ── */}
      {previewT && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setPreviewIdx(null) }}>
          <button className="modal-nav-btn modal-nav-prev" onClick={() => setPreviewIdx(i => i !== null ? (i - 1 + TEMPLATES.length) % TEMPLATES.length : null)}>‹</button>
          <div className="modal-card">
            <div style={{ background: '#FFFFFF', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: '#121212' }}>{previewT.name}</span>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 9px', borderRadius: 100, background: previewT.badge === 'FREE' ? '#DDF3E6' : '#DCE4FF', border: `1px solid ${previewT.badge === 'FREE' ? '#DDF3E6' : '#DCE4FF'}`, color: previewT.badge === 'FREE' ? '#0F7A55' : '#2B50E8' }}>{previewT.badge}</span>
                <span style={{ fontSize: 11, color: '#8A8478' }}>{(previewIdx ?? 0) + 1} / {TEMPLATES.length}</span>
              </div>
              <button onClick={() => setPreviewIdx(null)} style={{ background: 'none', border: 'none', color: '#57534B', fontSize: 22, cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <div className="modal-body"><previewT.Render /></div>
            <div className="modal-footer">
              <div>
                <div style={{ fontSize: 12, color: '#374151', fontWeight: 600, marginBottom: 2 }}>{previewT.name}</div>
                <div style={{ display: 'flex', gap: 6 }}>{previewT.tags.map(tag => <span key={tag} style={{ fontSize: 10, color: '#6b7280', background: '#f3f4f6', padding: '2px 8px', borderRadius: 100 }}>{tag}</span>)}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {previewT.badge === 'FREE' ? (
                  <a href="/resources/resume-builder" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', borderRadius: 10, background: '#2B50E8', color: '#fff', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
                    Use This Template →
                  </a>
                ) : (
                  <button onClick={() => { setPreviewIdx(null); setShowPopup(true) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', borderRadius: 10, background: '#121212', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', cursor: 'pointer', fontFamily: "var(--body)" }}>
                    Unlock All — ₹299 →
                  </button>
                )}
              </div>
            </div>
          </div>
          <button className="modal-nav-btn modal-nav-next" onClick={() => setPreviewIdx(i => i !== null ? (i + 1) % TEMPLATES.length : null)}>›</button>
        </div>
      )}

      {/* ── COMPARE MODAL ── */}
      {showCompareModal && cmpA && cmpB && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowCompareModal(false) }}>
          <div className="compare-modal" style={{ padding: 0 }}>
            <div style={{ background: '#FBF8F1', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line)', flexShrink: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#121212' }}>Comparing: <span style={{ color: '#2B50E8' }}>{cmpA.name}</span> vs <span style={{ color: '#B45309' }}>{cmpB.name}</span></div>
              <button onClick={() => setShowCompareModal(false)} style={{ background: 'none', border: 'none', color: '#57534B', fontSize: 22, cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, overflow: 'auto', flex: 1 }}>
              <div style={{ borderRight: '1px solid var(--line)', padding: '12px 0' }}>
                <div style={{ textAlign: 'center', padding: '8px 16px 12px', fontSize: 13, fontWeight: 700, color: '#2B50E8', background: '#DCE4FF' }}>{cmpA.name}</div>
                <cmpA.Render />
              </div>
              <div style={{ padding: '12px 0' }}>
                <div style={{ textAlign: 'center', padding: '8px 16px 12px', fontSize: 13, fontWeight: 700, color: '#B45309', background: '#FEF3C7' }}>{cmpB.name}</div>
                <cmpB.Render />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TOP BAR ── */}
      <div style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(251,248,241,0.94)', backdropFilter: 'blur(16px)', borderBottom: '1px solid var(--line)', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <a href="/" className="bc-logo" style={{ flexShrink: 0 }}><span className="bc-logo-mark">B</span>Beyond Campus</a>
        <span className="top-bar-title" style={{ fontSize: 13, fontWeight: 600, color: '#57534B' }}>Resume Templates · 6 formats</span>
        <a href="/resources/resume-builder" style={{ flexShrink: 0, padding: '8px 16px', borderRadius: 8, border: '1px solid #A9BCFF', background: '#DCE4FF', color: '#2B50E8', fontSize: 13, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}>Try Builder →</a>
      </div>

      {/* ── HERO ── */}
      <section style={{ padding: '64px 20px 48px', textAlign: 'center', maxWidth: 800, margin: '0 auto' }}>
        <div className="bc-label" style={{ justifyContent: 'center' }}><span className="bc-live" aria-hidden />Free resource · Resume templates</div>
        <h1 className="bc-h1" style={{ fontSize: 'clamp(42px,6.4vw,80px)' }}>6 formats. <span className="bc-mark">Pick yours.</span> Build it.</h1>
        <p className="bc-lead" style={{ margin: '0 auto 22px' }}>
          Real resume formats used by students who cracked consulting, finance, Founder&apos;s Office and startup roles off campus. ATS-safe, one page.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 26 }}>
          {['6 templates', 'ATS-safe', 'Edit in the free builder'].map(l => <span key={l} className="bc-chip bc-chip-blue">{l}</span>)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 30 }}>
          <a href="/resources/resume-builder" className="bc-btn bc-btn-outline">Open the free resume builder →</a>
        </div>
        <UnlockMeter unlocked={fullyUnlocked ? TEMPLATES.length : TEMPLATES.filter(t => !isLocked(t)).length} total={TEMPLATES.length} noun="templates" onPack={() => setShowPopup(true)} paid={fullyUnlocked} />
        <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center' }}><FaceProof compact /></div>
      </section>

      {/* ── FILTER + COMPARE BAR ── */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 32px' }}>

        {/* Domain filters */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: '#8A8478', marginBottom: 8 }}>Domain</div>
          <div className="filter-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {DOMAIN_FILTERS.map(d => (
              <button key={d} className={`filter-pill${domainFilter === d ? ' active' : ''}`} onClick={() => setDomainFilter(d)}>{d}</button>
            ))}
          </div>
        </div>

        {/* Style filters + Compare toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase', color: '#8A8478', marginBottom: 8 }}>Style</div>
            <div className="filter-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
              {STYLE_FILTERS.map(s => (
                <button key={s} className={`filter-pill${styleFilter === s ? ' active' : ''}`} onClick={() => setStyleFilter(s)}>{s}</button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
            <button
              className={`filter-pill${compareMode ? ' compare-active' : ''}`}
              onClick={() => { setCompareMode(m => !m); setCompareSelected([]) }}
            >
              {compareMode ? '✓ Compare mode' : 'Compare templates'}
            </button>
            {compareMode && compareSelected.length === 2 && (
              <button
                onClick={() => setShowCompareModal(true)}
                style={{ padding: '7px 16px', borderRadius: 100, background: '#2B50E8', border: '1px solid var(--brand)', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: "var(--body)", whiteSpace: 'nowrap' }}
              >
                Compare Selected →
              </button>
            )}
            {compareMode && <span style={{ fontSize: 12, color: '#8A8478' }}>Select 2 templates</span>}
          </div>
        </div>
      </div>

      {/* ── TEMPLATE GRID ── */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 100px' }}>
        <div className="template-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 24 }}>
          {TEMPLATES.map((t, idx) => {
            const locked        = isLocked(t)
            const passesFilter  = (domainFilter === 'All' || t.domain === domainFilter) && (styleFilter === 'All' || t.style === styleFilter)
            const isCompareSelected = compareSelected.includes(idx)
            return (
              <div
                key={t.id}
                className={[
                  'template-card',
                  locked ? 'locked-card' : '',
                  !passesFilter ? 'dimmed' : '',
                  isCompareSelected ? 'compare-selected' : '',
                ].filter(Boolean).join(' ')}
                onClick={compareMode ? () => toggleCompare(idx) : undefined}
              >
                {/* Thumbnail */}
                <div
                  className="preview-thumbnail"
                  onClick={compareMode ? undefined : () => setPreviewIdx(idx)}
                >
                  <div className="preview-thumbnail-inner"><t.Render /></div>
                  <div className="thumb-overlay">
                    <span className="thumb-overlay-text">{compareMode ? (isCompareSelected ? '✓ Selected' : '+ Compare') : '↗ Preview'}</span>
                  </div>
                  <span className={t.badge === 'FREE' ? 'badge-free' : 'badge-premium'}>{t.badge}</span>
                  {locked && !compareMode && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(251,248,241,0.72)', backdropFilter: 'blur(3px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }} onClick={e => { e.stopPropagation(); setShowPopup(true) }}>
                      <div style={{ fontSize: 22 }}>🔒</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#121212' }}>Unlock to preview</div>
                    </div>
                  )}
                </div>

                {/* Card body */}
                <div style={{ padding: '18px 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: '#121212', flex: 1, letterSpacing: -0.3 }}>{t.name}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {t.tags.map(tag => <span key={tag} className="tag-pill">{tag}</span>)}
                  </div>
                  <p style={{ fontSize: 13, color: '#57534B', lineHeight: 1.7, margin: 0 }}>{t.description}</p>
                  {!compareMode && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 4 }}>
                      <button className="action-btn action-btn-outline" onClick={() => setPreviewIdx(idx)}>Full Preview</button>
                      {t.badge === 'FREE' ? (
                        <a href="/resources/resume-builder" className="action-btn action-btn-primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>Use Template →</a>
                      ) : locked ? (
                        <button className="action-btn action-btn-lock" onClick={() => setShowPopup(true)}>🔒 Unlock · ₹299</button>
                      ) : (
                        <button className="action-btn action-btn-primary" onClick={() => setPreviewIdx(idx)}>Use Template →</button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <ResumeTemplatesExplainer />

      {/* ── BOTTOM CTA ── */}
      <section style={{ borderTop: '1px solid var(--line)', padding: '64px 24px 80px', textAlign: 'center' }}>
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--display)', fontSize: 'clamp(22px,4vw,34px)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.2, marginBottom: 14 }}>
            The format is just the start.<br /><span style={{ color: '#57534B' }}>Get the full strategy.</span>
          </div>
          <p style={{ fontSize: 15, color: '#57534B', lineHeight: 1.8, marginBottom: 32 }}>Pair your template with the resume guide and a structured off-campus strategy.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/resources/resume-guide" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '13px 26px', borderRadius: 100, background: '#DCE4FF', border: '1.5px solid #A9BCFF', color: '#2B50E8', fontWeight: 700, fontSize: 14 }}>Read the Resume Guide →</a>
            <a href="/summer" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '13px 26px', borderRadius: 100, background: '#121212', color: 'white', fontWeight: 700, fontSize: 14, boxShadow: '0 0 24px rgba(18,18,18,0.1)' }}>Join Summer Program →</a>
          </div>
        </div>
      </section>
      {!fullyUnlocked && (
        <div className="bc-mbar">
          <button className="bc-btn bc-btn-primary" style={{ flex: 1 }} onClick={() => setShowPopup(true)}>Unlock everything · ₹299</button>
        </div>
      )}
    </main>
  )
}
