'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  type CampusState, type Company, type Contact, type Institution, type Outreach, type Status, type Tier,
  STATUS_LABEL, uid, normName, companyKeys, followupDue, composeUrl, checkLinks, toCsv, daysSince,
} from '@/lib/campus/types'
import { SECTORS, CHRIST_CAMPUSES, initialState, blankInstitution } from '@/lib/campus/seed'

const KEY = 'bc-campus-connect-v1'
const TARGET_PER_SECTOR = 100
const sectorOf = (k: string) => SECTORS.find(s => s.key === k)
const sectorLabel = (k: string) => sectorOf(k)?.label || 'Other'

function load(): CampusState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as CampusState
      if (s?.version === 1 && Array.isArray(s.companies)) return s
    }
  } catch { /* fall through to fresh state */ }
  return initialState()
}

async function api<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`)
  return json as T
}

function download(name: string, text: string, type = 'text/csv') {
  const blob = new Blob([type === 'text/csv' ? '﻿' + text : text], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

const TIER_INFO: Record<Tier, { label: string; cls: string; tip: string }> = {
  A: { label: 'A · Peer campus', cls: 'cc-tier-a', tip: 'Recruited at a peer college (from a placement report)' },
  B: { label: 'B · Verified', cls: 'cc-tier-b', tip: 'Fresher openings checked by you' },
  C: { label: 'C · Verify', cls: 'cc-tier-c', tip: 'Likely fit, not yet verified' },
}

type Tab = 'overview' | 'companies' | 'outreach' | 'add' | 'institution'

export default function CampusApp({ hunter, email }: { hunter: boolean; email: string }) {
  const [state, setState] = useState<CampusState>(load)
  const [tab, setTab] = useState<Tab>('overview')
  const [toast, setToast] = useState('')

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const inst = state.institutions.find(i => i.id === state.activeId) || state.institutions[0]
  const outreach = useMemo(() => state.outreach[inst.id] || {}, [state.outreach, inst.id])
  const companies = useMemo(() => state.companies.filter(c => inst.sectors.includes(c.sector)), [state.companies, inst.sectors])

  const updateCompany = (id: string, patch: Partial<Company> | ((c: Company) => Partial<Company>)) =>
    setState(s => ({ ...s, companies: s.companies.map(c => c.id === id ? { ...c, ...(typeof patch === 'function' ? patch(c) : patch) } : c) }))

  const updateOutreach = (companyId: string, patch: Partial<Outreach> | ((o: Outreach) => Partial<Outreach>)) =>
    setState(s => {
      const forInst = s.outreach[inst.id] || {}
      const cur: Outreach = forInst[companyId] || { status: 'queued', step: 0, history: [] }
      const next = { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) }
      return { ...s, outreach: { ...s.outreach, [inst.id]: { ...forInst, [companyId]: next } } }
    })

  const addCompanies = (list: Omit<Company, 'id' | 'contacts'>[]) => {
    const seen = new Set(state.companies.flatMap(companyKeys))
    const fresh: Company[] = []
    for (const c of list) {
      const keys = companyKeys(c)
      if (!normName(c.name) || keys.some(k => seen.has(k))) continue
      keys.forEach(k => seen.add(k))
      fresh.push({ ...c, id: uid(), contacts: [] })
    }
    if (fresh.length) setState(s => ({ ...s, companies: [...s.companies, ...fresh] }))
    setToast(fresh.length ? `Added ${fresh.length} compan${fresh.length === 1 ? 'y' : 'ies'}` : 'All of those are already in your list')
    return fresh.length
  }

  const ctx: Ctx = { state, setState, inst, companies, outreach, updateCompany, updateOutreach, addCompanies, setToast, hunter, setTab }

  const due = companies.filter(c => followupDue(outreach[c.id])).length

  return (
    <div className="cc">
      <style>{CSS}</style>
      <header className="cc-top">
        <div className="bc-wrap cc-top-in">
          <Link href="/" className="bc-logo"><span className="bc-logo-mark">B</span><span className="cc-hide-sm">Beyond Campus</span></Link>
          <span className="cc-product">Campus Connect</span>
          <div style={{ flex: 1 }} />
          <select className="cc-input cc-inst-pick" value={inst.id} onChange={e => setState(s => ({ ...s, activeId: e.target.value }))} aria-label="Institution">
            {state.institutions.map(i => <option key={i.id} value={i.id}>{i.name || 'Untitled'}{i.campus ? ` · ${i.campus.split(',')[0]}` : ''}</option>)}
          </select>
        </div>
        <nav className="bc-wrap cc-tabs">
          {([
            ['overview', 'Overview'], ['companies', 'Companies'], ['outreach', `Outreach${due ? ` · ${due} due` : ''}`], ['add', 'Add companies'], ['institution', 'Institution'],
          ] as [Tab, string][]).map(([k, l]) => (
            <button key={k} className={`cc-tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </nav>
      </header>

      <main className="bc-wrap cc-main">
        {tab === 'overview' && <Overview ctx={ctx} />}
        {tab === 'companies' && <Companies ctx={ctx} />}
        {tab === 'outreach' && <OutreachTab ctx={ctx} />}
        {tab === 'add' && <AddCompanies ctx={ctx} />}
        {tab === 'institution' && <InstitutionTab ctx={ctx} email={email} />}
      </main>

      {toast && <div className="cc-toast" role="status">{toast}</div>}
    </div>
  )
}

type Ctx = {
  state: CampusState
  setState: React.Dispatch<React.SetStateAction<CampusState>>
  inst: Institution
  companies: Company[]
  outreach: Record<string, Outreach>
  updateCompany: (id: string, patch: Partial<Company> | ((c: Company) => Partial<Company>)) => void
  updateOutreach: (companyId: string, patch: Partial<Outreach> | ((o: Outreach) => Partial<Outreach>)) => void
  addCompanies: (list: Omit<Company, 'id' | 'contacts'>[]) => number
  setToast: (s: string) => void
  hunter: boolean
  setTab: (t: Tab) => void
}

/* ───────────────────────────── Overview ───────────────────────────── */

function Overview({ ctx }: { ctx: Ctx }) {
  const { inst, companies, outreach, setTab } = ctx
  const st = (c: Company) => outreach[c.id]?.status || 'queued'
  const sentLike: Status[] = ['sent', 'replied', 'interested', 'confirmed', 'declined']
  const repliedLike: Status[] = ['replied', 'interested', 'confirmed', 'declined']

  const kpis = [
    { n: companies.length, l: 'Companies in plan' },
    { n: companies.filter(c => c.tier !== 'C').length, l: 'Verified (A + B)' },
    { n: companies.filter(c => c.contacts.length).length, l: 'With HR contacts' },
    { n: companies.filter(c => sentLike.includes(st(c))).length, l: 'Invites sent' },
    { n: companies.filter(c => repliedLike.includes(st(c))).length, l: 'Replies' },
    { n: companies.filter(c => ['interested', 'confirmed'].includes(st(c))).length, l: 'Interested', hi: true },
  ]
  const due = companies.filter(c => followupDue(outreach[c.id])).length
  const ready = companies.filter(c => c.contacts.length && st(c) === 'queued').length
  const noContacts = companies.filter(c => !c.contacts.length).length
  const unverified = companies.filter(c => c.tier === 'C').length

  return (
    <div>
      <div className="bc-label">{inst.name || 'Your institution'}{inst.campus ? ` · ${inst.campus}` : ''}</div>
      <h1 className="bc-h3 cc-h1">Bring <span className="bc-mark">{TARGET_PER_SECTOR} recruiters per sector</span> to campus.</h1>
      {!inst.placementHead && (
        <div className="cc-note">Add the placement officer&apos;s name, email and batch details on the <button className="bc-textlink" onClick={() => setTab('institution')}>Institution</button> tab first. The AI writes every email from those facts only.</div>
      )}

      <div className="cc-kpis">
        {kpis.map(k => (
          <div key={k.l} className={`cc-kpi${k.hi ? ' hi' : ''}`}><b>{k.n}</b><span>{k.l}</span></div>
        ))}
      </div>

      <div className="cc-next">
        {[
          { n: due, t: 'follow-ups due today', b: 'Send follow-ups', go: 'outreach' as Tab },
          { n: ready, t: 'companies ready for an invite', b: 'Draft invites', go: 'outreach' as Tab },
          { n: noContacts, t: 'companies still need an HR contact', b: 'Find contacts', go: 'companies' as Tab },
          { n: unverified, t: 'companies to verify for fresher hiring', b: 'Verify', go: 'companies' as Tab },
        ].filter(x => x.n).map(x => (
          <div key={x.t} className="cc-next-row">
            <span><b>{x.n}</b> {x.t}</span>
            <button className="bc-btn bc-btn-outline bc-btn-sm" onClick={() => setTab(x.go)}>{x.b}</button>
          </div>
        ))}
      </div>

      <h2 className="cc-h2">By sector</h2>
      <div className="cc-table-wrap">
        <table className="cc-table">
          <thead><tr><th>Sector</th><th>Companies</th><th>Verified</th><th>Contacts</th><th>Sent</th><th>Replied</th><th>Interested</th><th style={{ width: 180 }}>Progress to {TARGET_PER_SECTOR}</th></tr></thead>
          <tbody>
            {SECTORS.filter(s => inst.sectors.includes(s.key)).map(s => {
              const list = companies.filter(c => c.sector === s.key)
              const pct = Math.min(100, Math.round((list.length / TARGET_PER_SECTOR) * 100))
              return (
                <tr key={s.key}>
                  <td><b>{s.label}</b></td>
                  <td>{list.length}</td>
                  <td>{list.filter(c => c.tier !== 'C').length}</td>
                  <td>{list.filter(c => c.contacts.length).length}</td>
                  <td>{list.filter(c => sentLike.includes(st(c))).length}</td>
                  <td>{list.filter(c => repliedLike.includes(st(c))).length}</td>
                  <td>{list.filter(c => ['interested', 'confirmed'].includes(st(c))).length}</td>
                  <td><div className="cc-bar"><i style={{ width: `${pct}%` }} /></div><small className="bc-muted">{list.length}/{TARGET_PER_SECTOR}</small></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="bc-fine">Grow a sector toward {TARGET_PER_SECTOR} on the <button className="bc-textlink" onClick={() => setTab('add')}>Add companies</button> tab: paste peer colleges&apos; recruiter lists, or ask AI for more.</p>
    </div>
  )
}

/* ───────────────────────────── Companies ───────────────────────────── */

function Companies({ ctx }: { ctx: Ctx }) {
  const { inst, companies, outreach, updateCompany, setState, setToast, hunter } = ctx
  const [sector, setSector] = useState<string>(inst.sectors[0] || 'all')
  const [tier, setTier] = useState<'all' | Tier>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const list = companies
    .filter(c => sector === 'all' || c.sector === sector)
    .filter(c => tier === 'all' || c.tier === tier)
    .filter(c => !q || c.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.tier.localeCompare(b.tier) || a.name.localeCompare(b.name))

  const findContacts = async (c: Company) => {
    if (!c.domain) { setToast('Add the company website first'); return }
    setBusy(c.id)
    try {
      const { contacts } = await api<{ contacts: Omit<Contact, 'id' | 'source'>[] }>('/api/campus/contacts', { domain: c.domain })
      updateCompany(c.id, old => {
        const have = new Set(old.contacts.map(x => x.email.toLowerCase()))
        const add = contacts.filter(x => !have.has(x.email.toLowerCase())).map(x => ({ ...x, id: uid(), source: 'hunter' as const }))
        return { contacts: [...old.contacts, ...add], contactsSearchedAt: new Date().toISOString() }
      })
      setToast(contacts.length ? `Found ${contacts.length} contact${contacts.length === 1 ? '' : 's'}` : 'No HR emails found. Try LinkedIn or add one by hand.')
    } catch (e) {
      setToast(e instanceof Error && e.message === 'NO_KEY' ? 'Hunter key not set up yet: add contacts by hand for now' : (e as Error).message)
    } finally { setBusy(null) }
  }

  const exportCsv = () => {
    const rows: (string | number | undefined)[][] = [['Sector', 'Company', 'Website', 'Tier', 'Source', 'Contact name', 'Contact title', 'Contact email', 'Outreach status']]
    for (const c of list) {
      const st = STATUS_LABEL[outreach[c.id]?.status || 'queued']
      if (!c.contacts.length) rows.push([sectorLabel(c.sector), c.name, c.domain, TIER_INFO[c.tier].label, c.source, '', '', '', st])
      c.contacts.forEach(p => rows.push([sectorLabel(c.sector), c.name, c.domain, TIER_INFO[c.tier].label, c.source, p.name, p.title, p.email, st]))
    }
    download(`${(inst.name || 'institution').replace(/[^a-z0-9]+/gi, '-')}-${sector === 'all' ? 'all-sectors' : sector}.csv`, toCsv(rows))
  }

  return (
    <div>
      <div className="cc-pills">
        <button className={`cc-pill${sector === 'all' ? ' on' : ''}`} onClick={() => setSector('all')}>All <small>{companies.length}</small></button>
        {SECTORS.filter(s => inst.sectors.includes(s.key)).map(s => (
          <button key={s.key} className={`cc-pill${sector === s.key ? ' on' : ''}`} onClick={() => setSector(s.key)}>
            {s.label} <small>{companies.filter(c => c.sector === s.key).length}</small>
          </button>
        ))}
      </div>

      <div className="cc-toolbar">
        <input className="cc-input" placeholder="Search companies" value={q} onChange={e => setQ(e.target.value)} />
        <select className="cc-input" value={tier} onChange={e => setTier(e.target.value as 'all' | Tier)}>
          <option value="all">All tiers</option>
          {(['A', 'B', 'C'] as Tier[]).map(t => <option key={t} value={t}>{TIER_INFO[t].label}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        <button className="bc-btn bc-btn-outline bc-btn-sm" onClick={exportCsv}>Export {list.length} as CSV</button>
      </div>
      {sector !== 'all' && <p className="bc-fine" style={{ marginTop: 0, marginBottom: 12 }}>Typical fresher roles: {sectorOf(sector)?.roles}</p>}

      <div className="cc-list">
        {list.map(c => {
          const links = checkLinks(c.name)
          const isOpen = open === c.id
          const st = outreach[c.id]?.status || 'queued'
          return (
            <div key={c.id} className={`cc-row${isOpen ? ' open' : ''}`}>
              <div className="cc-row-main">
                <button className="cc-row-name" onClick={() => setOpen(isOpen ? null : c.id)}>
                  <b>{c.name}</b>
                  <small>{c.domain || 'no website'}{sector === 'all' ? ` · ${sectorLabel(c.sector)}` : ''}</small>
                </button>
                <span className={`cc-tier ${TIER_INFO[c.tier].cls}`} title={TIER_INFO[c.tier].tip}>{TIER_INFO[c.tier].label}</span>
                <span className="cc-contacts">{c.contacts.length ? `${c.contacts.length} contact${c.contacts.length === 1 ? '' : 's'}` : <span className="bc-muted">no contact</span>}</span>
                <span className={`cc-status s-${st}`}>{STATUS_LABEL[st]}</span>
                <div className="cc-row-actions">
                  {c.tier === 'C' && <>
                    <a className="cc-mini" href={links.linkedinJobs} target="_blank" rel="noreferrer">LinkedIn jobs</a>
                    <a className="cc-mini" href={links.naukri} target="_blank" rel="noreferrer">Naukri</a>
                    <button className="cc-mini cc-mini-go" onClick={() => { updateCompany(c.id, { tier: 'B', verifiedAt: new Date().toISOString() }); setToast(`${c.name} marked as hiring freshers`) }}>✓ Hiring</button>
                  </>}
                  <button className="cc-mini" onClick={() => setOpen(isOpen ? null : c.id)}>{isOpen ? 'Close' : 'Contacts'}</button>
                </div>
              </div>

              {isOpen && (
                <div className="cc-row-detail">
                  <div className="cc-detail-grid">
                    <div>
                      <div className="cc-sub">HR / campus contacts</div>
                      {c.contacts.length === 0 && <p className="bc-muted" style={{ fontSize: 14 }}>None yet.</p>}
                      {c.contacts.map(p => (
                        <div key={p.id} className="cc-contact">
                          <div><b>{p.name}</b>{p.title && <span className="bc-muted"> · {p.title}</span>}<br /><code>{p.email}</code>{p.confidence != null && <small className="bc-muted"> · {p.confidence}% confidence</small>}</div>
                          <button className="cc-x" aria-label="Remove contact" onClick={() => updateCompany(c.id, old => ({ contacts: old.contacts.filter(x => x.id !== p.id) }))}>×</button>
                        </div>
                      ))}
                      <div className="cc-btnrow">
                        <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy === c.id || !hunter} onClick={() => findContacts(c)} title={hunter ? 'Uses 1 Hunter.io search credit' : 'Add HUNTER_API_KEY on Vercel to enable'}>
                          {busy === c.id ? 'Searching…' : c.contactsSearchedAt ? 'Search again' : 'Find HR emails'}
                        </button>
                        <a className="cc-mini" href={links.linkedinPeople} target="_blank" rel="noreferrer">LinkedIn people</a>
                        <a className="cc-mini" href={links.google} target="_blank" rel="noreferrer">Google</a>
                      </div>
                      {!hunter && <p className="bc-fine">Automatic email finding switches on once a free Hunter.io key is added. Until then, add contacts below.</p>}
                      <ManualContact onAdd={p => updateCompany(c.id, old => ({ contacts: [...old.contacts, { ...p, id: uid(), source: 'manual' }] }))} />
                    </div>
                    <div>
                      <div className="cc-sub">Details</div>
                      <label className="cc-field"><span>Website</span><input className="cc-input" value={c.domain} onChange={e => updateCompany(c.id, { domain: e.target.value.trim() })} /></label>
                      <label className="cc-field"><span>Sector</span>
                        <select className="cc-input" value={c.sector} onChange={e => updateCompany(c.id, { sector: e.target.value })}>
                          {SECTORS.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                        </select>
                      </label>
                      <label className="cc-field"><span>Tier</span>
                        <select className="cc-input" value={c.tier} onChange={e => updateCompany(c.id, { tier: e.target.value as Tier })}>
                          {(['A', 'B', 'C'] as Tier[]).map(t => <option key={t} value={t}>{TIER_INFO[t].label}: {TIER_INFO[t].tip}</option>)}
                        </select>
                      </label>
                      <label className="cc-field"><span>Notes</span><textarea className="cc-input" rows={2} value={c.notes || ''} onChange={e => updateCompany(c.id, { notes: e.target.value })} /></label>
                      <p className="bc-fine">Source: {c.source}{c.verifiedAt ? ` · verified ${new Date(c.verifiedAt).toLocaleDateString('en-IN')}` : ''}</p>
                      <button className="bc-textlink" style={{ color: '#B42318', marginTop: 8 }} onClick={() => { setState(s => ({ ...s, companies: s.companies.filter(x => x.id !== c.id) })); setOpen(null) }}>Remove company</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
        {!list.length && <p className="bc-muted" style={{ padding: 24 }}>No companies match.</p>}
      </div>
    </div>
  )
}

function ManualContact({ onAdd }: { onAdd: (c: Omit<Contact, 'id' | 'source'>) => void }) {
  const [name, setName] = useState('')
  const [title, setTitle] = useState('')
  const [email, setEmail] = useState('')
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  return (
    <form className="cc-manual" onSubmit={e => { e.preventDefault(); if (!ok) return; onAdd({ name: name.trim() || email.split('@')[0], title: title.trim(), email: email.trim() }); setName(''); setTitle(''); setEmail('') }}>
      <input className="cc-input" placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
      <input className="cc-input" placeholder="Title (e.g. Campus Hiring Lead)" value={title} onChange={e => setTitle(e.target.value)} />
      <input className="cc-input" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <button className="bc-btn bc-btn-outline bc-btn-sm" disabled={!ok}>Add</button>
    </form>
  )
}

/* ───────────────────────────── Outreach ───────────────────────────── */

type OFilter = 'ready' | 'drafted' | 'due' | 'waiting' | 'replied' | 'all'

function OutreachTab({ ctx }: { ctx: Ctx }) {
  const { inst, companies, outreach, updateOutreach, setToast } = ctx
  const [f, setF] = useState<OFilter>('ready')
  const [sector, setSector] = useState('all')
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null)

  const st = (c: Company) => outreach[c.id]?.status || 'queued'
  const withContact = companies.filter(c => c.contacts.length && (sector === 'all' || c.sector === sector))
  const groups: Record<OFilter, Company[]> = {
    ready: withContact.filter(c => st(c) === 'queued'),
    drafted: withContact.filter(c => st(c) === 'drafted'),
    due: withContact.filter(c => followupDue(outreach[c.id])),
    waiting: withContact.filter(c => st(c) === 'sent' && !followupDue(outreach[c.id])),
    replied: withContact.filter(c => ['replied', 'interested', 'confirmed', 'declined'].includes(st(c))),
    all: withContact,
  }
  const list = groups[f]

  const draft = async (c: Company, step: number) => {
    const o = outreach[c.id]
    const contact = c.contacts.find(p => p.id === o?.contactId) || c.contacts[0]
    const r = await api<{ subject: string; body: string }>('/api/campus/ai', {
      action: 'draft', step, institution: inst, company: c.name, sectorLabel: sectorLabel(c.sector), roles: sectorOf(c.sector)?.roles,
      contactName: contact && contact.title !== 'Team inbox' ? contact.name : '', contactTitle: contact?.title,
    })
    updateOutreach(c.id, cur => ({ status: 'drafted', contactId: contact?.id, subject: r.subject, body: r.body, step: cur.step, history: [...cur.history, { at: new Date().toISOString(), note: step === 0 ? 'Invite drafted' : `Follow-up ${step} drafted` }] }))
  }

  const draftAll = async () => {
    const todo = groups.ready.slice(0, 30)
    setBulk({ done: 0, total: todo.length })
    let done = 0, failed = 0
    const queue = [...todo]
    const worker = async () => {
      while (queue.length) {
        const c = queue.shift()!
        try { await draft(c, 0) } catch { failed++ }
        done++
        setBulk({ done, total: todo.length })
      }
    }
    await Promise.all([worker(), worker(), worker()])
    setBulk(null)
    setToast(`Drafted ${done - failed} invite${done - failed === 1 ? '' : 's'}${failed ? `, ${failed} failed` : ''}`)
    setF('drafted')
  }

  const exportMerge = () => {
    const rows: string[][] = [['Email', 'First name', 'Company', 'Subject', 'Body']]
    for (const c of groups.drafted) {
      const o = outreach[c.id]
      const p = c.contacts.find(x => x.id === o?.contactId) || c.contacts[0]
      rows.push([p.email, p.name.split(' ')[0], c.name, o?.subject || '', o?.body || ''])
    }
    download('mail-merge-drafts.csv', toCsv(rows))
  }

  const FILTERS: [OFilter, string][] = [['ready', 'Ready for invite'], ['drafted', 'Drafted'], ['due', 'Follow-up due'], ['waiting', 'Waiting'], ['replied', 'Replied'], ['all', 'All']]

  return (
    <div>
      <div className="cc-note">
        Emails open in <b>{inst.mailClient === 'outlook' ? 'Outlook' : 'Gmail'}</b>{inst.senderEmail ? <> as <b>{inst.senderEmail}</b></> : ''}, ready to send from the placement cell&apos;s own mailbox. Nothing is sent automatically. Follow-ups come due 4 and 9 days after the invite. Keep it to 30 to 50 emails a day so the mailbox stays out of spam.
      </div>

      <div className="cc-pills">
        {FILTERS.map(([k, l]) => <button key={k} className={`cc-pill${f === k ? ' on' : ''}`} onClick={() => setF(k)}>{l} <small>{groups[k].length}</small></button>)}
      </div>
      <div className="cc-toolbar">
        <select className="cc-input" value={sector} onChange={e => setSector(e.target.value)}>
          <option value="all">All sectors</option>
          {SECTORS.filter(s => inst.sectors.includes(s.key)).map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        {f === 'ready' && groups.ready.length > 0 && (
          <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={!!bulk} onClick={draftAll}>
            {bulk ? `Drafting ${bulk.done}/${bulk.total}…` : `Draft ${Math.min(30, groups.ready.length)} invites with AI`}
          </button>
        )}
        {f === 'drafted' && groups.drafted.length > 0 && <button className="bc-btn bc-btn-outline bc-btn-sm" onClick={exportMerge}>Export for mail merge</button>}
      </div>

      {companies.filter(c => !c.contacts.length).length > 0 && f === 'ready' && (
        <p className="bc-fine" style={{ marginTop: 0, marginBottom: 12 }}>Only companies with an HR contact show here. {companies.filter(c => !c.contacts.length).length} still need one on the Companies tab.</p>
      )}

      <div className="cc-list">
        {list.map(c => <OutreachCard key={c.id} c={c} ctx={ctx} draft={draft} />)}
        {!list.length && <p className="bc-muted" style={{ padding: 24 }}>Nothing here right now.</p>}
      </div>
    </div>
  )
}

function OutreachCard({ c, ctx, draft }: { c: Company; ctx: Ctx; draft: (c: Company, step: number) => Promise<void> }) {
  const { inst, outreach, updateOutreach, setToast } = ctx
  const o: Outreach = outreach[c.id] || { status: 'queued', step: 0, history: [] }
  const [busy, setBusy] = useState(false)
  const [replyOpen, setReplyOpen] = useState(false)
  const [reply, setReply] = useState('')
  const contact = c.contacts.find(p => p.id === o.contactId) || c.contacts[0]
  const dueStep = followupDue(o)
  const nextEmailNo = o.status === 'drafted' ? o.step : dueStep || 0

  const run = async (step: number) => {
    setBusy(true)
    try { await draft(c, step) } catch (e) { setToast((e as Error).message) } finally { setBusy(false) }
  }

  const markSent = () => updateOutreach(c.id, cur => ({
    status: 'sent', step: cur.step + 1, lastSentAt: new Date().toISOString(),
    history: [...cur.history, { at: new Date().toISOString(), note: cur.step === 0 ? `Invite sent to ${contact?.email}` : `Follow-up ${cur.step} sent` }],
  }))

  const classify = async () => {
    if (!reply.trim()) return
    setBusy(true)
    try {
      const r = await api<{ category: string; summary: string; nextAction: string }>('/api/campus/ai', { action: 'classify', text: reply })
      const map: Record<string, Status> = { interested: 'interested', question: 'replied', later: 'replied', wrong_person: 'replied', not_hiring: 'declined', auto_reply: 'sent' }
      updateOutreach(c.id, cur => ({
        status: map[r.category] || 'replied', replyCategory: r.category, replySummary: r.summary, nextAction: r.nextAction,
        history: [...cur.history, { at: new Date().toISOString(), note: `Reply: ${r.summary}` }],
      }))
      setReply(''); setReplyOpen(false)
    } catch (e) { setToast((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="cc-row cc-ocard">
      <div className="cc-row-main">
        <div className="cc-row-name" style={{ cursor: 'default' }}>
          <b>{c.name}</b>
          <small>{sectorLabel(c.sector)} · <span className={`cc-tier ${TIER_INFO[c.tier].cls}`}>{c.tier}</span>{o.lastSentAt ? ` · last email ${daysSince(o.lastSentAt)}d ago` : ''}</small>
        </div>
        {c.contacts.length > 1 ? (
          <select className="cc-input" style={{ maxWidth: 280 }} value={contact?.id} onChange={e => updateOutreach(c.id, { contactId: e.target.value })}>
            {c.contacts.map(p => <option key={p.id} value={p.id}>{p.name} · {p.email}</option>)}
          </select>
        ) : <span className="cc-contacts"><code>{contact?.email}</code></span>}
        <select className={`cc-status s-${o.status}`} value={o.status} onChange={e => updateOutreach(c.id, { status: e.target.value as Status })} aria-label="Status">
          {(Object.keys(STATUS_LABEL) as Status[]).map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>

      {o.replySummary && (
        <div className="cc-reply-sum"><b>Reply:</b> {o.replySummary}{o.nextAction && <><br /><b>Next:</b> {o.nextAction}</>}</div>
      )}

      {o.status === 'drafted' && (
        <div className="cc-draft">
          <div className="cc-sub">{o.step === 0 ? 'Invite' : `Follow-up ${o.step}`} · edit freely before sending</div>
          <input className="cc-input" value={o.subject || ''} onChange={e => updateOutreach(c.id, { subject: e.target.value })} />
          <textarea className="cc-input" rows={10} value={o.body || ''} onChange={e => updateOutreach(c.id, { body: e.target.value })} />
          <div className="cc-btnrow">
            <a className="bc-btn bc-btn-primary bc-btn-sm" href={composeUrl(inst.mailClient, inst.senderEmail, contact?.email || '', o.subject || '', o.body || '')} target="_blank" rel="noreferrer" onClick={() => { markSent(); setToast('Opened in your mailbox: hit Send there') }}>
              Open in {inst.mailClient === 'outlook' ? 'Outlook' : 'Gmail'} ↗
            </a>
            <button className="cc-mini" onClick={() => { navigator.clipboard.writeText(`Subject: ${o.subject}\n\n${o.body}`); setToast('Copied') }}>Copy</button>
            <button className="cc-mini" onClick={markSent}>Mark as sent</button>
            <button className="cc-mini" disabled={busy} onClick={() => run(o.step)}>{busy ? 'Writing…' : 'Rewrite'}</button>
          </div>
        </div>
      )}

      {o.status !== 'drafted' && (
        <div className="cc-btnrow" style={{ padding: '0 16px 14px' }}>
          {o.status === 'queued' && <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy} onClick={() => run(0)}>{busy ? 'Writing…' : 'Draft invite'}</button>}
          {dueStep > 0 && <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy} onClick={() => run(dueStep)}>{busy ? 'Writing…' : `Draft follow-up ${dueStep}`}</button>}
          {o.step > 0 && <button className="cc-mini" onClick={() => setReplyOpen(v => !v)}>Log a reply</button>}
          {o.status === 'interested' && <button className="cc-mini cc-mini-go" onClick={() => updateOutreach(c.id, cur => ({ status: 'confirmed', history: [...cur.history, { at: new Date().toISOString(), note: 'Drive confirmed' }] }))}>✓ Drive confirmed</button>}
          {nextEmailNo === 0 && o.step >= 3 && o.status === 'sent' && <span className="bc-muted" style={{ fontSize: 13.5 }}>All 3 emails sent. Mark as Not now if there&apos;s no reply.</span>}
        </div>
      )}

      {replyOpen && (
        <div className="cc-draft">
          <div className="cc-sub">Paste their reply · AI sorts it and suggests the next step</div>
          <textarea className="cc-input" rows={5} value={reply} onChange={e => setReply(e.target.value)} placeholder="Paste the email they sent back" />
          <div className="cc-btnrow"><button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy || !reply.trim()} onClick={classify}>{busy ? 'Reading…' : 'Sort reply'}</button></div>
        </div>
      )}

      {o.history.length > 0 && (
        <details className="cc-hist"><summary>History ({o.history.length})</summary>
          {o.history.slice().reverse().map((h, i) => <div key={i}><small>{new Date(h.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small> {h.note}</div>)}
        </details>
      )}
    </div>
  )
}

/* ───────────────────────────── Add companies ───────────────────────────── */

type Candidate = { name: string; domain: string; sector: string; why?: string; pick: boolean }

function AddCompanies({ ctx }: { ctx: Ctx }) {
  const { state, inst, addCompanies, setToast } = ctx
  const existingKeys = useMemo(() => new Set(state.companies.flatMap(companyKeys)), [state.companies])
  const isDup = (c: { name: string; domain?: string }) => companyKeys(c).some(k => existingKeys.has(k))

  const [peer, setPeer] = useState('')
  const [text, setText] = useState('')
  const [sugSector, setSugSector] = useState(inst.sectors[0] || SECTORS[0].key)
  const [csv, setCsv] = useState('')
  const [cands, setCands] = useState<{ kind: 'peer' | 'ai'; list: Candidate[] } | null>(null)
  const [busy, setBusy] = useState(false)

  const extract = async () => {
    setBusy(true)
    try {
      const r = await api<{ companies: { name: string; sector: string; domain: string }[] }>('/api/campus/ai', { action: 'extract', text, sectors: SECTORS.map(s => ({ key: s.key, label: s.label })) })
      const list = (r.companies || []).map(c => ({ name: c.name, domain: c.domain || '', sector: SECTORS.some(s => s.key === c.sector) ? c.sector : inst.sectors[0], pick: !isDup(c) }))
      setCands({ kind: 'peer', list })
      if (!list.length) setToast('No companies found in that text')
    } catch (e) { setToast((e as Error).message) } finally { setBusy(false) }
  }

  const suggest = async () => {
    setBusy(true)
    try {
      const names = state.companies.filter(c => c.sector === sugSector).map(c => c.name)
      const r = await api<{ companies: { name: string; domain: string; why: string }[] }>('/api/campus/ai', { action: 'suggest', sectorLabel: sectorLabel(sugSector), existing: names, count: 20 })
      const list = (r.companies || []).filter(c => !isDup(c)).map(c => ({ name: c.name, domain: c.domain || '', sector: sugSector, why: c.why, pick: true }))
      setCands({ kind: 'ai', list })
      if (!list.length) setToast('No new suggestions, try another sector')
    } catch (e) { setToast((e as Error).message) } finally { setBusy(false) }
  }

  const commit = () => {
    if (!cands) return
    const picked = cands.list.filter(c => c.pick)
    addCompanies(picked.map(c => cands.kind === 'peer'
      ? { name: c.name, domain: c.domain, sector: c.sector, tier: 'A' as Tier, source: `Recruited at ${peer.trim() || 'a peer college'}` }
      : { name: c.name, domain: c.domain, sector: c.sector, tier: 'C' as Tier, source: `AI suggestion, verify${c.why ? `: ${c.why}` : ''}` }))
    setCands(null); setText('')
  }

  const importCsv = () => {
    const rows = csv.split('\n').map(l => l.split(',').map(x => x.trim())).filter(r => r[0])
    const list = rows.map(([name, domain = '', sec = '']) => {
      const s = SECTORS.find(x => x.key === sec.toLowerCase() || x.label.toLowerCase() === sec.toLowerCase())
      return { name, domain, sector: s?.key || inst.sectors[0], tier: 'C' as Tier, source: 'Imported list' }
    })
    if (addCompanies(list)) setCsv('')
  }

  return (
    <div className="cc-add">
      <div className="bc-card cc-card">
        <div className="bc-label">Best source · Tier A</div>
        <h3 className="cc-card-h">Paste a peer college&apos;s recruiter list</h3>
        <p className="bc-muted cc-p">Placement reports from similar colleges (NMIMS, Symbiosis, St. Xavier&apos;s, Jain, Loyola…) list the companies that came to campus. Copy the recruiter section from the PDF or web page and paste it here. AI pulls out the company names and sorts them by sector.</p>
        <input className="cc-input" placeholder="Which college is this from? (e.g. NMIMS Bengaluru 2025-26)" value={peer} onChange={e => setPeer(e.target.value)} />
        <textarea className="cc-input" rows={6} placeholder="Paste the recruiter list here" value={text} onChange={e => setText(e.target.value)} />
        <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy || text.trim().length < 20} onClick={extract}>{busy && !cands ? 'Reading…' : 'Extract companies'}</button>
      </div>

      <div className="bc-card cc-card">
        <div className="bc-label">Fill the gaps · Tier C</div>
        <h3 className="cc-card-h">Ask AI for more companies</h3>
        <p className="bc-muted cc-p">Suggests 20 more fresher hirers for a sector, skipping ones you already have. Treat these as leads: verify each one on the Companies tab.</p>
        <select className="cc-input" value={sugSector} onChange={e => setSugSector(e.target.value)}>
          {SECTORS.map(s => <option key={s.key} value={s.key}>{s.label} ({state.companies.filter(c => c.sector === s.key).length} now)</option>)}
        </select>
        <button className="bc-btn bc-btn-primary bc-btn-sm" disabled={busy} onClick={suggest}>{busy && !cands ? 'Thinking…' : 'Suggest 20 companies'}</button>

        <div className="cc-sub" style={{ marginTop: 22 }}>Or paste your own list</div>
        <p className="bc-muted cc-p">One per line: <code>Company, website, sector</code> (sector optional, e.g. <code>bfsi</code>, <code>fmcg</code>, <code>pharma</code>).</p>
        <textarea className="cc-input" rows={3} placeholder={'Kotak Life, kotaklife.com, bfsi'} value={csv} onChange={e => setCsv(e.target.value)} />
        <button className="bc-btn bc-btn-outline bc-btn-sm" disabled={!csv.trim()} onClick={importCsv}>Add list</button>
      </div>

      {cands && (
        <div className="bc-card cc-card cc-cands">
          <div className="cc-btnrow" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
            <h3 className="cc-card-h" style={{ margin: 0 }}>{cands.list.length} found · pick what to add</h3>
            <div className="cc-btnrow">
              <button className="cc-mini" onClick={() => setCands(null)}>Cancel</button>
              <button className="bc-btn bc-btn-primary bc-btn-sm" onClick={commit}>Add {cands.list.filter(c => c.pick).length}</button>
            </div>
          </div>
          {cands.list.map((c, i) => {
            const dup = isDup(c)
            const set = (patch: Partial<Candidate>) => setCands(cs => cs && ({ ...cs, list: cs.list.map((x, j) => j === i ? { ...x, ...patch } : x) }))
            return (
              <div key={i} className="cc-cand">
                <input type="checkbox" checked={c.pick} disabled={dup} onChange={e => set({ pick: e.target.checked })} aria-label={`Add ${c.name}`} />
                <div style={{ flex: 1, minWidth: 0 }}><b>{c.name}</b>{dup && <small className="bc-muted"> · already in list</small>}{c.why && <><br /><small className="bc-muted">{c.why}</small></>}</div>
                <input className="cc-input" style={{ maxWidth: 170 }} value={c.domain} placeholder="website" onChange={e => set({ domain: e.target.value })} />
                <select className="cc-input" style={{ maxWidth: 200 }} value={c.sector} onChange={e => set({ sector: e.target.value })}>
                  {SECTORS.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ───────────────────────────── Institution ───────────────────────────── */

function InstitutionTab({ ctx, email }: { ctx: Ctx; email: string }) {
  const { state, setState, inst, setToast } = ctx
  const set = (patch: Partial<Institution>) => setState(s => ({ ...s, institutions: s.institutions.map(i => i.id === inst.id ? { ...i, ...patch } : i) }))

  const addInst = (preset?: string) => {
    const id = uid()
    const base = preset
      ? blankInstitution(id, { name: inst.name, campus: preset, city: preset.includes('Bengaluru') ? 'Bengaluru' : '', programs: inst.programs, sectors: inst.sectors })
      : blankInstitution(id)
    setState(s => ({ ...s, institutions: [...s.institutions, base], activeId: id }))
    setToast('New institution added: fill in its details')
  }

  const importBackup = (file: File) => {
    file.text().then(t => {
      const s = JSON.parse(t) as CampusState
      if (s?.version !== 1 || !Array.isArray(s.companies)) throw new Error('bad file')
      setState(s); setToast('Backup restored')
    }).catch(() => setToast('That file is not a Campus Connect backup'))
  }

  const field = ({ k, label, ph, area }: { k: keyof Institution; label: string; ph?: string; area?: boolean }) => (
    <label className="cc-field">
      <span>{label}</span>
      {area
        ? <textarea className="cc-input" rows={3} placeholder={ph} value={String(inst[k] ?? '')} onChange={e => set({ [k]: e.target.value } as Partial<Institution>)} />
        : <input className="cc-input" placeholder={ph} value={String(inst[k] ?? '')} onChange={e => set({ [k]: e.target.value } as Partial<Institution>)} />}
    </label>
  )

  return (
    <div className="cc-add">
      <div className="bc-card cc-card">
        <div className="bc-label">Each campus is its own workspace</div>
        <h3 className="cc-card-h">Institution profile</h3>
        <p className="bc-muted cc-p">The AI writes every email from these facts and nothing else, so the more specific, the better.</p>
        {field({ k: 'name', label: 'Institution', ph: 'CHRIST (Deemed to be University)' })}
        {field({ k: 'campus', label: 'Campus', ph: 'Central Campus, Hosur Road, Bengaluru' })}
        {field({ k: 'city', label: 'City', ph: 'Bengaluru' })}
        {field({ k: 'placementHead', label: 'Placement officer (sender)', ph: 'Full name' })}
        {field({ k: 'designation', label: 'Designation', ph: 'Head, Centre for Placements' })}
        {field({ k: 'senderEmail', label: 'Sending mailbox', ph: 'placements@college.edu' })}
        {field({ k: 'phone', label: 'Phone', ph: '+91 …' })}
        {field({ k: 'programs', label: 'Graduating programs', ph: 'BBA, BCom, MBA (Finance, Marketing, HR)' })}
        {field({ k: 'batchSize', label: 'Batch size', ph: 'e.g. 650 graduating students' })}
        {field({ k: 'driveWindow', label: 'Drive window', ph: 'January to March 2027' })}
        {field({ k: 'highlights', label: 'Highlights (optional)', ph: 'Rankings, accreditations, past recruiters, specialisations, internships done…', area: true })}
        <label className="cc-field"><span>Mailbox</span>
          <select className="cc-input" value={inst.mailClient} onChange={e => set({ mailClient: e.target.value as 'gmail' | 'outlook' })}>
            <option value="gmail">Gmail / Google Workspace</option>
            <option value="outlook">Outlook / Microsoft 365</option>
          </select>
        </label>
      </div>

      <div>
        <div className="bc-card cc-card">
          <h3 className="cc-card-h">Sectors for this campus</h3>
          <div className="cc-checks">
            {SECTORS.map(s => (
              <label key={s.key}><input type="checkbox" checked={inst.sectors.includes(s.key)} onChange={e => set({ sectors: e.target.checked ? [...inst.sectors, s.key] : inst.sectors.filter(x => x !== s.key) })} /> {s.label}</label>
            ))}
          </div>
        </div>

        <div className="bc-card cc-card">
          <h3 className="cc-card-h">Add another campus</h3>
          <p className="bc-muted cc-p">Companies and contacts are shared; outreach, sectors and emails are separate per campus.</p>
          <div className="cc-btnrow">
            {CHRIST_CAMPUSES.filter(c => !state.institutions.some(i => i.campus === c)).slice(0, 5).map(c => (
              <button key={c} className="cc-mini" onClick={() => addInst(c)}>+ CHRIST {c.split(',')[0]}</button>
            ))}
            <button className="cc-mini" onClick={() => addInst()}>+ Another college</button>
          </div>
          {state.institutions.length > 1 && (
            <button className="bc-textlink" style={{ color: '#B42318', marginTop: 14 }} onClick={() => {
              setState(s => { const rest = s.institutions.filter(i => i.id !== inst.id); const o = { ...s.outreach }; delete o[inst.id]; return { ...s, institutions: rest, activeId: rest[0].id, outreach: o } })
            }}>Delete this campus workspace</button>
          )}
        </div>

        <div className="bc-card cc-card">
          <h3 className="cc-card-h">Your data</h3>
          <p className="bc-muted cc-p">This demo saves everything in this browser ({email}). Download a backup before switching laptops or clearing your browser.</p>
          <div className="cc-btnrow">
            <button className="bc-btn bc-btn-outline bc-btn-sm" onClick={() => download(`campus-connect-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state), 'application/json')}>Download backup</button>
            <label className="cc-mini" style={{ cursor: 'pointer' }}>Restore backup<input type="file" accept="application/json" hidden onChange={e => e.target.files?.[0] && importBackup(e.target.files[0])} /></label>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ───────────────────────────── styles ───────────────────────────── */

const CSS = `
.cc { min-height:100vh; padding-bottom:80px; }
.cc-top { position:sticky; top:0; z-index:50; background:rgba(251,248,241,.94); backdrop-filter:blur(12px); border-bottom:1px solid var(--line); }
.cc-top-in { display:flex; align-items:center; gap:12px; height:62px; }
.cc-product { font-family:var(--mono); font-size:11.5px; letter-spacing:.12em; text-transform:uppercase; background:var(--ink); color:#fff; padding:5px 10px; border-radius:100px; }
.cc-inst-pick { max-width:340px; font-weight:600; }
.cc-tabs { display:flex; gap:4px; overflow-x:auto; padding-bottom:0; }
.cc-tab { background:none; border:none; font:inherit; font-weight:600; font-size:14.5px; color:var(--ink2); padding:10px 14px; cursor:pointer; border-bottom:2.5px solid transparent; white-space:nowrap; }
.cc-tab.on { color:var(--ink); border-color:var(--brand); }
.cc-main { padding-top:32px; }
.cc-h1 { margin-bottom:18px; font-size:clamp(28px, 3.6vw, 42px); }
.cc-h2 { font-family:var(--display); font-weight:800; font-size:22px; letter-spacing:-.02em; margin:34px 0 12px; }
.cc-note { background:var(--brand-soft); color:var(--brand-dark); border-radius:14px; padding:12px 16px; font-size:14.5px; line-height:1.5; margin-bottom:18px; }
.cc-kpis { display:grid; grid-template-columns:repeat(6, 1fr); gap:10px; margin:8px 0 18px; }
@media (max-width:900px) { .cc-kpis { grid-template-columns:repeat(3, 1fr); } }
.cc-kpi { background:#fff; border:1px solid var(--line); border-radius:18px; padding:16px; display:flex; flex-direction:column; gap:4px; }
.cc-kpi b { font-family:var(--display); font-size:32px; letter-spacing:-.03em; }
.cc-kpi span { font-size:13px; color:var(--ink2); }
.cc-kpi.hi { background:var(--green-soft); border-color:transparent; } .cc-kpi.hi b { color:var(--green); }
.cc-next { display:flex; flex-direction:column; gap:8px; }
.cc-next-row { display:flex; align-items:center; justify-content:space-between; gap:12px; background:#fff; border:1px solid var(--line); border-radius:14px; padding:10px 14px; font-size:15px; }
.cc-table-wrap { overflow-x:auto; background:#fff; border:1px solid var(--line); border-radius:18px; }
.cc-table { width:100%; border-collapse:collapse; font-size:14.5px; }
.cc-table th { text-align:left; font-family:var(--mono); font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--ink2); font-weight:500; padding:12px 14px; border-bottom:1px solid var(--line); white-space:nowrap; }
.cc-table td { padding:11px 14px; border-bottom:1px solid var(--line); }
.cc-table tr:last-child td { border-bottom:none; }
.cc-bar { height:7px; background:var(--tint); border-radius:10px; overflow:hidden; margin-bottom:3px; } .cc-bar i { display:block; height:100%; background:var(--brand); border-radius:10px; }
.cc-pills { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:14px; }
.cc-pill { border:1px solid var(--line); background:#fff; border-radius:100px; padding:7px 13px; font:inherit; font-size:14px; font-weight:600; cursor:pointer; color:var(--ink); }
.cc-pill small { color:var(--ink2); font-weight:500; margin-left:3px; }
.cc-pill.on { background:var(--ink); color:#fff; border-color:var(--ink); } .cc-pill.on small { color:#ccc; }
.cc-toolbar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:12px; }
.cc-input { font:inherit; font-size:14.5px; padding:9px 12px; border:1px solid var(--line); border-radius:10px; background:#fff; color:var(--ink); width:100%; max-width:100%; }
.cc-toolbar .cc-input { width:auto; min-width:180px; }
.cc-input:focus { outline:2px solid var(--brand-soft); border-color:var(--brand); }
textarea.cc-input { resize:vertical; line-height:1.5; }
.cc-list { display:flex; flex-direction:column; gap:8px; }
.cc-row { background:#fff; border:1px solid var(--line); border-radius:16px; }
.cc-row.open { border-color:var(--brand); }
.cc-row-main { display:flex; align-items:center; gap:12px; padding:12px 16px; flex-wrap:wrap; }
.cc-row-name { flex:1 1 220px; min-width:0; background:none; border:none; font:inherit; text-align:left; cursor:pointer; color:var(--ink); display:flex; flex-direction:column; }
.cc-row-name small { color:var(--ink2); font-size:13px; }
.cc-tier { font-size:12px; font-weight:700; padding:3px 9px; border-radius:100px; white-space:nowrap; }
.cc-tier-a { background:var(--green-soft); color:var(--green); } .cc-tier-b { background:var(--brand-soft); color:var(--brand-dark); } .cc-tier-c { background:var(--peach); color:#9A3412; }
.cc-contacts { font-size:13.5px; min-width:90px; }
.cc-contacts code, .cc-contact code { font-family:var(--mono); font-size:12.5px; }
.cc-status { font:inherit; font-size:12.5px; font-weight:700; padding:4px 10px; border-radius:100px; border:none; background:var(--tint); color:var(--ink2); white-space:nowrap; }
select.cc-status { cursor:pointer; }
.cc-status.s-drafted { background:var(--lilac); color:#5B21B6; } .cc-status.s-sent { background:var(--brand-soft); color:var(--brand-dark); }
.cc-status.s-replied { background:var(--peach); color:#9A3412; } .cc-status.s-interested, .cc-status.s-confirmed { background:var(--green-soft); color:var(--green); }
.cc-status.s-declined { background:#F1F1F1; color:#777; }
.cc-row-actions { display:flex; gap:6px; flex-wrap:wrap; }
.cc-mini { display:inline-flex; align-items:center; font:inherit; font-size:13px; font-weight:600; padding:6px 11px; border-radius:100px; border:1px solid var(--line); background:#fff; color:var(--ink); cursor:pointer; white-space:nowrap; }
.cc-mini:hover { border-color:var(--ink); } .cc-mini:disabled { opacity:.5; cursor:default; }
.cc-mini-go { background:var(--green-soft); border-color:transparent; color:var(--green); }
.bc-btn:disabled { opacity:.5; cursor:default; }
.cc-row-detail { border-top:1px solid var(--line); padding:16px; }
.cc-detail-grid { display:grid; grid-template-columns:1.3fr 1fr; gap:28px; }
@media (max-width:760px) { .cc-detail-grid { grid-template-columns:1fr; } }
.cc-sub { font-family:var(--mono); font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--ink2); margin-bottom:8px; }
.cc-contact { display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px dashed var(--line); font-size:14.5px; }
.cc-x { background:none; border:none; font-size:20px; color:var(--ink2); cursor:pointer; line-height:1; }
.cc-btnrow { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:10px; }
.cc-manual { display:grid; grid-template-columns:1fr 1.3fr 1.3fr auto; gap:6px; margin-top:14px; }
@media (max-width:760px) { .cc-manual { grid-template-columns:1fr; } }
.cc-field { display:flex; flex-direction:column; gap:4px; margin-bottom:10px; font-size:13px; font-weight:600; color:var(--ink2); }
.cc-draft { padding:0 16px 14px; display:flex; flex-direction:column; gap:8px; }
.cc-reply-sum { margin:0 16px 12px; background:var(--green-soft); border-radius:12px; padding:10px 14px; font-size:14px; line-height:1.5; }
.cc-hist { padding:0 16px 12px; font-size:13.5px; color:var(--ink2); } .cc-hist summary { cursor:pointer; font-weight:600; }
.cc-hist div { padding:3px 0; } .cc-hist small { font-family:var(--mono); font-size:11.5px; margin-right:6px; }
.cc-add { display:grid; grid-template-columns:1fr 1fr; gap:16px; align-items:start; }
@media (max-width:860px) { .cc-add { grid-template-columns:1fr; } }
.cc-card { padding:22px; display:flex; flex-direction:column; gap:10px; margin-bottom:16px; }
.cc-card .bc-label { margin-bottom:0; }
.cc-card-h { font-family:var(--display); font-weight:800; font-size:21px; letter-spacing:-.02em; }
.cc-p { font-size:14.5px; line-height:1.55; }
.cc-cands { grid-column:1 / -1; }
.cc-cand { display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid var(--line); font-size:14.5px; flex-wrap:wrap; }
.cc-checks { display:flex; flex-direction:column; gap:8px; font-size:15px; }
.cc-toast { position:fixed; bottom:22px; left:50%; transform:translateX(-50%); background:var(--ink); color:#fff; padding:11px 18px; border-radius:100px; font-size:14.5px; font-weight:600; z-index:200; box-shadow:0 8px 30px rgba(0,0,0,.18); }
@media (max-width:520px) { .cc-hide-sm { display:none; } .cc-inst-pick { max-width:170px; } }
`
