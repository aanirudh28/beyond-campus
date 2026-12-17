'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { actionLines, actionProgress, avgScore, fmtWhen, gcalUrl, istDate, mondayOf, SESSION_TYPES, SLOT_MINUTES, typeInfo, type Scores } from '@/lib/sessions-shared'
import { Avatar, CurriculumGrid } from '@/app/components/sessions/ui'
import ActionChecklist from '@/app/components/sessions/ActionChecklist'
import PrepKit, { type PrepCall } from './PrepKit'
import Momentum, { streaks, type DayActivity } from './Momentum'
import TodayCard, { type Move } from './TodayCard'
import ReportOffer, { type Placement } from './ReportOffer'
import DebriefForm, { OUTCOMES, type Debrief } from './DebriefForm'
import AlumniSection from './AlumniSection'
import { ScoreBars, scoreColor } from '@/app/components/sessions/Scores'
import { DB_CSS, EmptyNote, RESOURCE_CATS, RESOURCES, Ring, SectionHead, Stat, ToolCard } from './parts'

type Profile = {
  id: string
  name: string
  email: string
  stage: number
  cold_emails_sent: number
  interview_calls: number
  is_placed: boolean
  joined_at: string
}

type App = { company: string; role: string; status: string; status_changed_at: string; applied_at: string | null; job_url: string | null; follow_up_date: string | null; follow_up_count: number }

type Progress = { member: false } | {
  member: true
  cohort: string | null
  mentor: { name: string; title: string | null; photo_url: string | null } | null
  done: string[]
  total: number
  noShows: number
  next: { type: string | null; startsAt: string | null; mentorName: string | null; meetLink: string | null } | null
  calls: { company: string; role: string | null; date: string | null; interviewer: string | null; recruiter: string | null; interviewerLinkedin: string | null; jdLink: string | null }[]
  actions: { bookingId: string; text: string; done: string[]; type: string | null; date: string | null; mentorName: string | null }[]
  sessionDates: string[]
  scored: { type: string | null; date: string | null; company: string | null; scores: Scores }[]
}

type Call = PrepCall & { sources: Set<'mock' | 'tracker'> }

const STAGES = [
  { icon: '🎯', label: 'Joined Beyond Campus' },
  { icon: '📄', label: 'Resume Reviewed' },
  { icon: '📧', label: 'Started Outreach' },
  { icon: '📞', label: 'Got Interview Call' },
  { icon: '🎉', label: 'Got Placed!' },
]

const PIPELINE = [
  { id: 'saved', label: 'Saved', color: '#64748b' },
  { id: 'applied', label: 'Applied', color: '#4F7CFF' },
  { id: 'replied', label: 'Replied', color: '#7B61FF' },
  { id: 'interview', label: 'Interview', color: '#06b6d4' },
  { id: 'offer', label: 'Offer', color: '#22c55e' },
]

const NAV = [
  { id: 'overview', label: 'Overview' },
  { id: 'mentorship', label: '1:1 Mentorship' },
  { id: 'interviews', label: 'Interview calls' },
  { id: 'alumni', label: 'Alumni' },
  { id: 'jobhunt', label: 'Job hunt' },
  { id: 'resources', label: 'Resources' },
  { id: 'checkin', label: 'Weekly check-in' },
]

const getMonday = () => {
  const d = new Date()
  const day = d.getDay()
  const monday = new Date(d)
  monday.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
  return monday.toISOString().split('T')[0]
}

const getMotivationalLine = (stage: number) => {
  if (stage === 1) return "Let's get started. First up: get your resume sorted."
  if (stage === 2) return 'Resume done. Time to flood inboxes 📧'
  if (stage === 3) return "You're in outreach mode. Consistency wins here. Keep going."
  if (stage === 4) return "Interview calls coming in. Now it's prep time 💪"
  return "You got placed! You're an inspiration to the whole community 🎉"
}

const fmtShort = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }) : ''

export default function DashboardPage() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()

  const [profile, setProfile] = useState<Profile | null>(null)
  const [apps, setApps] = useState<App[]>([])
  const [progress, setProgress] = useState<Progress | null>(null)
  const [hasCheckedIn, setHasCheckedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [active, setActive] = useState('overview')
  const [resCat, setResCat] = useState<string>('all')
  const [goal, setGoal] = useState(5)
  const [events, setEvents] = useState<string[]>([])
  const [aptiTimes, setAptiTimes] = useState<string[]>([])
  const [prepFor, setPrepFor] = useState<Call | null>(null)
  const [prepAccess, setPrepAccess] = useState(false)
  const [placements, setPlacements] = useState<Placement[]>([])
  const [offerFor, setOfferFor] = useState<{ company?: string; role?: string | null } | null>(null)
  const [debriefs, setDebriefs] = useState<Debrief[]>([])
  const [debriefFor, setDebriefFor] = useState<{ initial?: Debrief | null; company?: string; role?: string | null } | null>(null)
  const [prepCompany, setPrepCompany] = useState('')
  const [prepRole, setPrepRole] = useState('')
  const [userId, setUserId] = useState('')
  const [userEmail, setUserEmail] = useState('')

  const [coldEmails, setColdEmails] = useState(0)
  const [gotInterview, setGotInterview] = useState<boolean | null>(null)
  const [mood, setMood] = useState('')
  const [checkingIn, setCheckingIn] = useState(false)
  const [checkinDone, setCheckinDone] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const user = (await supabase.auth.getSession()).data.session?.user ?? null // local read: no auth-server/DB round trip; RLS still guards data
      if (!user) { router.push('/login'); return }
      const since = new Date(Date.now() - 120 * 86400000).toISOString()
      const [profileRes, checkinRes, appsRes, prog, access, placed, debriefRes, tpRes, evRes, aptiRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('checkins').select('id').eq('user_id', user.id).eq('week_start', getMonday()).maybeSingle(),
        supabase.from('applications').select('company, role, status, status_changed_at, applied_at, job_url, follow_up_date, follow_up_count').eq('user_id', user.id),
        fetch('/api/sessions/progress', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/dashboard/prep', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/placements', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/debriefs', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
        supabase.from('tracker_profiles').select('weekly_goal').eq('user_id', user.id).maybeSingle(),
        supabase.from('application_events').select('created_at').eq('user_id', user.id).gte('created_at', since).limit(3000),
        supabase.from('apti_attempts').select('created_at').eq('user_id', user.id).gte('created_at', since).limit(5000),
      ])
      // Google/LinkedIn sign-ins never got a profiles row: create it now instead of rendering nothing
      let prof: Profile | null = profileRes.data
      if (!prof) {
        const made = await fetch('/api/dashboard/profile', { method: 'POST' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
        prof = made?.profile ?? null
      }
      if (!alive) return
      setUserId(user.id)
      setPrepAccess(!!access?.access)
      setPlacements(placed?.placements || [])
      setDebriefs(debriefRes?.mine || [])
      setUserEmail(user.email || '')
      if (tpRes.data?.weekly_goal) setGoal(tpRes.data.weekly_goal)
      setEvents((evRes.data || []).map((e: { created_at: string }) => e.created_at))
      setAptiTimes((aptiRes.data || []).map((e: { created_at: string }) => e.created_at))
      setProfile(prof)
      setHasCheckedIn(!!checkinRes.data)
      setApps((appsRes.data as App[]) || [])
      setProgress(prog)
      setLoading(false)
    })()
    return () => { alive = false }
  }, [supabase, router, reload])

  // highlight the section currently on screen
  useEffect(() => {
    if (loading) return
    const obs = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
    }, { rootMargin: '-35% 0px -60% 0px' })
    NAV.forEach(n => { const el = document.getElementById(n.id); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [loading])

  const member = progress && progress.member ? progress : null

  const calls = useMemo(() => {
    const map = new Map<string, Call>()
    const add = (src: 'mock' | 'tracker', x: Omit<Call, 'sources' | 'offer'> & { offer?: boolean }) => {
      const key = x.company.trim().toLowerCase()
      if (!key) return
      const c = map.get(key)
      if (c) {
        c.sources.add(src); c.offer ||= !!x.offer; c.role ||= x.role
        c.interviewer ||= x.interviewer; c.recruiter ||= x.recruiter; c.interviewerLinkedin ||= x.interviewerLinkedin
        c.jdLink ||= x.jdLink; c.jobUrl ||= x.jobUrl
        if (x.date && (!c.date || x.date > c.date)) c.date = x.date
      } else map.set(key, { ...x, company: x.company.trim(), offer: !!x.offer, sources: new Set([src]) })
    }
    member?.calls.forEach(c => add('mock', c))
    apps.filter(a => a.status === 'interview' || a.status === 'offer')
      .forEach(a => add('tracker', { company: a.company, role: a.role, date: a.status_changed_at, offer: a.status === 'offer', jobUrl: a.job_url }))
    return [...map.values()].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  }, [member, apps])

  const activity = useMemo(() => {
    const m = new Map<string, DayActivity>()
    const bump = (iso: string, k: keyof DayActivity) => {
      const d = istDate(iso)
      const a = m.get(d) || { apps: 0, apti: 0, oneOnOnes: 0 }
      a[k]++
      m.set(d, a)
    }
    events.forEach(t => bump(t, 'apps'))
    aptiTimes.forEach(t => bump(t, 'apti'))
    member?.sessionDates.forEach(t => bump(t, 'oneOnOnes'))
    return m
  }, [events, aptiTimes, member])

  const weekApplied = useMemo(() => {
    const monday = mondayOf(istDate())
    return apps.filter(a => a.status !== 'saved' && (a.applied_at || istDate(a.status_changed_at)) >= monday).length
  }, [apps])

  const saveGoal = async (n: number) => {
    const { error } = await supabase.from('tracker_profiles').upsert({ user_id: userId, email: userEmail, weekly_goal: n }, { onConflict: 'user_id' })
    if (!error) setGoal(n)
  }

  const closePrep = useCallback(() => setPrepFor(null), [])
  const closeOffer = useCallback(() => setOfferFor(null), [])
  const closeDebrief = useCallback(() => setDebriefFor(null), [])
  const logFromPrep = useCallback((c: PrepCall) => { setPrepFor(null); setDebriefFor({ company: c.company, role: c.role }) }, [])
  const onDebriefSaved = useCallback((d: Debrief) => {
    setDebriefs(list => [d, ...list.filter(x => x.id !== d.id)])
    setDebriefFor(null)
    if (d.outcome === 'offer') setOfferFor({ company: d.company, role: d.role })
  }, [])
  const toggleHelp = async (p: Placement) => {
    const r = await fetch('/api/placements', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_help', id: p.id, referralsOpen: !p.referrals_open, helpNote: p.help_note, linkedin: p.linkedin }),
    })
    const j = await r.json().catch(() => null)
    if (r.ok && j?.placement) setPlacements(list => list.map(x => (x.id === p.id ? j.placement : x)))
  }
  const onOfferSaved = useCallback((p: Placement) => {
    setPlacements(list => [p, ...list])
    setProfile(pr => (pr ? { ...pr, stage: 5, is_placed: true } : pr))
  }, [])

  const handleCheckin = async () => {
    if (gotInterview === null) { alert('Please answer whether you got any interview calls.'); return }
    if (!mood) { alert('Please select your mood.'); return }
    if (!profile) return
    setCheckingIn(true)
    let newStage = profile.stage
    const newColdEmails = profile.cold_emails_sent + coldEmails
    const newInterviewCalls = gotInterview ? profile.interview_calls + 1 : profile.interview_calls
    if (newColdEmails > 0 && newStage < 3) newStage = 3
    if (gotInterview && newStage < 4) newStage = 4
    await Promise.all([
      supabase.from('checkins').insert({ user_id: profile.id, cold_emails: coldEmails, got_interview: gotInterview, mood, week_start: getMonday() }),
      supabase.from('profiles').update({ cold_emails_sent: newColdEmails, interview_calls: newInterviewCalls, stage: newStage }).eq('id', profile.id),
    ])
    setCheckinDone(true)
    setCheckingIn(false)
    setReload(n => n + 1)
  }

  const setStage = async (stage: number, placed = false) => {
    if (!profile) return
    await supabase.from('profiles').update(placed ? { stage, is_placed: true } : { stage }).eq('id', profile.id)
    setReload(n => n + 1)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const jump = (id: string) => {
    setActive(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (loading) {
    return (
      <main className="db">
        <style>{DB_CSS}</style>
        <div className="db-wrap">
          <div className="db-skel" style={{ height: 180, marginBottom: 20 }} />
          <div className="db-stats">{[0, 1, 2, 3].map(i => <div key={i} className="db-skel" style={{ height: 130 }} />)}</div>
        </div>
      </main>
    )
  }

  if (!profile) {
    return (
      <main className="db">
        <style>{DB_CSS}</style>
        <div className="db-wrap" style={{ paddingTop: 80 }}>
          <div className="db-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>😕</div>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>We couldn&apos;t load your dashboard</div>
            <div className="db-muted" style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
              Try again in a moment. Your job tracker still works in the meantime.
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="db-btn db-btn-primary" onClick={() => { setLoading(true); setReload(n => n + 1) }}>Try again</button>
              <Link href="/tracker" className="db-btn db-btn-ghost">Open job tracker</Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  const daysSinceJoined = Math.max(0, Math.floor((Date.now() - new Date(profile.joined_at).getTime()) / 86400000))
  const firstName = profile.name.split(' ')[0]
  const doneSet = new Set(member?.done || [])
  const callCount = Math.max(calls.length, profile.interview_calls)
  const count = (s: string) => apps.filter(a => a.status === s).length
  const sentApps = apps.filter(a => a.status !== 'saved').length
  const responded = apps.filter(a => ['replied', 'interview', 'offer'].includes(a.status)).length
  const replyRate = sentApps ? Math.round((responded / sentApps) * 100) : null
  const pipeMax = Math.max(1, ...PIPELINE.map(p => count(p.id)))
  const nextType = member?.next ? typeInfo(member.next.type) : null
  const shownResources = resCat === 'all' ? RESOURCES : RESOURCES.filter(r => r.cat === resCat)

  // ── Today's moves: up to 3 priorities from the student's own data + 2 daily habits that tick off live ──
  const todayIst = istDate()
  const todayAct = activity.get(todayIst)
  const { current: streak, activeToday } = streaks(activity)
  const daysAgo = (d: string) => Math.max(0, Math.floor((Date.parse(`${todayIst}T12:00:00+05:30`) - Date.parse(d.length === 10 ? `${d}T12:00:00+05:30` : d)) / 86400000))
  const moves: Move[] = []
  const priority = (m: Move) => { if (moves.length < 3) moves.push(m) }

  if (member?.next?.startsAt && nextType) {
    const hrs = (Date.parse(member.next.startsAt) - Date.now()) / 3600000
    if (hrs > -1 && hrs < 36) {
      const live = hrs < 0.25 && !!member.next.meetLink
      priority({ id: 'next', icon: nextType.icon, title: `${nextType.label}: ${fmtWhen(member.next.startsAt)}`, sub: 'Go through your action items before the call',
        cta: live ? 'Join call' : 'See details', href: live ? member.next.meetLink! : undefined, onClick: () => jump('mentorship'), urgent: true })
    }
  }
  const debriefed = new Set(debriefs.map(d => d.company.trim().toLowerCase()))
  const toPrep = calls.find(c => !c.offer && c.sources.has('tracker') && (!c.date || daysAgo(c.date) <= 21) && !debriefed.has(c.company.toLowerCase()))
  if (toPrep) priority({ id: 'prep', icon: '📞', title: `Prep for your ${toPrep.company} interview`, sub: 'Likely questions, what to research and a checklist', cta: 'Open prep kit', onClick: () => setPrepFor(toPrep), urgent: true })
  const reported = new Set(placements.map(p => p.company.toLowerCase()))
  const unreported = calls.find(c => c.offer && !reported.has(c.company.toLowerCase()))
  if (unreported) priority({ id: 'offer', icon: '🎉', title: `Report your ${unreported.company} offer`, sub: 'Celebrate it, and inspire the next batch', cta: 'Report it', onClick: () => setOfferFor({ company: unreported.company, role: unreported.role }), urgent: true })
  const nextAction = member?.actions.flatMap(a => actionLines(a.text).filter(l => !a.done.includes(l)))[0]
  if (nextAction) priority({ id: 'action', icon: '✅', title: nextAction.length > 90 ? `${nextAction.slice(0, 88)}…` : nextAction, sub: 'From your mentor', cta: 'Tick it off', onClick: () => jump('mentorship') })
  const due = apps.filter(a => a.status === 'applied' && (a.follow_up_date
    ? a.follow_up_date <= todayIst
    : a.follow_up_count === 0 && daysAgo(a.applied_at || a.status_changed_at) >= 7))
  if (due.length) priority({ id: 'follow', icon: '🔁', title: due.length === 1 ? `Follow up with ${due[0].company}` : `Follow up with ${due[0].company} and ${due.length - 1} more`,
    sub: `Applied ${daysAgo(due[0].applied_at || due[0].status_changed_at)} days ago, no reply yet. A short nudge often gets the reply.`, cta: 'Write follow-up', href: '/tracker' })
  if (!apps.length) priority({ id: 'first', icon: '📝', title: 'Add your first application', sub: 'Pick a role from fresh jobs, or log one you already applied to', cta: 'Find a role', href: '/tracker/jobs' })
  if (profile.stage === 1) priority({ id: 'roast', icon: '🔥', title: 'Get your resume roasted', sub: 'Line-by-line feedback in 60 seconds, then fix it', cta: 'Roast my resume', href: '/resources/resume-roast' })
  if (member && !member.next) priority({ id: 'book', icon: '🤝', title: 'Book your next 1:1', sub: 'One session a week keeps you moving', cta: 'Book now', href: '/sessions' })
  if (!hasCheckedIn) priority({ id: 'checkin', icon: '🗓️', title: 'Do your weekly check-in', sub: '30 seconds', cta: 'Check in', onClick: () => jump('checkin') })

  const goalLeft = Math.max(0, goal - weekApplied)
  moves.push({ id: 'apply', icon: '🎯', title: 'Apply to a role or update your tracker', done: !!todayAct?.apps,
    sub: goalLeft ? `${weekApplied}/${goal} applications this week, ${goalLeft} to go` : `Weekly goal hit (${weekApplied}/${goal}). Anything more is a bonus.`, cta: 'Find a role', href: '/tracker/jobs' })
  moves.push({ id: 'apti', icon: '🧮', title: 'Daily aptitude set', done: !!todayAct?.apti, sub: '12 minutes, adapts to your level', cta: 'Start', href: '/practice' })

  return (
    <main className="db">
      <style>{DB_CSS}</style>
      <div className="db-glow" />
      <div className="db-wrap">

        {/* Top bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
          <Link href="/" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: '#7B9BFF', textDecoration: 'none' }}>← Beyond Campus</Link>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/tracker" className="db-btn db-btn-ghost" style={{ padding: '7px 14px', fontSize: 13 }}>Job tracker</Link>
            <button onClick={handleSignOut} className="db-btn" style={{ padding: '7px 14px', fontSize: 13, background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}>Sign out</button>
          </div>
        </div>

        {/* Hero */}
        <div className="db-card" style={{ padding: '30px 30px', marginBottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap',
          background: 'linear-gradient(135deg, rgba(79,124,255,0.14), rgba(123,97,255,0.08) 55%, rgba(255,255,255,0.02))', borderColor: 'rgba(123,140,255,0.28)' }}>
          <div style={{ flex: '1 1 320px', minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <span className="db-tag" style={{ background: 'rgba(79,124,255,0.15)', color: '#A5B8FF', border: '1px solid rgba(79,124,255,0.3)' }}>Day {daysSinceJoined + 1}</span>
              {member?.cohort && <span className="db-tag" style={{ background: 'rgba(123,97,255,0.15)', color: '#C4B5FD', border: '1px solid rgba(123,97,255,0.3)' }}>🎓 {member.cohort}</span>}
              {profile.is_placed && <span className="db-tag" style={{ background: 'rgba(34,197,94,0.15)', color: '#86efac', border: '1px solid rgba(34,197,94,0.3)' }}>🎉 Placed</span>}
            </div>
            <h1 className="db-serif" style={{ fontSize: 'clamp(32px, 5vw, 44px)', margin: '0 0 10px', lineHeight: 1.1, letterSpacing: -0.5 }}>
              Welcome back, <i style={{ background: 'linear-gradient(135deg,#7B9BFF,#A78BFA)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{firstName}</i>
            </h1>
            <p className="db-muted" style={{ fontSize: 15, margin: 0, lineHeight: 1.6 }}>{getMotivationalLine(profile.stage)}</p>
            {member?.next?.startsAt && nextType && (
              <button onClick={() => jump('mentorship')} className="db-btn db-btn-ghost" style={{ marginTop: 16 }}>
                {nextType.icon} Next 1:1: {fmtWhen(member.next.startsAt)} →
              </button>
            )}
          </div>
          {member
            ? <Ring value={doneSet.size} max={SESSION_TYPES.length} label="Curriculum" />
            : <Ring value={profile.stage} max={STAGES.length} label="Journey" />}
        </div>

        <TodayCard moves={moves} streak={streak} activeToday={activeToday} />

        {/* Sticky section nav */}
        <nav className="db-nav">
          <div className="db-nav-row">
            {NAV.map(n => (
              <button key={n.id} className={`db-chip${active === n.id ? ' on' : ''}`} onClick={() => jump(n.id)}>{n.label}</button>
            ))}
          </div>
        </nav>

        {/* ── Overview ── */}
        <section id="overview" className="db-section">
          <SectionHead icon="📈" title="Overview" sub="Everything you've done so far, in one place." />
          <div className="db-stats" style={{ marginBottom: 14 }}>
            {member && <Stat icon="🤝" value={member.total} label="1:1s done" sub={`${doneSet.size}/${SESSION_TYPES.length} curriculum sessions`} color="#7B9BFF" />}
            <Stat icon="📞" value={callCount} label="Interview calls" sub={calls.length ? `${calls.length} compan${calls.length === 1 ? 'y' : 'ies'}` : 'Keep going'} color="#22d3ee" />
            <Stat icon="📨" value={sentApps} label="Applications sent" sub={replyRate !== null ? `${replyRate}% got a response` : 'Log them in the tracker'} color="#A78BFA" />
            <Stat icon="✉️" value={profile.cold_emails_sent} label="Cold emails" sub="From weekly check-ins" color="#f472b6" />
            <Stat icon="🔥" value={daysSinceJoined + 1} label="Days on the journey" color="#fbbf24" />
          </div>

          <Momentum activity={activity} weekApplied={weekApplied} goal={goal} onGoal={saveGoal} />

          <div className="db-card">
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)', marginBottom: 22 }}>Your journey</div>
            <div className="db-journey">
              {STAGES.map((s, i) => {
                const n = i + 1
                const isDone = profile.stage > n
                const isCur = profile.stage === n
                return (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', flex: i < STAGES.length - 1 ? 1 : '0 0 auto' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 48 }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isDone ? 19 : 18,
                        background: isDone ? 'rgba(34,197,94,0.15)' : isCur ? 'rgba(79,124,255,0.2)' : 'rgba(255,255,255,0.03)',
                        border: `2px solid ${isDone ? '#22c55e' : isCur ? '#4F7CFF' : 'rgba(255,255,255,0.08)'}`,
                        boxShadow: isCur ? '0 0 0 6px rgba(79,124,255,0.12)' : 'none',
                        color: isDone ? '#22c55e' : 'inherit', filter: profile.stage < n ? 'grayscale(1) opacity(0.35)' : 'none',
                      }}>{isDone ? '✓' : s.icon}</div>
                      <div className="db-step-label" style={{ color: isDone ? '#4ade80' : isCur ? '#93BBFF' : 'rgba(255,255,255,0.3)', fontWeight: isCur ? 700 : 500 }}>{s.label}</div>
                    </div>
                    {i < STAGES.length - 1 && <div style={{ flex: 1, height: 2, background: isDone ? '#22c55e' : 'rgba(255,255,255,0.07)', margin: '0 2px 30px' }} />}
                  </div>
                )
              })}
            </div>
            <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {profile.stage === 1 && <button onClick={() => setStage(2)} className="db-btn db-btn-ghost">✓ Mark resume as reviewed</button>}
              {profile.stage === 3 && <span className="db-muted" style={{ fontSize: 13 }}>Your stage moves up automatically with your weekly check-ins.</span>}
              {profile.stage >= 2 && !profile.is_placed && (
                <button onClick={() => setOfferFor({})} className="db-btn" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#4ade80' }}>🎉 I got an offer!</button>
              )}
              {profile.stage === 5 && <span style={{ fontSize: 14, color: '#4ade80', fontWeight: 700 }}>🎉 Congratulations! You&apos;re placed.</span>}
            </div>
          </div>
        </section>

        {/* ── 1:1 Mentorship ── */}
        <section id="mentorship" className="db-section">
          <SectionHead icon="🤝" title="1:1 Mentorship"
            sub={member ? 'Eight sessions, one a week. Each one gets you a step closer.' : 'Personal 1:1s with a mentor are part of the cohort.'}
            action={member && <Link href="/sessions" className="db-btn db-btn-primary">{member.next ? 'View my sessions →' : 'Book my next 1:1 →'}</Link>} />

          {member ? (
            <div className="db-two">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="db-card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {member.mentor ? (
                    <>
                      <Avatar name={member.mentor.name} photo={member.mentor.photo_url} size={58} />
                      <div style={{ minWidth: 0 }}>
                        <div className="db-muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase' }}>Your mentor</div>
                        <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>{member.mentor.name}</div>
                        {member.mentor.title && <div className="db-muted" style={{ fontSize: 13 }}>{member.mentor.title}</div>}
                      </div>
                    </>
                  ) : (
                    <div className="db-muted" style={{ fontSize: 14 }}>Your mentor will be assigned soon. We&apos;ll let you know.</div>
                  )}
                </div>

                <div className="db-card" style={member.next ? { borderColor: 'rgba(123,140,255,0.4)', background: 'linear-gradient(135deg, rgba(79,124,255,0.12), rgba(123,97,255,0.06))' } : undefined}>
                  <div className="db-muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 8 }}>Next session</div>
                  {member.next?.startsAt && nextType ? (
                    <>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>{nextType.icon} {nextType.label}</div>
                      <div style={{ fontSize: 14, color: '#B9C8FF', marginTop: 4 }}>{fmtWhen(member.next.startsAt)} IST{member.next.mentorName ? ` · with ${member.next.mentorName}` : ''}</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
                        {member.next.meetLink && <a href={member.next.meetLink} target="_blank" rel="noopener noreferrer" className="db-btn db-btn-primary">Join call</a>}
                        <a className="db-btn db-btn-ghost" target="_blank" rel="noopener noreferrer" href={gcalUrl({
                          title: `${nextType.label} · ${member.next.mentorName || 'Mentor'} (Beyond Campus)`,
                          startsAt: member.next.startsAt, minutes: SLOT_MINUTES,
                          details: `Join: ${member.next.meetLink || 'beyond-campus.in/sessions'}`, location: member.next.meetLink,
                        })}>📅 Add to calendar</a>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: 15, color: 'rgba(255,255,255,0.75)', lineHeight: 1.6 }}>Nothing booked yet. Pick a time with your mentor; it takes 2 taps.</div>
                      <Link href="/sessions" className="db-btn db-btn-primary" style={{ marginTop: 14 }}>Book a 1:1 →</Link>
                    </>
                  )}
                </div>

                {member.actions.length > 0 && (() => {
                  const tot = member.actions.reduce((n, x) => n + actionProgress({ action_items: x.text, action_done: x.done }).total, 0)
                  const dn = member.actions.reduce((n, x) => n + actionProgress({ action_items: x.text, action_done: x.done }).done, 0)
                  return (
                    <div className="db-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 12 }}>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>✅ Your action items</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: dn === tot ? '#6ee7b7' : '#B9C8FF' }}>{dn}/{tot} done</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxHeight: 420, overflowY: 'auto' }}>
                        {member.actions.map(x => (
                          <div key={x.bookingId}>
                            <div className="db-muted" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>
                              {typeInfo(x.type).label}{x.date ? ` · ${fmtShort(x.date)}` : ''}{x.mentorName ? ` · ${x.mentorName}` : ''}
                            </div>
                            <ActionChecklist bookingId={x.bookingId} text={x.text} done={x.done}
                              onChange={d => setProgress(p => p && p.member ? { ...p, actions: p.actions.map(y => y.bookingId === x.bookingId ? { ...y, done: d } : y) } : p)} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })()}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="db-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 14 }}>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>Curriculum</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#B9C8FF' }}>{doneSet.size}/{SESSION_TYPES.length} done</div>
                </div>
                <CurriculumGrid done={doneSet} />
                <div style={{ display: 'flex', gap: 18, marginTop: 18, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)', flexWrap: 'wrap' }}>
                  <div><div style={{ fontSize: 22, fontWeight: 800 }}>{member.total}</div><div className="db-muted" style={{ fontSize: 12 }}>total 1:1s done</div></div>
                  <div><div style={{ fontSize: 22, fontWeight: 800 }}>{member.calls.length}</div><div className="db-muted" style={{ fontSize: 12 }}>mock interviews</div></div>
                  {member.noShows > 0 && <div><div style={{ fontSize: 22, fontWeight: 800, color: '#fca5a5' }}>{member.noShows}</div><div className="db-muted" style={{ fontSize: 12 }}>missed</div></div>}
                </div>
              </div>

              <div className="db-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 12 }}>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>📊 Your interview scores</div>
                  {member.scored.length > 0 && (() => {
                    const a = avgScore(member.scored[member.scored.length - 1].scores)!
                    return <div style={{ fontSize: 13, fontWeight: 800, color: scoreColor(a) }}>Latest ★ {a.toFixed(1)}/5</div>
                  })()}
                </div>
                {member.scored.length ? (() => {
                  const last = member.scored[member.scored.length - 1]
                  const prev = member.scored.length > 1 ? member.scored[member.scored.length - 2].scores : null
                  return (
                    <>
                      <div className="db-muted" style={{ fontSize: 12, marginBottom: 10 }}>
                        {typeInfo(last.type).label}{last.company ? ` · ${last.company}` : ''}{last.date ? ` · ${fmtShort(last.date)}` : ''}{prev ? ' · ▲▼ vs your previous one' : ''}
                      </div>
                      <ScoreBars scores={last.scores} prev={prev} />
                      {member.scored.length > 1 && (
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <div className="db-muted" style={{ fontSize: 11.5, marginRight: 4, alignSelf: 'center' }}>Over time</div>
                          {member.scored.map((x, i) => {
                            const a = avgScore(x.scores) || 0
                            return (
                              <div key={i} title={`${typeInfo(x.type).label}${x.date ? ` · ${fmtShort(x.date)}` : ''}: ${a.toFixed(1)}/5`}
                                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                <div style={{ fontSize: 10.5, fontWeight: 700, color: scoreColor(a) }}>{a.toFixed(1)}</div>
                                <div style={{ width: 18, height: a * 8, borderRadius: 4, background: scoreColor(a), opacity: i === member.scored.length - 1 ? 1 : 0.55 }} />
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </>
                  )
                })() : (
                  <div className="db-muted" style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                    After each mock interview, case or guesstimate session, your mentor scores you on communication, structure, problem solving and confidence. Watch them climb here.
                  </div>
                )}
              </div>
              </div>
            </div>
          ) : (
            <div className="db-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap',
              background: 'linear-gradient(135deg, rgba(79,124,255,0.1), rgba(123,97,255,0.06))', borderColor: 'rgba(123,140,255,0.3)' }}>
              <div style={{ flex: '1 1 300px' }}>
                <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>Get a mentor who&apos;s been there</div>
                <div className="db-muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
                  Resume review, outreach, case practice and mock interviews for your real interview calls, one session a week for 8 weeks.
                </div>
              </div>
              <Link href="/cohort" className="db-btn db-btn-primary">See the cohort →</Link>
            </div>
          )}
        </section>

        {/* ── Interview calls ── */}
        <section id="interviews" className="db-section">
          <SectionHead icon="📞" title="Interview calls" sub="Every company that's called you. Tap one for its prep kit: likely questions, a checklist and prep material."
            action={<span className="db-serif" style={{ fontSize: 40, lineHeight: 1, color: '#22d3ee' }}>{callCount}</span>} />
          <form className="db-card db-prepform" onSubmit={e => {
            e.preventDefault()
            if (!prepCompany.trim()) return
            setPrepFor({ company: prepCompany.trim(), role: prepRole.trim() || null, date: null, offer: false, sources: new Set() })
          }}>
            <div style={{ flex: '1 1 100%' }}>
              <div style={{ fontSize: 15, fontWeight: 800 }}>✨ Interview prep kit{!prepAccess && <span className="db-tag" style={{ marginLeft: 8, background: 'rgba(251,191,36,0.12)', color: '#fcd34d', border: '1px solid rgba(251,191,36,0.3)' }}>🔒 Toolkit & cohort</span>}</div>
              <div className="db-muted" style={{ fontSize: 13, marginTop: 2 }}>Type any company and role: get likely questions with hints, what to research and a prep checklist.</div>
            </div>
            <input className="db-in" value={prepCompany} onChange={e => setPrepCompany(e.target.value)} placeholder="Company, e.g. Deloitte" aria-label="Company" maxLength={120} />
            <input className="db-in" value={prepRole} onChange={e => setPrepRole(e.target.value)} placeholder="Role, e.g. Business Analyst" aria-label="Role" maxLength={120} />
            <button type="submit" className="db-btn db-btn-primary" disabled={!prepCompany.trim()} style={{ opacity: prepCompany.trim() ? 1 : 0.5 }}>Get my prep kit →</button>
          </form>
          <div className="db-card">
            {calls.length ? calls.map(c => (
              <button key={c.company} type="button" className="db-row db-call" onClick={() => setPrepFor(c)}>
                <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16,
                  background: c.offer ? 'rgba(34,197,94,0.15)' : 'rgba(34,211,238,0.12)', color: c.offer ? '#4ade80' : '#67e8f9' }}>
                  {c.company[0]?.toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.company}</div>
                  <div className="db-muted" style={{ fontSize: 12.5 }}>{[c.role, fmtShort(c.date)].filter(Boolean).join(' · ')}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {c.offer && <span className="db-tag" style={{ background: 'rgba(34,197,94,0.15)', color: '#86efac' }}>Offer 🎉</span>}
                  {c.sources.has('mock') && <span className="db-tag" style={{ background: 'rgba(123,140,255,0.14)', color: '#C7D2FE' }}>🎤 Mock done</span>}
                  {c.sources.has('tracker') && !c.offer && <span className="db-tag" style={{ background: 'rgba(34,211,238,0.12)', color: '#67e8f9' }}>Tracker</span>}
                  <span className="db-tag db-prep">{prepAccess ? 'Prep kit →' : '🔒 Prep kit'}</span>
                </div>
              </button>
            )) : (
              <EmptyNote>
                No interview calls logged yet. They&apos;ll show up here when you move an application to <b>Interview</b> in the job tracker
                {member ? ' or book a mock interview with your mentor' : ''}.
              </EmptyNote>
            )}
            {calls.length > 0 && member && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: 13.5 }} className="db-muted">
                Got a new interview call? <Link href="/sessions" style={{ color: '#93BBFF', fontWeight: 700, textDecoration: 'none' }}>Book a mock interview with your mentor →</Link>
              </div>
            )}
          </div>

          <div className="db-card db-offers" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800 }}>🎉 {placements.length ? `Your offers (${placements.length})` : 'Got an offer?'}</div>
                {!placements.length && <div className="db-muted" style={{ fontSize: 13, marginTop: 2 }}>Tell us! We celebrate every offer, and you could inspire the next batch.</div>}
              </div>
              <button className="db-btn" onClick={() => {
                const reported = new Set(placements.map(p => p.company.toLowerCase()))
                const o = calls.find(c => c.offer && !reported.has(c.company.toLowerCase()))
                setOfferFor(o ? { company: o.company, role: o.role } : {})
              }} style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.35)', color: '#86efac' }}>
                {placements.length ? '+ Report another offer' : 'Report my offer →'}
              </button>
            </div>
            {placements.length > 0 && (
              <div style={{ marginTop: 12 }}>
                {placements.map(p => (
                  <div key={p.id} className="db-row">
                    <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, background: 'rgba(34,197,94,0.15)' }}>🏆</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{p.company}</div>
                      <div className="db-muted" style={{ fontSize: 12.5 }}>{[p.role, p.ctc_lpa ? `₹${p.ctc_lpa} LPA` : null, fmtShort(p.created_at)].filter(Boolean).join(' · ')}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {p.show_publicly && (
                        <span className="db-tag" style={p.approved ? { background: 'rgba(34,197,94,0.15)', color: '#86efac' } : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.55)' }}>
                          {p.approved ? '✓ On the results wall' : 'Under review'}
                        </span>
                      )}
                      <button type="button" onClick={() => toggleHelp(p)} className="db-tag" title="Show me in the alumni network so juniors can request an intro"
                        style={{ cursor: 'pointer', font: 'inherit', fontSize: 11, fontWeight: 700, border: '1px solid rgba(123,140,255,0.35)', background: p.referrals_open ? 'rgba(79,124,255,0.2)' : 'transparent', color: p.referrals_open ? '#C7D2FE' : 'rgba(255,255,255,0.55)' }}>
                        {p.referrals_open ? '🤝 Helping juniors: on' : '🤝 Help juniors?'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="db-card" style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800 }}>📝 {debriefs.length ? `Your interview debriefs (${debriefs.length})` : 'Just had an interview?'}</div>
                <div className="db-muted" style={{ fontSize: 13, marginTop: 2 }}>
                  {debriefs.length ? 'What each interview asked, so you can prepare for the next round.' : 'Log what they asked while it’s fresh. It builds your own question bank (and helps the next student).'}
                </div>
              </div>
              <button className="db-btn db-btn-ghost" onClick={() => setDebriefFor({})}>+ Log an interview</button>
            </div>
            {debriefs.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {debriefs.map(d => {
                  const o = OUTCOMES.find(x => x.id === d.outcome)
                  return (
                    <button key={d.id} type="button" className="db-row db-call" onClick={() => setDebriefFor({ initial: d })}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, background: 'rgba(123,140,255,0.12)' }}>📝</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{d.company}{d.round ? <span className="db-muted" style={{ fontWeight: 500 }}> · {d.round}</span> : null}</div>
                        <div className="db-muted" style={{ fontSize: 12.5 }}>
                          {[d.role, `${d.questions.length} question${d.questions.length === 1 ? '' : 's'}`, d.interview_date && fmtShort(`${d.interview_date}T12:00:00+05:30`)].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      {o && <span className="db-tag" style={{ background: 'rgba(255,255,255,0.05)', color: o.color }}>{o.label}</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <AlumniSection />

        {/* ── Job hunt ── */}
        <section id="jobhunt" className="db-section">
          <SectionHead icon="🎯" title="Job hunt" sub="Your application pipeline from the job tracker."
            action={<Link href="/tracker" className="db-btn db-btn-primary">Open tracker →</Link>} />
          <div className="db-two">
            <div className="db-card">
              {apps.length ? (
                <>
                  {PIPELINE.map(p => {
                    const n = count(p.id)
                    return (
                      <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                        <div style={{ width: 70, fontSize: 13, color: 'rgba(255,255,255,0.65)' }}>{p.label}</div>
                        <div style={{ flex: 1, height: 10, borderRadius: 10, background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
                          <div style={{ width: `${(n / pipeMax) * 100}%`, height: '100%', borderRadius: 10, background: p.color, minWidth: n ? 6 : 0, transition: 'width .8s ease' }} />
                        </div>
                        <div style={{ width: 28, textAlign: 'right', fontWeight: 800, fontSize: 14 }}>{n}</div>
                      </div>
                    )
                  })}
                  <div className="db-muted" style={{ fontSize: 12.5, marginTop: 6 }}>
                    {apps.length} tracked{count('rejected') ? ` · ${count('rejected')} rejected` : ''}{replyRate !== null ? ` · ${replyRate}% response rate` : ''}
                  </div>
                </>
              ) : (
                <EmptyNote>Start logging applications in the <Link href="/tracker" style={{ color: '#93BBFF' }}>job tracker</Link> and your pipeline shows up here.</EmptyNote>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
              <ToolCard href="/tracker/jobs" icon="🆕" title="Fresh jobs" desc="Curated fresher roles, updated daily" />
              <ToolCard href="/tracker" icon="✍️" title="AI outreach" desc="Write cold emails & DMs in the tracker" />
              <ToolCard href="/practice" icon="🧮" title="Daily aptitude" desc="12 minutes a day" />
              <ToolCard href="/tracker/analytics" icon="📊" title="Analytics" desc="What's working in your search" />
            </div>
          </div>
        </section>

        {/* ── Resources ── */}
        <section id="resources" className="db-section">
          <SectionHead icon="📚" title="Resources" sub="All your templates, scripts, guides and prep material in one place." />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {[{ id: 'all', label: '✨ All' }, ...RESOURCE_CATS].map(c => (
              <button key={c.id} className={`db-chip${resCat === c.id ? ' on' : ''}`} onClick={() => setResCat(c.id)}>{c.label}</button>
            ))}
          </div>
          <div className="db-res">
            {shownResources.map(r => <ToolCard key={r.href} href={r.href} icon={r.icon} title={r.title} desc={r.desc} />)}
          </div>
        </section>

        {/* ── Weekly check-in ── */}
        <section id="checkin" className="db-section">
          <SectionHead icon="✅" title="Weekly check-in" sub="30 seconds. Keeps your journey on track." />
          <div className="db-card" style={{ padding: 28 }}>
            {hasCheckedIn ? (
              <div style={{ textAlign: 'center', padding: '18px 0' }}>
                <div style={{ fontSize: 44, marginBottom: 12 }}>✅</div>
                <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>You&apos;ve checked in this week!</div>
                <div className="db-muted" style={{ fontSize: 14 }}>Come back next Monday for your next check-in.</div>
                {checkinDone && <p style={{ color: '#4ade80', fontWeight: 600, marginTop: 14 }}>Check-in saved! Keep going 💪</p>}
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', display: 'block', marginBottom: 10, fontWeight: 500 }}>How many cold emails did you send this week?</label>
                  <input type="number" min={0} value={coldEmails} onChange={e => setColdEmails(Math.max(0, Number(e.target.value)))}
                    style={{ width: 90, padding: '12px 0', borderRadius: 12, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: 22, fontWeight: 800, outline: 'none', textAlign: 'center' }} />
                </div>
                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', display: 'block', marginBottom: 10, fontWeight: 500 }}>Did you get any interview calls?</label>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {[{ label: 'Yes! 🎉', value: true }, { label: 'Not yet', value: false }].map(opt => (
                      <button key={String(opt.value)} onClick={() => setGotInterview(opt.value)} className={`db-chip${gotInterview === opt.value ? ' on' : ''}`} style={{ padding: '10px 22px', fontSize: 14 }}>{opt.label}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 28 }}>
                  <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', display: 'block', marginBottom: 10, fontWeight: 500 }}>How are you feeling about your search?</label>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {[
                      { emoji: '😰', label: 'Struggling', value: 'struggling' },
                      { emoji: '😐', label: 'Getting there', value: 'getting_there' },
                      { emoji: '🔥', label: 'Crushing it', value: 'crushing_it' },
                    ].map(opt => (
                      <button key={opt.value} onClick={() => setMood(opt.value)} className={`db-chip${mood === opt.value ? ' on' : ''}`} style={{ padding: '10px 22px', fontSize: 14 }}>{opt.emoji} {opt.label}</button>
                    ))}
                  </div>
                </div>
                <button onClick={handleCheckin} disabled={checkingIn} className="db-btn db-btn-primary" style={{ padding: '14px 32px', fontSize: 15, opacity: checkingIn ? 0.7 : 1 }}>
                  {checkingIn ? '⏳ Saving...' : 'Submit check-in'}
                </button>
              </div>
            )}
          </div>
        </section>

      </div>
      {prepFor && <PrepKit call={prepFor} member={!!member} locked={!prepAccess} onClose={closePrep} onLog={logFromPrep} />}
      {debriefFor && <DebriefForm initial={debriefFor.initial} initialCompany={debriefFor.company} initialRole={debriefFor.role} onClose={closeDebrief} onSaved={onDebriefSaved} />}
      {offerFor && <ReportOffer initialCompany={offerFor.company} initialRole={offerFor.role} onClose={closeOffer} onSaved={onOfferSaved} />}
    </main>
  )
}
