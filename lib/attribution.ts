// First-touch acquisition attribution.
//
// The whole point: a student who arrives from an Instagram Reel, browses for a
// week and signs up later must still be credited to the Reel. So the first
// touch is written once and never overwritten; the last touch is kept beside it
// for assisted-conversion questions later.
//
// Everything here is best-effort. localStorage throws in private windows and
// in some in-app browsers (Instagram's especially, which is exactly where our
// traffic comes from), so every access is wrapped and a failure degrades to
// "no attribution" rather than a broken form.

const FIRST_KEY = 'bc_attr_first'
const LAST_KEY = 'bc_attr_last'

export interface Attribution {
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_content?: string
  referrer?: string
  landing_path?: string
  first_seen_at?: string
}

/** Attribution as sent to the server: first touch, plus the latest source. */
export interface AttributionPayload extends Attribution {
  last_utm_source?: string
}

function readStore(key: string): Attribution | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as Attribution) : null
  } catch {
    return null
  }
}

function writeStore(key: string, value: Attribution): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* private window or storage disabled — attribution is not worth failing over */
  }
}

/** Trim and cap a value so a junk querystring can never bloat a row. */
function clean(value: string | null): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim().slice(0, 200)
  return trimmed || undefined
}

/**
 * Where did this visit come from? Reads UTM params, then falls back to a bare
 * `?ref=` (shorter to type into a WhatsApp forward or an Instagram bio), then
 * to the referring domain. Returns null for a visit with no signal at all so
 * an internal navigation never overwrites a real first touch.
 */
function readCurrentTouch(): Attribution | null {
  const params = new URLSearchParams(window.location.search)

  const utmSource = clean(params.get('utm_source')) ?? clean(params.get('ref'))
  const utmMedium = clean(params.get('utm_medium'))
  const utmCampaign = clean(params.get('utm_campaign'))
  const utmContent = clean(params.get('utm_content'))

  let referrer: string | undefined
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '')
      // Our own pages are not a referral source.
      if (host && host !== window.location.hostname.replace(/^www\./, '')) {
        referrer = host
      }
    }
  } catch {
    /* malformed referrer — ignore */
  }

  if (!utmSource && !utmMedium && !utmCampaign && !referrer) return null

  return {
    utm_source: utmSource ?? (referrer ? referrer : undefined),
    utm_medium: utmMedium ?? (utmSource ? undefined : 'referral'),
    utm_campaign: utmCampaign,
    utm_content: utmContent,
    referrer,
    landing_path: window.location.pathname.slice(0, 200),
    first_seen_at: new Date().toISOString(),
  }
}

/**
 * Call on every page load. Records the first touch if we have not seen this
 * browser before, and always refreshes the last touch.
 */
export function captureAttribution(): void {
  if (typeof window === 'undefined') return
  const touch = readCurrentTouch()
  if (!touch) return

  writeStore(LAST_KEY, touch)
  if (!readStore(FIRST_KEY)) writeStore(FIRST_KEY, touch)
}

/**
 * The six columns every attributed table shares, for client-side inserts that
 * go straight to Supabase rather than through an API route.
 *
 * getAttribution() also carries `first_seen_at` and `last_utm_source`, which
 * only exist on `leads`. Spreading those into `consultation_leads` would fail
 * the insert on an unknown column, so direct inserts use this instead.
 */
export function attributionForInsert(): Record<string, string> {
  const attr = getAttribution()
  const out: Record<string, string> = {}
  for (const field of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'referrer', 'landing_path'] as const) {
    const value = attr[field]
    if (value) out[field] = value
  }
  return out
}

/**
 * Server side: turn whatever the client posted into columns safe to insert.
 *
 * The body of a public API route is attacker-controlled, so this whitelists the
 * six fields we store, forces them to strings, and caps length. Anything else
 * in the object is dropped. Returns {} for junk input, which spreads into an
 * insert harmlessly.
 */
export function attributionColumns(input: unknown): Record<string, string | null> {
  if (!input || typeof input !== 'object') return {}
  const src = input as Record<string, unknown>
  const fields = [
    'utm_source', 'utm_medium', 'utm_campaign',
    'utm_content', 'referrer', 'landing_path', 'last_utm_source',
  ] as const

  const out: Record<string, string | null> = {}
  for (const field of fields) {
    const value = src[field]
    if (typeof value !== 'string') continue
    const trimmed = value.trim().slice(0, 200)
    if (trimmed) out[field] = trimmed
  }
  return out
}

/**
 * The payload to attach to any conversion (lead capture, signup). Returns an
 * empty object when nothing is known, so callers can always spread it.
 */
export function getAttribution(): AttributionPayload {
  if (typeof window === 'undefined') return {}
  const first = readStore(FIRST_KEY)
  const last = readStore(LAST_KEY)
  if (!first) return {}
  return {
    ...first,
    last_utm_source: last?.utm_source !== first.utm_source ? last?.utm_source : undefined,
  }
}
