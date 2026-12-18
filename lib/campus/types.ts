// Campus Connect: shared types and pure helpers (used by the client page and API routes).

export type Tier = 'A' | 'B' | 'C'
// A = recruited at a peer campus (from a pasted placement report)
// B = fresher openings checked by a human (LinkedIn / Naukri click-through)
// C = likely fit, not yet verified (seed list or AI suggestion)

export type Contact = {
  id: string
  name: string
  title: string
  email: string
  source: 'hunter' | 'manual'
  confidence?: number
}

export type Company = {
  id: string
  name: string
  domain: string
  sector: string
  tier: Tier
  source: string
  verifiedAt?: string
  contacts: Contact[]
  contactsSearchedAt?: string
  notes?: string
}

export type Institution = {
  id: string
  name: string
  campus: string
  city: string
  placementHead: string
  designation: string
  senderEmail: string
  phone: string
  programs: string
  batchSize: string
  driveWindow: string
  highlights: string
  sectors: string[]
  mailClient: 'gmail' | 'outlook'
}

export type Status = 'queued' | 'drafted' | 'sent' | 'replied' | 'interested' | 'confirmed' | 'declined'

export type Outreach = {
  status: Status
  contactId?: string
  subject?: string
  body?: string
  step: number // 0 = invite not sent, 1 = invite sent, 2 = follow-up 1 sent, 3 = follow-up 2 sent
  lastSentAt?: string
  replyCategory?: string
  replySummary?: string
  nextAction?: string
  history: { at: string; note: string }[]
}

export type CampusState = {
  version: 1
  companies: Company[]
  institutions: Institution[]
  activeId: string
  outreach: Record<string, Record<string, Outreach>> // institutionId -> companyId -> state
}

export const STATUS_LABEL: Record<Status, string> = {
  queued: 'To contact',
  drafted: 'Drafted',
  sent: 'Sent',
  replied: 'Replied',
  interested: 'Interested',
  confirmed: 'Drive confirmed',
  declined: 'Not now',
}

export const FOLLOWUP_DAYS = [4, 5] // days after invite, then after follow-up 1

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

export function normName(s: string) {
  return s.toLowerCase().replace(/\b(ltd|limited|pvt|private|inc|llp|india|the|co)\b/g, '').replace(/[^a-z0-9]/g, '')
}

export function normDomain(s: string) {
  return (s || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
}

/** Dedupe keys for a company: its cleaned name and (if known) its website. */
export function companyKeys(c: { name: string; domain?: string }) {
  const keys = [`n:${normName(c.name)}`]
  const d = normDomain(c.domain || '')
  if (d) keys.push(`d:${d}`)
  return keys
}

export function daysSince(iso?: string) {
  if (!iso) return Infinity
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
}

/** Is a follow-up due for this outreach row? Returns the follow-up number (1 or 2) or 0. */
export function followupDue(o?: Outreach): number {
  if (!o || o.status !== 'sent') return 0
  if (o.step === 1 && daysSince(o.lastSentAt) >= FOLLOWUP_DAYS[0]) return 1
  if (o.step === 2 && daysSince(o.lastSentAt) >= FOLLOWUP_DAYS[1]) return 2
  return 0
}

export function composeUrl(client: 'gmail' | 'outlook', from: string, to: string, subject: string, body: string) {
  const e = encodeURIComponent
  if (client === 'outlook') {
    return `https://outlook.office.com/mail/deeplink/compose?to=${e(to)}&subject=${e(subject)}&body=${e(body)}`
  }
  const auth = from ? `authuser=${e(from)}&` : ''
  return `https://mail.google.com/mail/?${auth}view=cm&fs=1&to=${e(to)}&su=${e(subject)}&body=${e(body)}`
}

export function checkLinks(name: string) {
  const e = encodeURIComponent
  const slug = name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return {
    linkedinJobs: `https://www.linkedin.com/jobs/search/?keywords=${e(name)}&location=India&f_E=1%2C2`,
    naukri: `https://www.naukri.com/${slug}-jobs?experience=0`,
    linkedinPeople: `https://www.linkedin.com/search/results/people/?keywords=${e(`${name} campus recruitment`)}`,
    google: `https://www.google.com/search?q=${e(`"${name}" campus recruitment India email`)}`,
  }
}

export function toCsv(rows: (string | number | undefined)[][]) {
  return rows
    .map(r => r.map(v => {
      const s = String(v ?? '')
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }).join(','))
    .join('\n')
}
