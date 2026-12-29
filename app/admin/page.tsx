'use client'

import { useState } from 'react'
import { BrandStyles } from '@/app/components/brand'

const ADMIN_CSS = `
  .bc table { border-collapse:collapse; width:100%; }
  .bc th { font-family:var(--mono); font-size:11px; font-weight:500; letter-spacing:.1em; text-transform:uppercase; color:var(--ink2); padding:12px 16px; text-align:left; border-bottom:1px solid var(--line); background:#FFFFFF; }
  .bc td { padding:13px 16px; font-size:14px; color:var(--ink); border-bottom:1px solid #EFEAE0; }
  .bc tr:hover td { background:#FAF7F0; }
  .bc input::placeholder, .bc textarea::placeholder { color:#A8A196; }
  .bc input, .bc textarea, .bc select { font-family:var(--body); color:var(--ink) !important; }
  .stat-card { background:#FFFFFF; border:1px solid var(--line); border-radius:18px; padding:22px; }
  .badge { display:inline-flex; align-items:center; padding:4px 10px; border-radius:100px; font-size:12px; font-weight:600; }
  .ad-card { background:#FFFFFF; border:1px solid var(--line); border-radius:22px; }
  .ad-input { padding:13px 16px; border-radius:12px; background:#FFFFFF; border:1px solid var(--line); font-size:15px; outline:none; }
  .ad-input:focus { border-color:var(--brand); }
  .ad-tabs { display:flex; gap:6px; margin-bottom:24px; flex-wrap:wrap; padding:5px; background:#F4EFE4; border-radius:100px; width:fit-content; max-width:100%; }
  .ad-tab { display:inline-flex; align-items:center; gap:8px; padding:9px 18px; border-radius:100px; border:none; background:transparent; color:var(--ink2); font-family:var(--body); font-size:14px; font-weight:700; cursor:pointer; }
  .ad-tab:hover { color:var(--ink); }
  .ad-tab.on { background:#FFFFFF; color:var(--ink); box-shadow:0 1px 2px rgba(18,18,18,.08); }
  .ad-count { font-size:11.5px; font-weight:700; padding:2px 8px; border-radius:100px; background:#E6E0D3; color:var(--ink2); }
  .ad-tab.on .ad-count { background:#DCE4FF; color:#1D3AB5; }
`

type ResourcePurchase = {
  id: string
  email: string
  payment_id: string
  amount: number
  created_at: string
}

type Lead = {
  id: string
  email: string
  resource: string
  created_at: string
}

type RoastResult = {
  id: string
  email: string | null
  tone: string
  overall_score: number
  grade: string
  grade_label: string
  domain: string
  created_at: string
}

type ConsultationLead = {
  id: string
  full_name: string
  phone: string
  email: string
  interested_in: string
  college: string | null
  graduation_year: string | null
  source_page: string
  created_at: string
}

type ManualAccess = {
  id: string
  email: string
  access_type: string
  granted_at: string
  granted_by: string
}

type Tab = 'access' | 'leads' | 'resources' | 'jobs' | 'cases' | 'tracker' | 'roasts'

export default function AdminPage() {
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<Tab>('leads')

  // Everything on this page goes through /api/admin/*, which checks the password
  // on the server. Nothing here may contain the password or query Supabase directly.
  const adminData = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, ...payload }),
    })
    return res.json()
  }

  // ─── Jobs Engine State ───────────────────────────────────────────────────────
  interface JobRow { id: string; company: string; role: string; location: string | null; job_url: string; jd_summary: string | null; domain: string; status: string; created_at: string }
  interface JobSource { id: string; company: string; ats: string; slug: string; active: boolean; last_synced_at: string | null }
  const [jobsData, setJobsData] = useState<{ sources: JobSource[]; pending: JobRow[]; published: JobRow[]; counts: { pending: number; published: number; expired: number } } | null>(null)
  const [jobsLoading, setJobsLoading] = useState(false)
  const [syncReport, setSyncReport] = useState<{ source: string; fetched: number; fresh: number; kept: number; expired: number; error?: string }[] | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [srcForm, setSrcForm] = useState({ company: '', ats: 'greenhouse', slug: '' })
  const [srcMsg, setSrcMsg] = useState('')
  const [manualPaste, setManualPaste] = useState('')
  const [manualExtracting, setManualExtracting] = useState(false)
  const [manualForm, setManualForm] = useState<{ company: string; role: string; location: string; job_url: string; jd_summary: string; domain: string } | null>(null)
  const [manualMsg, setManualMsg] = useState('')

  const adminJobs = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/admin/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, ...payload }),
    })
    return res.json()
  }

  const fetchJobs = async () => {
    setJobsLoading(true)
    const data = await adminJobs({ action: 'overview' })
    if (data.sources) setJobsData(data)
    setJobsLoading(false)
  }

  const jobAction = async (action: string, id: string) => {
    await adminJobs({ action, id })
    fetchJobs()
  }
  const [trackerStats, setTrackerStats] = useState<{
    totalUsers: number; newUsers7d: number; proUsers: number; activeUsers7d: number
    totalApps: number; newApps7d: number; byStatus: Record<string, number>
    aiThisMonth: number; nurtureSent: number; nurtureSent7d: number; optouts: number
    recentUsers: { email: string; name: string | null; is_pro: boolean; created_at: string }[]
  } | null>(null)
  const [trackerLoading, setTrackerLoading] = useState(false)

  const fetchTrackerStats = async () => {
    setTrackerLoading(true)
    try {
      const res = await fetch('/api/admin/tracker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const json = await res.json()
      if (json.totalUsers !== undefined) setTrackerStats(json)
    } catch {}
    setTrackerLoading(false)
  }


  // ─── Weekly cases (the drip the casebook capture promises) ───────────────────
  interface WeeklyCase { id: string; sort_order: number; title: string; prompt: string; hint: string | null; published: boolean; created_at: string }
  const [weeklyCases, setWeeklyCases] = useState<WeeklyCase[]>([])
  const [weeklyCasesLoaded, setWeeklyCasesLoaded] = useState(false)
  const [newCase, setNewCase] = useState({ title: '', prompt: '', hint: '' })
  const [caseMsg, setCaseMsg] = useState('')
  const [caseSaving, setCaseSaving] = useState(false)

  const adminCases = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/admin/weekly-cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, ...payload }),
    })
    return res.json()
  }

  const fetchWeeklyCases = async () => {
    const json = await adminCases({ action: 'list' })
    if (json.cases) setWeeklyCases(json.cases)
    setWeeklyCasesLoaded(true)
  }

  const addWeeklyCase = async () => {
    if (!newCase.title.trim() || !newCase.prompt.trim()) { setCaseMsg('❌ Title and prompt are required'); return }
    setCaseSaving(true); setCaseMsg('')
    const json = await adminCases({ action: 'add', ...newCase })
    setCaseSaving(false)
    if (json.error) setCaseMsg(`❌ ${json.error}`)
    else { setCaseMsg('✓ Case added (unpublished — publish it to start sending)'); setNewCase({ title: '', prompt: '', hint: '' }); fetchWeeklyCases() }
  }

  const toggleWeeklyCase = async (id: string, published: boolean) => {
    await adminCases({ action: 'toggle', id, published })
    fetchWeeklyCases()
  }

  const deleteWeeklyCase = async (id: string) => {
    if (!window.confirm('Delete this case permanently? People who already received it are unaffected.')) return
    await adminCases({ action: 'delete', id })
    fetchWeeklyCases()
  }
  const [roasts, setRoasts] = useState<RoastResult[]>([])
  const [roastsLoading, setRoastsLoading] = useState(false)
  const [resourcePurchases, setResourcePurchases] = useState<ResourcePurchase[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [resourcesLoading, setResourcesLoading] = useState(false)
  const [consultationLeads, setConsultationLeads] = useState<ConsultationLead[]>([])
  const [consultationLeadsLoading, setConsultationLeadsLoading] = useState(false)

  const fetchConsultationLeads = async () => {
    setConsultationLeadsLoading(true)
    // via the server: RLS hides this table from the browser unless signed in to Supabase
    try {
      const res = await fetch('/api/admin/consultation-leads', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const j = await res.json()
      if (j.leads) setConsultationLeads(j.leads)
    } catch {}
    setConsultationLeadsLoading(false)
  }


  // ─── Manual Access State ─────────────────────────────────────────────────────
  const [manualAccessList, setManualAccessList] = useState<ManualAccess[]>([])
  const [manualAccessLoading, setManualAccessLoading] = useState(false)
  const [manualAccessEmail, setManualAccessEmail] = useState('')
  const [manualAccessType, setManualAccessType] = useState('Resource Pack (all resources)')
  const [manualAccessSubmitting, setManualAccessSubmitting] = useState(false)
  const [manualAccessError, setManualAccessError] = useState('')
  const [manualAccessSuccess, setManualAccessSuccess] = useState('')

  const fetchManualAccess = async () => {
    setManualAccessLoading(true)
    try {
      const j = await adminData({ action: 'manual_access' })
      if (j.access) setManualAccessList(j.access)
    } catch {}
    setManualAccessLoading(false)
  }

  const grantAccess = async () => {
    if (!manualAccessEmail.trim()) { setManualAccessError('Email is required'); return }
    setManualAccessSubmitting(true)
    setManualAccessError('')
    setManualAccessSuccess('')
    const j = await adminData({ action: 'grant_access', email: manualAccessEmail, accessType: manualAccessType })
      .catch(() => ({ error: 'could not reach the server' }))
    if (j.error) {
      setManualAccessError('Failed to grant access: ' + j.error)
    } else {
      setManualAccessSuccess(`Access granted to ${manualAccessEmail.trim()}`)
      setManualAccessEmail('')
      await fetchManualAccess()
    }
    setManualAccessSubmitting(false)
  }

  const revokeAccess = async (id: string, email: string) => {
    setManualAccessError('')
    setManualAccessSuccess('')
    const j = await adminData({ action: 'revoke_access', id }).catch(() => ({ error: 'could not reach the server' }))
    if (j.error) {
      setManualAccessError('Failed to revoke access: ' + j.error)
    } else {
      setManualAccessList(prev => prev.filter(a => a.id !== id))
      setManualAccessSuccess(`Access revoked for ${email}`)
    }
  }

  const fetchResources = async () => {
    setResourcesLoading(true)
    try {
      const j = await adminData({ action: 'resources' })
      if (j.purchases) setResourcePurchases(j.purchases)
      if (j.leads) setLeads(j.leads)
    } catch {}
    setResourcesLoading(false)
  }

  const fetchRoasts = async () => {
    setRoastsLoading(true)
    try {
      const j = await adminData({ action: 'roasts' })
      if (j.roasts) setRoasts(j.roasts)
    } catch {}
    setRoastsLoading(false)
  }

  const refreshAll = () => {
    fetchConsultationLeads(); fetchResources(); fetchJobs(); fetchWeeklyCases(); fetchTrackerStats(); fetchRoasts(); fetchManualAccess()
  }

  const login = async () => {
    setError('')
    const j = await adminData({ action: 'login' }).catch(() => ({ error: 'Could not reach the server. Try again.' }))
    if (j.success) {
      setAuthed(true)
      refreshAll()
    } else {
      setError(j.error === 'Unauthorized' ? 'Incorrect password' : j.error || 'Could not log in')
    }
  }

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })

  if (!authed) {
    return (
      <main className="bc" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <BrandStyles />
        <style>{ADMIN_CSS}</style>
        <div className="ad-card" style={{ padding: '44px 36px', width: '100%', maxWidth: 400, textAlign: 'center' }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: '#2B50E8', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontWeight: 800, fontSize: 24, margin: '0 auto 22px' }}>B</div>
          <h1 style={{ fontFamily: 'var(--display)', fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 8 }}>Admin</h1>
          <p className="bc-muted" style={{ fontSize: 14, marginBottom: 28 }}>Beyond Campus · founders only</p>
          <input
            type="password"
            placeholder="Admin password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && login()}
            className="ad-input"
            style={{ width: '100%', marginBottom: 12 }}
          />
          {error && <p style={{ color: '#B42318', fontSize: 13, marginBottom: 12 }}>{error}</p>}
          <button onClick={login} className="bc-btn bc-btn-primary" style={{ width: '100%' }}>Log in</button>
        </div>
      </main>
    )
  }

  const tabs: { key: Tab; label: string; count?: string | number }[] = [
    { key: 'leads', label: 'Leads', count: consultationLeads.length },
    { key: 'resources', label: 'Payments', count: resourcePurchases.length },
    { key: 'jobs', label: 'Jobs', count: jobsData ? `${jobsData.counts.pending} pending` : undefined },
    { key: 'cases', label: 'Weekly cases', count: weeklyCases.length },
    { key: 'tracker', label: 'Tracker', count: trackerStats?.totalUsers },
    { key: 'roasts', label: 'Roasts', count: roasts.length },
    { key: 'access', label: 'Manual access', count: manualAccessList.length },
  ]

  return (
    <main className="bc" style={{ padding: '36px 20px 80px' }}>
      <BrandStyles />
      <style>{ADMIN_CSS}</style>

      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 26, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="bc-label" style={{ marginBottom: 8 }}>Beyond Campus · Admin</div>
            <h1 style={{ fontFamily: 'var(--display)', fontSize: 'clamp(34px, 5vw, 52px)', fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1 }}>Dashboard</h1>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a href="/mentor" className="bc-btn bc-btn-outline bc-btn-sm">Mentor portal</a>
            <button onClick={refreshAll} className="bc-btn bc-btn-primary bc-btn-sm">↻ Refresh</button>
          </div>
        </div>

        <div className="ad-tabs">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)} className={`ad-tab${activeTab === t.key ? ' on' : ''}`}>
              {t.label}{t.count !== undefined && <span className="ad-count">{t.count}</span>}
            </button>
          ))}
        </div>

        {/* Jobs Tab */}
        {activeTab === 'jobs' && (
          <div>
            {jobsLoading && !jobsData ? (
              <p style={{ color: 'rgba(18,18,18,0.54)', fontSize: 14 }}>Loading jobs engine...</p>
            ) : !jobsData ? (
              <p style={{ color: 'rgba(18,18,18,0.54)', fontSize: 14 }}>Could not load. Has the jobs SQL been run in Supabase?</p>
            ) : (
              <>
                {/* Sources + sync */}
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 16, padding: 20, marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#121212' }}>Company watchlist ({jobsData.sources.length})</div>
                    <button
                      onClick={async () => { setSyncing(true); setSyncReport(null); const r = await adminJobs({ action: 'sync_now' }); setSyncReport(r.report || null); setSyncing(false); fetchJobs() }}
                      disabled={syncing}
                      style={{ padding: '9px 18px', borderRadius: 100, background: '#2B50E8', border: 'none', color: '#FFFFFF', fontSize: 12.5, fontWeight: 700, cursor: syncing ? 'wait' : 'pointer', opacity: syncing ? 0.7 : 1 }}
                    >
                      {syncing ? '⏳ Syncing...' : '🔄 Sync Now'}
                    </button>
                  </div>

                  {syncReport && (
                    <div style={{ background: 'rgba(0,210,255,0.05)', border: '1px solid rgba(0,210,255,0.2)', borderRadius: 10, padding: '10px 14px', marginBottom: 14 }}>
                      {syncReport.map((r, i) => (
                        <div key={i} style={{ fontSize: 12.5, color: r.error ? '#B42318' : 'rgba(18,18,18,0.827)', padding: '2px 0' }}>
                          {r.source}: {r.error ? `❌ ${r.error}` : `${r.fetched} fetched · ${r.fresh} new · ${r.kept} kept → pending · ${r.expired} expired`}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add source */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                    <input value={srcForm.company} onChange={e => setSrcForm(f => ({ ...f, company: e.target.value }))} placeholder="Company name" style={{ flex: 1, minWidth: 140, padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                    <select value={srcForm.ats} onChange={e => setSrcForm(f => ({ ...f, ats: e.target.value }))} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }}>
                      <option value="greenhouse" style={{ background: '#FFFFFF' }}>Greenhouse</option>
                      <option value="lever" style={{ background: '#FFFFFF' }}>Lever</option>
                      <option value="ashby" style={{ background: '#FFFFFF' }}>Ashby</option>
                    </select>
                    <input value={srcForm.slug} onChange={e => setSrcForm(f => ({ ...f, slug: e.target.value }))} placeholder="board slug (e.g. razorpay)" style={{ flex: 1, minWidth: 140, padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                    <button
                      onClick={async () => {
                        setSrcMsg('Testing board...')
                        const r = await adminJobs({ action: 'add_source', ...srcForm })
                        if (r.error) setSrcMsg(`❌ ${r.error}`)
                        else { setSrcMsg(`✓ Added — board has ${r.postingCount} live postings`); setSrcForm({ company: '', ats: 'greenhouse', slug: '' }); fetchJobs() }
                      }}
                      style={{ padding: '10px 18px', borderRadius: 10, background: 'rgba(0,210,255,0.12)', border: '1px solid rgba(0,210,255,0.35)', color: '#0E7490', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
                    >
                      + Add
                    </button>
                  </div>
                  {srcMsg && <p style={{ fontSize: 12.5, color: srcMsg.startsWith('❌') ? '#B42318' : '#0F7A55', margin: '0 0 12px' }}>{srcMsg}</p>}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {jobsData.sources.map(s => (
                      <button
                        key={s.id}
                        onClick={async () => { await adminJobs({ action: 'toggle_source', id: s.id, active: !s.active }); fetchJobs() }}
                        title={s.active ? 'Click to pause' : 'Click to activate'}
                        style={{ padding: '6px 12px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: s.active ? 'rgba(16,185,129,0.1)' : 'rgba(18,18,18,0.056)', border: `1px solid ${s.active ? 'rgba(16,185,129,0.35)' : 'rgba(18,18,18,0.168)'}`, color: s.active ? '#0F7A55' : 'rgba(18,18,18,0.482)' }}
                      >
                        {s.company} · {s.ats}{!s.active && ' (paused)'}
                      </button>
                    ))}
                    {jobsData.sources.length === 0 && <span style={{ fontSize: 12.5, color: 'rgba(18,18,18,0.425)' }}>No sources yet — add companies above. Slug = the last part of boards.greenhouse.io/&lt;slug&gt; or jobs.lever.co/&lt;slug&gt;.</span>}
                  </div>
                </div>

                {/* Manual add */}
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 16, padding: 20, marginBottom: 20 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#121212', marginBottom: 12 }}>Add a job manually (LinkedIn / Naukri / anywhere)</div>
                  {!manualForm ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input value={manualPaste} onChange={e => setManualPaste(e.target.value)} placeholder="Paste job URL or full JD text" style={{ flex: 1, minWidth: 220, padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                      <button
                        onClick={async () => {
                          if (!manualPaste.trim()) return
                          setManualExtracting(true); setManualMsg('')
                          const isUrl = /^https?:\/\/\S+$/.test(manualPaste.trim())
                          const r = await adminJobs({ action: 'extract', ...(isUrl ? { url: manualPaste.trim() } : { text: manualPaste.trim() }) })
                          setManualExtracting(false)
                          if (r.error) setManualMsg(`❌ ${r.error}`)
                          else setManualForm({ company: r.company || '', role: r.role || '', location: r.location || '', job_url: isUrl ? manualPaste.trim() : '', jd_summary: r.jd_summary || '', domain: r.domain || 'other' })
                        }}
                        disabled={manualExtracting}
                        style={{ padding: '10px 18px', borderRadius: 10, background: '#2B50E8', border: 'none', color: '#FFFFFF', fontSize: 12.5, fontWeight: 700, cursor: manualExtracting ? 'wait' : 'pointer' }}
                      >
                        {manualExtracting ? '✨ Reading...' : '✨ Extract'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                        <input value={manualForm.company} onChange={e => setManualForm(f => f && { ...f, company: e.target.value })} placeholder="Company *" style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                        <input value={manualForm.role} onChange={e => setManualForm(f => f && { ...f, role: e.target.value })} placeholder="Role *" style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                        <input value={manualForm.location} onChange={e => setManualForm(f => f && { ...f, location: e.target.value })} placeholder="Location" style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                        <select value={manualForm.domain} onChange={e => setManualForm(f => f && { ...f, domain: e.target.value })} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }}>
                          {['consulting', 'finance', 'marketing', 'bd', 'operations', 'founders_office', 'other'].map(d => <option key={d} value={d} style={{ background: '#FFFFFF' }}>{d}</option>)}
                        </select>
                      </div>
                      <input value={manualForm.job_url} onChange={e => setManualForm(f => f && { ...f, job_url: e.target.value })} placeholder="Job URL *" style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                      <textarea value={manualForm.jd_summary} onChange={e => setManualForm(f => f && { ...f, jd_summary: e.target.value })} placeholder="One-line summary" rows={2} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none', resize: 'vertical', fontFamily: 'inherit' }} />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={async () => {
                            const r = await adminJobs({ action: 'manual_add', ...manualForm, publish: true })
                            if (r.error) setManualMsg(`❌ ${r.error}`)
                            else { setManualMsg('✓ Published'); setManualForm(null); setManualPaste(''); fetchJobs() }
                          }}
                          style={{ padding: '10px 20px', borderRadius: 10, background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.4)', color: '#0F7A55', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
                        >
                          Publish now
                        </button>
                        <button onClick={() => { setManualForm(null); setManualMsg('') }} style={{ padding: '10px 20px', borderRadius: 10, background: 'rgba(18,18,18,0.056)', border: '1px solid rgba(18,18,18,0.168)', color: 'rgba(18,18,18,0.655)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  {manualMsg && <p style={{ fontSize: 12.5, color: manualMsg.startsWith('❌') ? '#B42318' : '#0F7A55', margin: '10px 0 0' }}>{manualMsg}</p>}
                </div>

                {/* Pending queue */}
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 16, padding: 20, marginBottom: 20 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#121212', marginBottom: 12 }}>Pending review ({jobsData.pending.length})</div>
                  {jobsData.pending.length === 0 && <p style={{ fontSize: 13, color: 'rgba(18,18,18,0.425)', margin: 0 }}>Queue is clear 🎉 Run a sync or add sources to fill it.</p>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {jobsData.pending.map(j => (
                      <div key={j.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(18,18,18,0.042)', borderRadius: 12, padding: '12px 14px', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 220 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#121212' }}>{j.company} — {j.role}</div>
                          <div style={{ fontSize: 12, color: 'rgba(18,18,18,0.597)', marginTop: 2 }}>{j.location || 'Location n/a'} · <span style={{ color: '#1D3AB5' }}>{j.domain}</span>{j.jd_summary ? ` · ${j.jd_summary}` : ''}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                          <a href={j.job_url} target="_blank" rel="noopener noreferrer" style={{ padding: '7px 12px', borderRadius: 8, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.168)', color: 'rgba(18,18,18,0.712)', fontSize: 11.5, fontWeight: 700, textDecoration: 'none' }}>View ↗</a>
                          <button onClick={() => jobAction('approve', j.id)} style={{ padding: '7px 14px', borderRadius: 8, background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.4)', color: '#0F7A55', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>✓ Publish</button>
                          <button onClick={() => jobAction('reject', j.id)} style={{ padding: '7px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', color: '#B42318', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Published */}
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 16, padding: 20 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#121212', marginBottom: 12 }}>
                    Live on the board ({jobsData.counts.published}) <span style={{ color: 'rgba(18,18,18,0.425)', fontWeight: 600, fontSize: 12 }}>· {jobsData.counts.expired} expired</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {jobsData.published.map(j => (
                      <div key={j.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(18,18,18,0.028)', borderRadius: 10, padding: '9px 14px', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 200, fontSize: 12.5, color: 'rgba(18,18,18,0.885)' }}>
                          <span style={{ fontWeight: 700, color: '#121212' }}>{j.company}</span> — {j.role} <span style={{ color: 'rgba(18,18,18,0.482)' }}>· {j.domain}</span>
                        </div>
                        <button onClick={() => jobAction('expire', j.id)} style={{ padding: '5px 12px', borderRadius: 8, background: 'none', border: '1px solid rgba(18,18,18,0.168)', color: 'rgba(18,18,18,0.54)', fontSize: 11, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>Take down</button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tracker Tab */}
        {activeTab === 'tracker' && (
          <div>
            {trackerLoading && !trackerStats ? (
              <p style={{ color: 'rgba(18,18,18,0.54)', fontSize: 14 }}>Loading tracker stats...</p>
            ) : !trackerStats ? (
              <p style={{ color: 'rgba(18,18,18,0.54)', fontSize: 14 }}>Could not load tracker stats. Has the tracker SQL been run?</p>
            ) : (
              <>
                {/* Headline stats */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 24 }}>
                  {[
                    [String(trackerStats.totalUsers), 'Signups', `+${trackerStats.newUsers7d} this week`, '#5B3FD6'],
                    [String(trackerStats.activeUsers7d), 'Active (7d)', 'touched their board', '#2B50E8'],
                    [String(trackerStats.proUsers), 'Pro users', trackerStats.totalUsers ? `${Math.round((trackerStats.proUsers / trackerStats.totalUsers) * 100)}% conversion` : '—', '#0F7A55'],
                    [String(trackerStats.totalApps), 'Applications', `+${trackerStats.newApps7d} this week`, '#0E7490'],
                    [String(trackerStats.aiThisMonth), 'AI generations', 'this month', '#B45309'],
                    [String(trackerStats.nurtureSent), 'Nurture emails', `+${trackerStats.nurtureSent7d} this week · ${trackerStats.optouts} opted out`, '#B42318'],
                  ].map(([num, label, sub, color]) => (
                    <div key={label} style={{ background: '#FFFFFF', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 16, padding: '18px 20px' }}>
                      <div style={{ fontSize: 26, fontWeight: 800, color: color as string }}>{num}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#121212', marginTop: 4 }}>{label}</div>
                      <div style={{ fontSize: 11.5, color: 'rgba(18,18,18,0.54)', marginTop: 2 }}>{sub}</div>
                    </div>
                  ))}
                </div>

                {/* Pipeline breakdown */}
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 16, padding: 20, marginBottom: 24 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#121212', marginBottom: 14 }}>All applications by stage</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {Object.entries(trackerStats.byStatus).map(([status, n]) => {
                      const max = Math.max(1, ...Object.values(trackerStats.byStatus))
                      const colors: Record<string, string> = { saved: '#1D3AB5', applied: '#2B50E8', replied: '#0E7490', interview: '#B45309', offer: '#0F7A55', rejected: '#B42318' }
                      return (
                        <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span style={{ width: 80, fontSize: 12.5, color: 'rgba(18,18,18,0.77)', fontWeight: 600, textTransform: 'capitalize' }}>{status}</span>
                          <div style={{ flex: 1, height: 16, background: 'rgba(18,18,18,0.056)', borderRadius: 6, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${(n / max) * 100}%`, background: colors[status], borderRadius: 6, minWidth: n > 0 ? 5 : 0 }} />
                          </div>
                          <span style={{ width: 40, fontSize: 13, fontWeight: 800, color: '#121212', textAlign: 'right' }}>{n}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Recent signups */}
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 16, padding: 20, overflowX: 'auto' }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#121212', marginBottom: 14 }}>Latest signups</div>
                  <table>
                    <thead>
                      <tr>
                        {['Name', 'Email', 'Plan', 'Joined'].map(h => (
                          <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'rgba(18,18,18,0.482)', borderBottom: '1px solid rgba(18,18,18,0.112)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {trackerStats.recentUsers.map(u => (
                        <tr key={u.email}>
                          <td style={{ padding: '10px 12px', fontSize: 13.5, color: '#121212', fontWeight: 600, borderBottom: '1px solid rgba(18,18,18,0.056)' }}>{u.name || '—'}</td>
                          <td style={{ padding: '10px 12px', fontSize: 13, color: 'rgba(18,18,18,0.712)', borderBottom: '1px solid rgba(18,18,18,0.056)' }}>{u.email}</td>
                          <td style={{ padding: '10px 12px', borderBottom: '1px solid rgba(18,18,18,0.056)' }}>
                            <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 100, background: u.is_pro ? 'rgba(16,185,129,0.12)' : 'rgba(18,18,18,0.084)', color: u.is_pro ? '#0F7A55' : 'rgba(18,18,18,0.597)' }}>
                              {u.is_pro ? 'PRO' : 'FREE'}
                            </span>
                          </td>
                          <td style={{ padding: '10px 12px', fontSize: 12.5, color: 'rgba(18,18,18,0.54)', borderBottom: '1px solid rgba(18,18,18,0.056)' }}>{formatDate(u.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* Weekly cases Tab */}
        {activeTab === 'cases' && (
          <div>
            {/* Weekly case drip — separate table, shown even if the stats above fail to load */}
            <div style={{ background: '#FFFFFF', border: '1px solid rgba(123,97,255,0.2)', borderRadius: 16, padding: 20, marginTop: 24 }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#121212', marginBottom: 4 }}>🧩 Weekly case drip</div>
              <p style={{ fontSize: 12.5, color: 'rgba(18,18,18,0.597)', margin: '0 0 16px', lineHeight: 1.6 }}>
                Published cases send every <strong style={{ color: '#5B3FD6' }}>Wednesday</strong> to people who downloaded a casebook — each person gets the next case they haven&apos;t seen, in order. Add cases here; they start unpublished.
              </p>

              {/* Add form */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                <input value={newCase.title} onChange={e => setNewCase(c => ({ ...c, title: e.target.value }))} placeholder="Case title (e.g. 'Market entry: D2C coffee brand')" style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                <textarea value={newCase.prompt} onChange={e => setNewCase(c => ({ ...c, prompt: e.target.value }))} placeholder="The case prompt — the question the reader should crack. Line breaks are preserved." rows={4} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }} />
                <input value={newCase.hint} onChange={e => setNewCase(c => ({ ...c, hint: e.target.value }))} placeholder="Framework nudge (optional) — e.g. 'Think market size → competition → entry mode'" style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.14)', color: '#121212', fontSize: 13, outline: 'none' }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button onClick={addWeeklyCase} disabled={caseSaving} style={{ padding: '10px 20px', borderRadius: 10, background: '#2B50E8', border: 'none', color: '#FFFFFF', fontSize: 12.5, fontWeight: 700, cursor: caseSaving ? 'wait' : 'pointer' }}>
                    {caseSaving ? 'Adding…' : '+ Add case'}
                  </button>
                  {caseMsg && <span style={{ fontSize: 12.5, color: caseMsg.startsWith('❌') ? '#B42318' : '#0F7A55' }}>{caseMsg}</span>}
                </div>
              </div>

              {/* Case list */}
              {!weeklyCasesLoaded ? (
                <p style={{ fontSize: 13, color: 'rgba(18,18,18,0.425)', margin: 0 }}>Loading cases…</p>
              ) : weeklyCases.length === 0 ? (
                <p style={{ fontSize: 13, color: 'rgba(18,18,18,0.425)', margin: 0 }}>No cases yet. Add your first above — nothing sends on Wednesday until at least one is published.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {weeklyCases.map(c => (
                    <div key={c.id} style={{ background: 'rgba(18,18,18,0.042)', borderRadius: 12, padding: '12px 14px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: 'rgba(18,18,18,0.425)', flexShrink: 0, paddingTop: 2 }}>#{c.sort_order}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#121212' }}>{c.title}</div>
                        <div style={{ fontSize: 12, color: 'rgba(18,18,18,0.597)', marginTop: 3, lineHeight: 1.5, whiteSpace: 'pre-line', maxHeight: 60, overflow: 'hidden' }}>{c.prompt}</div>
                        {c.hint && <div style={{ fontSize: 11.5, color: '#1D3AB5', marginTop: 4 }}>💡 {c.hint}</div>}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <button onClick={() => toggleWeeklyCase(c.id, !c.published)} style={{ padding: '6px 12px', borderRadius: 8, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', background: c.published ? 'rgba(16,185,129,0.12)' : 'rgba(18,18,18,0.056)', border: `1px solid ${c.published ? 'rgba(16,185,129,0.4)' : 'rgba(18,18,18,0.168)'}`, color: c.published ? '#0F7A55' : 'rgba(18,18,18,0.54)' }}>
                          {c.published ? '● Live' : 'Draft'}
                        </button>
                        <button onClick={() => deleteWeeklyCase(c.id)} style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#B42318', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Resources Tab */}
        {activeTab === 'resources' && (
          <div>
            {/* Stats row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
              <div className="stat-card">
                <div style={{ fontSize: 12, color: 'rgba(18,18,18,0.54)', marginBottom: 8, fontWeight: 600 }}>RESOURCE PACK SALES</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#2B50E8' }}>{resourcePurchases.length}</div>
              </div>
              <div className="stat-card">
                <div style={{ fontSize: 12, color: 'rgba(18,18,18,0.54)', marginBottom: 8, fontWeight: 600 }}>RESOURCE REVENUE</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#0F7A55' }}>₹{resourcePurchases.reduce((s, r) => s + r.amount, 0).toLocaleString()}</div>
              </div>
              <div className="stat-card">
                <div style={{ fontSize: 12, color: 'rgba(18,18,18,0.54)', marginBottom: 8, fontWeight: 600 }}>EMAIL LEADS</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: '#B45309' }}>{leads.length}</div>
              </div>
            </div>

            {/* Purchases table */}
            <div style={{ fontSize: 14, fontWeight: 700, color: '#121212', marginBottom: 12 }}>Resource Pack Purchases</div>
            {resourcesLoading ? (
              <div style={{ color: 'rgba(18,18,18,0.54)', padding: 40, textAlign: 'center' }}>Loading...</div>
            ) : (
              <div style={{ background: 'rgba(18,18,18,0.028)', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 20, overflow: 'hidden', marginBottom: 32 }}>
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Payment ID</th>
                        <th>Amount</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resourcePurchases.length === 0 ? (
                        <tr><td colSpan={4} style={{ textAlign: 'center', color: 'rgba(18,18,18,0.425)', padding: 32 }}>No purchases yet</td></tr>
                      ) : resourcePurchases.map(p => (
                        <tr key={p.id}>
                          <td>{p.email || '—'}</td>
                          <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.payment_id}</td>
                          <td style={{ color: '#0F7A55', fontWeight: 700 }}>₹{p.amount}</td>
                          <td style={{ color: 'rgba(18,18,18,0.54)' }}>{formatDate(p.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Leads table */}
            <div style={{ fontSize: 14, fontWeight: 700, color: '#121212', marginBottom: 12 }}>Email Leads</div>
            <div style={{ background: 'rgba(18,18,18,0.028)', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 20, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Resource</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.length === 0 ? (
                      <tr><td colSpan={3} style={{ textAlign: 'center', color: 'rgba(18,18,18,0.425)', padding: 32 }}>No leads yet</td></tr>
                    ) : leads.map(l => (
                      <tr key={l.id}>
                        <td>{l.email}</td>
                        <td style={{ color: 'rgba(18,18,18,0.655)', fontSize: 13 }}>{l.resource}</td>
                        <td style={{ color: 'rgba(18,18,18,0.54)' }}>{formatDate(l.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Manual Access Tab */}
        {activeTab === 'access' && (
          <div>
            {/* Grant form */}
            <div style={{ background: 'rgba(91,63,214,0.05)', border: '1px solid rgba(91,63,214,0.2)', borderRadius: 20, padding: 32, marginBottom: 32 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#121212', marginBottom: 6 }}>Grant Resource Access</div>
              <div style={{ fontSize: 14, color: 'rgba(18,18,18,0.597)', marginBottom: 28 }}>
                Give a specific person full access to all resources — useful for testers, partners, or community members. Cohort students (anyone added in /mentor) already get the pack and Tracker Pro automatically, so no need to add them here.</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <input
                  type="email"
                  placeholder="Email address"
                  value={manualAccessEmail}
                  onChange={e => { setManualAccessEmail(e.target.value); setManualAccessError(''); setManualAccessSuccess('') }}
                  onKeyDown={e => e.key === 'Enter' && grantAccess()}
                  style={{ width: '100%', padding: '13px 16px', borderRadius: 12, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.168)', color: '#121212', fontSize: 15, outline: 'none' }}
                />
                <select
                  value={manualAccessType}
                  onChange={e => setManualAccessType(e.target.value)}
                  style={{ width: '100%', padding: '13px 16px', borderRadius: 12, background: 'rgba(18,18,18,0.07)', border: '1px solid rgba(18,18,18,0.168)', color: '#121212', fontSize: 15, outline: 'none', cursor: 'pointer' }}
                >
                  <option value="Resource Pack (all resources)">Resource Pack (all resources)</option>
                  <option value="Cold Email Pack only">Cold Email Pack only</option>
                  <option value="LinkedIn Scripts only">LinkedIn Scripts only</option>
                </select>
                {manualAccessError && <div style={{ color: '#B42318', fontSize: 13 }}>{manualAccessError}</div>}
                {manualAccessSuccess && <div style={{ color: '#0F7A55', fontSize: 13 }}>{manualAccessSuccess}</div>}
                <button
                  onClick={grantAccess}
                  disabled={manualAccessSubmitting}
                  style={{ padding: '13px 24px', borderRadius: 12, background: manualAccessSubmitting ? 'rgba(91,63,214,0.3)' : '#2B50E8', color: '#FFFFFF', fontWeight: 700, fontSize: 15, border: 'none', cursor: manualAccessSubmitting ? 'not-allowed' : 'pointer' }}
                >
                  {manualAccessSubmitting ? 'Granting...' : 'Grant Access →'}
                </button>
              </div>
            </div>

            {/* Access list */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#121212' }}>Manually Granted Access</div>
              <button onClick={fetchManualAccess} style={{ padding: '8px 16px', borderRadius: 100, background: 'rgba(91,63,214,0.1)', border: '1px solid rgba(91,63,214,0.25)', color: '#5B3FD6', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                ↻ Refresh
              </button>
            </div>
            <div style={{ background: 'rgba(18,18,18,0.028)', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 20, overflow: 'hidden' }}>
              {manualAccessLoading ? (
                <div style={{ padding: 60, textAlign: 'center', color: 'rgba(18,18,18,0.425)' }}>Loading...</div>
              ) : manualAccessList.length === 0 ? (
                <div style={{ padding: 60, textAlign: 'center', color: 'rgba(18,18,18,0.425)' }}>No manual access granted yet</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Access Type</th>
                        <th>Granted At</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {manualAccessList.map(a => (
                        <tr key={a.id}>
                          <td style={{ fontWeight: 500, color: '#121212' }}>{a.email}</td>
                          <td>
                            <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 100, background: 'rgba(91,63,214,0.12)', color: '#5B3FD6', border: '1px solid rgba(91,63,214,0.25)', fontWeight: 600 }}>
                              {a.access_type}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: 'rgba(18,18,18,0.54)' }}>{formatDate(a.granted_at)}</td>
                          <td>
                            <button
                              onClick={() => revokeAccess(a.id, a.email)}
                              style={{ padding: '6px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#B42318', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                            >
                              Revoke
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Roasts Tab */}
        {activeTab === 'roasts' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
              <button onClick={fetchRoasts} style={{ padding: '10px 20px', borderRadius: 100, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', color: '#B42318', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                ↻ Refresh
              </button>
            </div>
            <div style={{ background: 'rgba(18,18,18,0.028)', border: '1px solid rgba(18,18,18,0.112)', borderRadius: 20, overflow: 'hidden' }}>
              {roastsLoading ? (
                <div style={{ padding: 60, textAlign: 'center', color: 'rgba(18,18,18,0.425)' }}>Loading roasts...</div>
              ) : roasts.length === 0 ? (
                <div style={{ padding: 60, textAlign: 'center', color: 'rgba(18,18,18,0.425)' }}>No roasts yet</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Score</th>
                        <th>Grade</th>
                        <th>Domain</th>
                        <th>Tone</th>
                        <th>Date</th>
                        <th>Link</th>
                      </tr>
                    </thead>
                    <tbody>
                      {roasts.map(r => (
                        <tr key={r.id}>
                          <td style={{ color: r.email ? 'rgba(18,18,18,1.0)' : 'rgba(18,18,18,0.367)', fontStyle: r.email ? 'normal' : 'italic' }}>
                            {r.email || 'anonymous'}
                          </td>
                          <td>
                            <span style={{ fontWeight: 800, color: r.overall_score >= 70 ? '#0F7A55' : r.overall_score >= 50 ? '#B45309' : '#B42318' }}>
                              {r.overall_score}/100
                            </span>
                          </td>
                          <td>
                            <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 100, fontWeight: 700, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#B42318' }}>
                              {r.grade} · {r.grade_label}
                            </span>
                          </td>
                          <td style={{ color: 'rgba(18,18,18,0.77)', fontSize: 13 }}>{r.domain || '—'}</td>
                          <td>
                            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 100, background: r.tone === 'savage' ? 'rgba(239,68,68,0.12)' : r.tone === 'recruiter' ? 'rgba(43,80,232,0.12)' : 'rgba(18,18,18,0.084)', color: r.tone === 'savage' ? '#B42318' : r.tone === 'recruiter' ? '#1D3AB5' : 'rgba(18,18,18,0.655)', border: '1px solid', borderColor: r.tone === 'savage' ? 'rgba(239,68,68,0.2)' : r.tone === 'recruiter' ? 'rgba(43,80,232,0.2)' : 'rgba(18,18,18,0.14)' }}>
                              {r.tone}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: 'rgba(18,18,18,0.54)' }}>{formatDate(r.created_at)}</td>
                          <td>
                            <a href={`/resources/resume-roast/results/${r.id}`} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#1D3AB5', fontWeight: 600 }}>
                              View →
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'rgba(18,18,18,0.31)' }}>
              {roasts.length} roasts total · {roasts.filter(r => r.email).length} with email
            </div>
          </div>
        )}

        {/* Consultation Leads Tab */}
        {activeTab === 'leads' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Consultation Leads</h2>
                <p style={{ fontSize: 13, color: 'rgba(18,18,18,0.54)' }}>{consultationLeads.length} total · sorted by newest first</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={fetchConsultationLeads} style={{ padding: '8px 16px', borderRadius: 100, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', color: '#0F7A55', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  ↻ Refresh
                </button>
                <button
                  onClick={() => {
                    const headers = ['Name', 'Phone', 'Email', 'Interested In', 'College', 'Grad Year', 'Submitted At']
                    const rows = consultationLeads.map(l => [l.full_name, l.phone, l.email, l.interested_in, l.college || '', l.graduation_year || '', l.created_at])
                    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
                    const blob = new Blob([csv], { type: 'text/csv' })
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url; a.download = 'consultation_leads.csv'; a.click()
                    URL.revokeObjectURL(url)
                  }}
                  style={{ padding: '8px 16px', borderRadius: 100, background: 'rgba(43,80,232,0.1)', border: '1px solid rgba(43,80,232,0.25)', color: '#1D3AB5', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  ↓ Export CSV
                </button>
              </div>
            </div>
            {consultationLeadsLoading ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'rgba(18,18,18,0.54)' }}>Loading leads...</div>
            ) : consultationLeads.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'rgba(18,18,18,0.425)', fontSize: 15 }}>No consultation leads yet. They&apos;ll appear here after the first form submission.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(18,18,18,0.112)' }}>
                      {['Name', 'Phone', 'Email', 'Interested In', 'College', 'Grad Year', 'Submitted At'].map(h => (
                        <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: 'rgba(18,18,18,0.54)', fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {consultationLeads.map((lead, i) => (
                      <tr key={lead.id} style={{ borderBottom: '1px solid rgba(18,18,18,0.07)', background: i % 2 === 0 ? 'transparent' : 'rgba(18,18,18,0.014)' }}>
                        <td style={{ padding: '12px 12px', fontWeight: 600, color: '#121212' }}>{lead.full_name}</td>
                        <td style={{ padding: '12px 12px', color: 'rgba(18,18,18,0.885)' }}>
                          <a href={`tel:${lead.phone}`} style={{ color: '#1D3AB5', textDecoration: 'none' }}>{lead.phone}</a>
                        </td>
                        <td style={{ padding: '12px 12px', color: 'rgba(18,18,18,0.885)' }}>
                          <a href={`mailto:${lead.email}`} style={{ color: '#1D3AB5', textDecoration: 'none' }}>{lead.email}</a>
                        </td>
                        <td style={{ padding: '12px 12px' }}>
                          <span style={{ padding: '3px 10px', borderRadius: 100, fontSize: 11, fontWeight: 700, background: lead.interested_in.includes('Placement') ? 'rgba(123,97,255,0.15)' : lead.interested_in.includes('Internship') ? 'rgba(43,80,232,0.15)' : 'rgba(18,18,18,0.112)', color: lead.interested_in.includes('Placement') ? '#5B3FD6' : lead.interested_in.includes('Internship') ? '#1D3AB5' : 'rgba(18,18,18,0.655)', border: '1px solid', borderColor: lead.interested_in.includes('Placement') ? 'rgba(123,97,255,0.25)' : lead.interested_in.includes('Internship') ? 'rgba(43,80,232,0.25)' : 'rgba(18,18,18,0.14)' }}>
                            {lead.interested_in}
                          </span>
                        </td>
                        <td style={{ padding: '12px 12px', color: 'rgba(18,18,18,0.712)', fontSize: 12 }}>{lead.college || '—'}</td>
                        <td style={{ padding: '12px 12px', color: 'rgba(18,18,18,0.712)', fontSize: 12 }}>{lead.graduation_year || '—'}</td>
                        <td style={{ padding: '12px 12px', color: 'rgba(18,18,18,0.54)', fontSize: 12, whiteSpace: 'nowrap' }}>
                          {new Date(lead.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </main>
  )
}