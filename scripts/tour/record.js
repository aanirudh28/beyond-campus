// HOW TO RE-RECORD (e.g. after a dashboard redesign):
// 1. Temporarily add as the first line of proxy() in proxy.ts (do NOT commit):
//      if (process.env.NODE_ENV === 'development' && process.env.TOUR_DEMO === '1') return NextResponse.next()
// 2. TOUR_DEMO=1 SUPABASE_SERVICE_ROLE_KEY=dummy ... npx next dev -p 3100
// 3. pip install edge-tts; python scripts/tour/tts.py <voiceDir>   (Neerja voice clips from narration.json)
// 4. OUT_DIR=<dir> VOICE_DIR=<voiceDir> PW_PATH=<playwright pkg> node scripts/tour/record.js
//    -> <dir>/tour-voice.mp4 (H.264 + AAC, via installed Google Chrome). Runs in real time.
//    Frames come from a CDP screencast of the tour page only (never screen capture);
//    the voice and a soft synth music bed are played live into the same recording.
// 5. Remove the proxy line again.
// Records a guided tour of /dashboard and /sessions against a LOCAL dev server
// with fully mocked data (fictional student "Riya Sharma"). No real student
// data, no real bookings, nothing hits Supabase.
const path = require('path')
const { chromium } = require(process.env.PW_PATH)

const BASE = 'http://localhost:3100'
const REF = 'jpznmvkngoeoeprrckiv'
const OUT = process.env.OUT_DIR || path.join(__dirname, 'out')

const DAY = 86400000
const now = Date.now()
const iso = t => new Date(t).toISOString()
// IST wall-clock time on a day offset -> ISO
const istAt = (dayOffset, h, m = 0) => {
  const d = new Date(now + dayOffset * DAY + 5.5 * 3600000)
  const y = d.getUTCFullYear(), mo = d.getUTCMonth(), da = d.getUTCDate()
  return new Date(Date.UTC(y, mo, da, h, m) - 5.5 * 3600000).toISOString()
}

const USER_ID = '11111111-2222-4333-8444-555555555555'
const EMAIL = 'riya.sharma@example.com'
const SANYA = { id: 'm-sanya', name: 'Sanya', title: 'Co-founder, Beyond Campus', photo_url: '/founders/sanya.png' }
const MEET = 'https://meet.google.com/abc-defg-hij'

const b64url = s => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
const exp = Math.floor(now / 1000) + 10 * 3600
const jwt = [b64url(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: 'demo' })), b64url(JSON.stringify({ sub: USER_ID, email: EMAIL, role: 'authenticated', aud: 'authenticated', exp })), 'c2ln'].join('.')
const user = { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: EMAIL, app_metadata: { provider: 'email' }, user_metadata: { full_name: 'Riya Sharma' }, created_at: iso(now - 20 * DAY) }
const session = { access_token: jwt, token_type: 'bearer', expires_in: 36000, expires_at: exp, refresh_token: 'demo-refresh', user }

// ---------- mock data ----------
const doneBookings = [
  { id: 'b-resume', slot_id: 's-old1', mentor_id: SANYA.id, mentee_email: EMAIL, mentee_name: 'Riya Sharma', topic: '', resume_link: 'https://drive.google.com/demo', status: 'completed', cancelled_by: null,
    action_items: 'Rewrite your top 3 bullets with numbers\nAdd a skills section with Excel and SQL\nSend the final PDF to Sanya', action_done: ['Rewrite your top 3 bullets with numbers'],
    session_type: 'resume', company: null, role: null, interviewer_linkedin: null, jd_link: null, scores: null, created_at: iso(now - 16 * DAY), mentor_slots: { starts_at: istAt(-14, 19), duration_min: 20 } },
  { id: 'b-research', slot_id: 's-old2', mentor_id: SANYA.id, mentee_email: EMAIL, mentee_name: 'Riya Sharma', topic: '', resume_link: null, status: 'completed', cancelled_by: null,
    action_items: 'Shortlist 25 target companies\nFind 2 alumni at each on LinkedIn', action_done: [],
    session_type: 'targeting', company: null, role: null, interviewer_linkedin: null, jd_link: null, scores: null, created_at: iso(now - 9 * DAY), mentor_slots: { starts_at: istAt(-7, 19) , duration_min: 20 } },
]
const withMentor = b => ({ ...b, mentor: { name: SANYA.name, title: SANYA.title, photo_url: SANYA.photo_url, meet_link: b.status === 'booked' ? MEET : null } })

const slots = [
  ['s1', 1, 18, 0], ['s2', 1, 18, 20], ['s3', 1, 19, 0],
  ['s4', 2, 19, 0], ['s5', 2, 19, 20], ['s6', 3, 11, 0], ['s7', 3, 11, 20], ['s8', 5, 17, 40],
].map(([id, d, h, m]) => ({ id, mentor_id: SANYA.id, starts_at: istAt(d, h, m), duration_min: 20, status: 'open' }))

const state = { booked: null }

const recordings = [
  { id: 'r1', cohort: 'Cohort 4', title: 'Orientation', url: 'https://www.loom.com/share/2cbe33997ad94c9582469ce3515c544e', recorded_on: istAt(-15, 12).slice(0, 10), sort: 1, created_at: iso(now - 15 * DAY), materials: [] },
  { id: 'r2', cohort: 'Cohort 4', title: 'Resume: Fundamentals', url: 'https://www.loom.com/share/6c9219e27c6f494688c073a32ad31560', recorded_on: istAt(-12, 12).slice(0, 10), sort: 2, created_at: iso(now - 12 * DAY),
    materials: [{ name: 'Resume-Fundamentals.pdf', path: 'r2/Resume-Fundamentals.pdf', url: '#', size: 820000 }] },
]

const progress = () => ({
  member: true, cohort: 'Cohort 4', recordings,
  mentor: { name: SANYA.name, title: SANYA.title, photo_url: SANYA.photo_url },
  done: ['resume', 'targeting'], total: 7, noShows: 0,
  next: state.booked ? { type: state.booked.session_type, startsAt: state.booked.mentor_slots.starts_at, mentorName: 'Sanya', meetLink: MEET } : null,
  calls: [],
  actions: doneBookings.map(b => ({ bookingId: b.id, text: b.action_items, done: b.action_done, type: b.session_type, date: b.mentor_slots.starts_at, mentorName: 'Sanya' })),
  sessionDates: doneBookings.map(b => b.mentor_slots.starts_at),
  scored: [],
})

const apps = [
  ['Deloitte', 'Business Analyst', 'applied', 6], ['EY', 'Consulting Analyst', 'replied', 4], ['KPMG', 'Analyst, Deal Advisory', 'interview', 2],
  ['Swiggy', "Founder's Office Intern", 'applied', 5], ['Zomato', 'Business Development Associate', 'applied', 3], ['ITC', 'Marketing Trainee', 'saved', 1],
  ['Razorpay', 'Ops Analyst', 'applied', 2], ['HUL', 'Sales Intern', 'saved', 1], ['Groww', 'Growth Associate', 'applied', 1],
].map(([company, role, status, ago]) => ({ company, role, status, status_changed_at: iso(now - ago * DAY), applied_at: status === 'saved' ? null : istAt(-ago, 10).slice(0, 10), job_url: null, follow_up_date: null, follow_up_count: 0 }))

const events = []
for (let d = 0; d < 18; d++) if (d % 3 !== 2) for (let k = 0; k < 1 + (d % 2); k++) events.push({ created_at: iso(now - d * DAY - k * 3600000) })
const apti = []
for (let d = 0; d < 10; d++) if (d % 2 === 0) apti.push({ created_at: iso(now - d * DAY - 7200000) })

const tables = {
  profiles: { id: USER_ID, name: 'Riya Sharma', email: EMAIL, stage: 3, cold_emails_sent: 24, interview_calls: 1, is_placed: false, joined_at: iso(now - 20 * DAY) },
  checkins: [], applications: apps, tracker_profiles: [{ weekly_goal: 5 }], application_events: events, apti_attempts: apti,
}

async function mock(context) {
  await context.route(`https://${REF}.supabase.co/**`, async route => {
    const req = route.request()
    const u = new URL(req.url())
    if (u.pathname.startsWith('/auth/v1/')) return route.fulfill({ json: u.pathname.includes('user') ? user : session })
    const m = u.pathname.match(/\/rest\/v1\/([a-z_]+)/)
    if (!m) return route.fulfill({ json: {} })
    if (req.method() !== 'GET') return route.fulfill({ status: 201, json: [] })
    const t = tables[m[1]]
    const wantsObj = (req.headers()['accept'] || '').includes('vnd.pgrst.object')
    if (wantsObj) return route.fulfill({ json: Array.isArray(t) ? (t[0] || null) : t, contentType: 'application/vnd.pgrst.object+json' })
    return route.fulfill({ json: Array.isArray(t) ? t : t ? [t] : [] })
  })
  await context.route(`${BASE}/api/**`, async route => {
    const req = route.request()
    const p = new URL(req.url()).pathname
    if (p === '/api/sessions/progress') return route.fulfill({ json: progress() })
    if (p === '/api/sessions') {
      if (req.method() === 'POST') {
        const body = JSON.parse(req.postData() || '{}')
        if (body.action === 'book') {
          const s = slots.find(x => x.id === body.slotId)
          state.booked = { id: 'b-new', slot_id: s.id, mentor_id: SANYA.id, mentee_email: EMAIL, mentee_name: 'Riya Sharma', topic: body.topic || '', resume_link: body.resumeLink || null, status: 'booked', cancelled_by: null, action_items: null, action_done: [], session_type: body.sessionType, company: body.company || null, role: body.role || null, interviewer_linkedin: null, jd_link: null, scores: null, created_at: iso(Date.now()), mentor_slots: { starts_at: s.starts_at, duration_min: 20 } }
        }
        return route.fulfill({ json: { ok: true } })
      }
      const bookings = [...(state.booked ? [state.booked] : []), ...doneBookings].map(withMentor)
      return route.fulfill({ json: { member: true, email: EMAIL, unallocated: false, mentors: [SANYA], slots: slots.filter(s => s.id !== state.booked?.slot_id), bookings } })
    }
    if (p === '/api/dashboard/prep') return route.fulfill({ json: { access: true, used: 0, cap: 10 } })
    if (p === '/api/placements') return route.fulfill({ json: { placements: [] } })
    if (p === '/api/debriefs') return route.fulfill({ json: { mine: [], items: [] } })
    if (p === '/api/alumni') return route.fulfill({ json: { member: true, alumni: [], companies: [], count: 0, incoming: [] } })
    return route.fulfill({ json: {} })
  })
}

// ---------- overlay: captions, cursor, title cards ----------
const OVERLAY = `
(() => {
  if (location.pathname.startsWith('/__tour')) return;
  const css = \`
    #tour-cap { position:fixed; left:50%; bottom:28px; transform:translateX(-50%) translateY(20px); z-index:2147483646; max-width:880px;
      background:#121212; color:#FBF8F1; font:600 21px/1.4 'Instrument Sans', system-ui, sans-serif; padding:14px 24px 15px; border-radius:18px;
      box-shadow:0 18px 50px rgba(0,0,0,.28); opacity:0; transition:opacity .35s, transform .35s; text-align:center; pointer-events:none; }
    #tour-cap.on { opacity:1; transform:translateX(-50%) translateY(0); }
    #tour-cap b { color:#BFD0FF; font-weight:700; }
    #tour-step { display:block; font:700 12px/1 'Geist Mono', ui-monospace, monospace; letter-spacing:.12em; color:#9FB4FF; margin-bottom:6px; text-transform:uppercase; }
    #tour-cursor { position:fixed; left:0; top:0; width:22px; height:22px; margin:-3px 0 0 -3px; z-index:2147483647; pointer-events:none; transition:transform .08s; }
    #tour-cursor svg { filter:drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
    .tour-ripple { position:fixed; width:44px; height:44px; margin:-22px 0 0 -22px; border-radius:50%; border:3px solid #2B50E8; z-index:2147483645;
      pointer-events:none; animation:tourR .6s ease-out forwards; }
    @keyframes tourR { from { transform:scale(.3); opacity:1 } to { transform:scale(1.4); opacity:0 } }
    #tour-card { position:fixed; inset:0; z-index:2147483647; background:#FBF8F1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      text-align:center; font-family:'Instrument Sans', system-ui, sans-serif; color:#121212; transition:opacity .5s; }
    #tour-card .k { font:700 13px/1 'Geist Mono', ui-monospace, monospace; letter-spacing:.16em; color:#2B50E8; text-transform:uppercase; margin-bottom:22px; }
    #tour-card h1 { font:800 64px/1.02 'Bricolage Grotesque', var(--font-display), system-ui, sans-serif; letter-spacing:-.03em; margin:0 0 18px; max-width:900px; }
    #tour-card h1 em { font-style:normal; background:linear-gradient(transparent 58%, #BFD0FF 58%); }
    #tour-card p { font-size:22px; color:#57534B; margin:0; max-width:760px; line-height:1.45; }
    #tour-card .logo { display:flex; align-items:center; gap:10px; font-weight:700; font-size:20px; margin-bottom:40px; }
    #tour-card .logo i { width:34px; height:34px; border-radius:10px; background:#2B50E8; color:#fff; font-style:normal; display:grid; place-items:center; font-weight:800; }
    nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display:none !important; }
    #tour-cap.top { bottom:auto; top:22px; }
    .tour-hl { outline:3px solid #2B50E8 !important; outline-offset:4px !important; border-radius:14px; transition:outline .2s; }
  \`;
  const boot = () => {
    if (document.getElementById('tour-cap')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const cap = document.createElement('div'); cap.id = 'tour-cap'; document.body.appendChild(cap);
    const cur = document.createElement('div'); cur.id = 'tour-cursor';
    cur.innerHTML = '<svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2 L2 21 L7 16.5 L10.5 24 L14 22.5 L10.6 15.2 L17.5 15 Z" fill="#121212" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(cur);
    const pos = JSON.parse(sessionStorage.getItem('tourPos') || '[640,360]');
    cur.style.transform = 'translate(' + pos[0] + 'px,' + pos[1] + 'px)';
    document.addEventListener('mousemove', e => { cur.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; sessionStorage.setItem('tourPos', JSON.stringify([e.clientX, e.clientY])) }, true);
    document.addEventListener('mousedown', e => { const r = document.createElement('div'); r.className = 'tour-ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 700) }, true);
  };
  window.__cap = (html, step, top) => { boot(); const c = document.getElementById('tour-cap'); if (!html) { c.classList.remove('on'); return }
    c.classList.remove('on'); setTimeout(() => { c.classList.toggle('top', !!top); c.innerHTML = (step ? '<span id="tour-step">' + step + '</span>' : '') + html; c.classList.add('on') }, 180) };
  window.__card = (html) => { boot(); let k = document.getElementById('tour-card'); if (!html) { if (k) { k.style.opacity = 0; setTimeout(() => k.remove(), 520) } return }
    if (!k) { k = document.createElement('div'); k.id = 'tour-card'; document.body.appendChild(k) } k.innerHTML = html; k.style.opacity = 1 };
  window.__hl = (sel) => { document.querySelectorAll('.tour-hl').forEach(e => e.classList.remove('tour-hl')); if (sel) { const e = document.querySelector(sel); if (e) e.classList.add('tour-hl') } };
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
`

const sleep = ms => new Promise(r => setTimeout(r, ms))


const RECORDER_HTML = `<!doctype html><title>recorder</title><body style=margin:0><canvas id=c width=1280 height=720></canvas><script>
let ctx, dest, voice, music, rec, parts = [], buf = {}, mime
window.setup = async keys => {
  ctx = new AudioContext({ sampleRate: 48000 }); dest = ctx.createMediaStreamDestination()
  voice = ctx.createGain(); const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2
  voice.connect(comp).connect(dest)
  music = ctx.createGain(); music.gain.value = 0
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.4
  music.connect(lp).connect(dest)
  const dur = {}
  for (const k of keys) { const a = await (await fetch('/__tour_voice/' + k + '.mp3')).arrayBuffer(); buf[k] = await ctx.decodeAudioData(a); dur[k] = buf[k].duration }
  mime = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2'].find(t => MediaRecorder.isTypeSupported(t))
  return { dur, mime }
}
const BED = 0.16, DUCK = 0.07
function pads(t0, total) {
  const chords = [[261.63, 329.63, 392.0, 523.25], [196.0, 246.94, 293.66, 392.0], [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23]]
  const bass = [65.41, 49.0, 55.0, 43.65], step = 4.8
  for (let t = 0, i = 0; t < total; t += step, i++) {
    [...chords[i % 4].map(f => f / 2), bass[i % 4]].forEach((f, n) => {
      const o = ctx.createOscillator(); o.type = n === 4 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = n % 2 ? 4 : -4
      const g = ctx.createGain(), peak = n === 4 ? 0.22 : 0.11, s = t0 + t, e = s + step + 1.6
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(peak, s + 1.4); g.gain.setValueAtTime(peak, e - 1.8); g.gain.linearRampToValueAtTime(0, e)
      o.connect(g).connect(music); o.start(s); o.stop(e + 0.05)
    })
  }
}
const cv = document.getElementById('c'), g2 = cv.getContext('2d')
let seq = 0, drawn = 0
window.frame = async (b64) => {
  const my = ++seq
  const img = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob())
  if (my < drawn) return
  drawn = my; g2.drawImage(img, 0, 0, 1280, 720)
}
window.start = async () => {
  await ctx.resume()
  const tr = cv.captureStream(30).getVideoTracks()[0]
  const stream = new MediaStream([tr, ...dest.stream.getAudioTracks()])
  rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000, audioBitsPerSecond: 160000 })
  rec.ondataavailable = e => e.data.size && parts.push(e.data)
  const t0 = ctx.currentTime + 0.05
  pads(t0, 330)
  music.gain.setValueAtTime(0, t0); music.gain.linearRampToValueAtTime(BED, t0 + 2.5)
  rec.start(1000)
  return JSON.stringify(tr.getSettings())
}
window.playCue = k => {
  const s = ctx.currentTime + 0.02, e = s + buf[k].duration
  music.gain.cancelScheduledValues(s); music.gain.setTargetAtTime(DUCK, s, 0.12); music.gain.setTargetAtTime(BED, e + 0.25, 0.5)
  const src = ctx.createBufferSource(); src.buffer = buf[k]; src.connect(voice); src.start(s)
}
window.finish = async () => {
  const s = ctx.currentTime; music.gain.cancelScheduledValues(s); music.gain.setTargetAtTime(0, s, 0.5)
  await new Promise(r => setTimeout(r, 1800))
  const done = new Promise(r => (rec.onstop = r)); rec.stop(); await done
  const b = await new Blob(parts, { type: mime }).arrayBuffer()
  let out = ''; const u = new Uint8Array(b)
  for (let i = 0; i < u.length; i += 0x8000) out += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000))
  return btoa(out)
}
<\/script></body>`

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: process.env.HEADFUL ? false : true, args: ['--autoplay-policy=no-user-gesture-required'] })
  {
    const warm = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    await warm.addCookies([{ name: `sb-${REF}-auth-token`, value: 'base64-' + b64url(JSON.stringify(session)), domain: 'localhost', path: '/', sameSite: 'Lax' }])
    await mock(warm)
    const wp = await warm.newPage()
    await wp.goto(`${BASE}/sessions`); await wp.waitForSelector('.ss-h1', { timeout: 120000 })
    await wp.goto(`${BASE}/dashboard`); await wp.waitForSelector('#overview', { timeout: 120000 })
    await warm.close()
  }
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'en-IN', timezoneId: 'Asia/Kolkata',
  })
  await context.addCookies([{ name: `sb-${REF}-auth-token`, value: 'base64-' + b64url(JSON.stringify(session)), domain: 'localhost', path: '/', sameSite: 'Lax' }])
  await context.addInitScript(OVERLAY)
  await mock(context)
  const fs = require('fs')
  const VOICE = process.env.VOICE_DIR
  await context.route(`${BASE}/__tour_rec`, r => r.fulfill({ body: RECORDER_HTML, contentType: 'text/html' }))
  await context.route(`${BASE}/__tour_voice/**`, r => r.fulfill({ body: fs.readFileSync(path.join(VOICE, decodeURIComponent(r.request().url().split('/').pop()))), contentType: 'audio/mpeg' }))
  const recPage = await context.newPage()
  recPage.on('console', m => console.log('rec:', m.text()))
  await recPage.goto(`${BASE}/__tour_rec`)
  const keys = Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, process.env.NARRATION || 'narration.json'), 'utf8')).lines)
  const setup = await recPage.evaluate(k => window.setup(k), keys)
  console.log('mime', setup.mime)
  const page = await context.newPage()
  await page.bringToFront()
  page.on('pageerror', e => console.log('PAGEERR', e.message))

  let mouse = [640, 360]
  const moveTo = async (x, y, steps = 28) => { await page.mouse.move(x, y, { steps }); mouse = [x, y] }
  const clickEl = async (loc, { pause = 350 } = {}) => {
    await loc.scrollIntoViewIfNeeded()
    const b = await loc.boundingBox()
    await moveTo(b.x + b.width / 2, b.y + b.height / 2)
    await sleep(pause)
    await page.mouse.down(); await sleep(90); await page.mouse.up()
  }
  const cap = (html, step, top) => page.evaluate(([h, s, t]) => window.__cap(h, s, t), [html, step || '', !!top])
  const hl = sel => page.evaluate(s => window.__hl(s), sel || '')
  const scrollBy = async (dy, ms = 1200) => { await page.evaluate(([d]) => window.scrollBy({ top: d, behavior: 'smooth' }), [dy]); await sleep(ms) }
  const navClick = async label => clickEl(page.locator('.db-nav').getByRole('button', { name: label, exact: true }).first())

  await page.goto(`${BASE}/dashboard`)
  await page.evaluate(short => window.__card(short
    ? `<div class="logo"><i>B</i>Beyond Campus</div><div class="k">Cohort 4</div><h1>Your dashboard in <em>30 seconds</em></h1>`
    : `<div class="logo"><i>B</i>Beyond Campus</div><div class="k">Cohort 4 · Quick tour</div><h1>Your <em>dashboard</em> &amp; booking your 1:1s</h1><p>A quick walkthrough. Everything you need to find your way around.</p>`), process.env.TOUR === 'short')
  await page.waitForSelector('#overview', { timeout: 120000 })
  await sleep(1200)
  // Stream the tour page's own rendered frames (CDP screencast; this can only
  // ever see this page) into the recorder canvas, then start recording.
  const cdp = await context.newCDPSession(page)
  let frames = 0
  cdp.on('Page.screencastFrame', f => {
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
    frames++; recPage.evaluate(d => window.frame(d), f.data).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 })
  await sleep(700)
  console.log('capture', await recPage.evaluate(() => window.start()))
  await sleep(500)

  const SHORT = process.env.TOUR === 'short'
  // ---- narration-driven timeline ----
  // say(key) starts a narration cue now (logged for the audio mux) and returns
  // a function that waits until the line has finished, plus a short breath.
  const DUR = setup.dur
  const say = key => {
    recPage.evaluate(k => window.playCue(k), key)
    const until = Date.now() + (DUR[key] + (SHORT ? 0.08 : 0.55)) * 1000
    return async () => { const left = until - Date.now(); if (left > 0) await sleep(left) }
  }

  if (SHORT) {
    const fast = (x, y) => moveTo(x, y, 12)
    const quick = async loc => { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); await fast(b.x + b.width / 2, b.y + b.height / 2); await sleep(120); await page.mouse.down(); await sleep(60); await page.mouse.up() }
    const qnav = label => quick(page.locator('.db-nav').getByRole('button', { name: label, exact: true }).first())

    let w = say('s_intro')
    await sleep(1400)
    await page.evaluate(() => window.__card(''))
    await sleep(300)
    await cap('Your <b>dashboard</b>: start here', 'Dashboard')
    await fast(900, 330)
    await w()

    w = say('s_prog')
    await cap('Your <b>progress</b>, your mentor, today\'s to-dos', 'Dashboard')
    await scrollBy(430, 800)
    await fast(760, 300)
    await sleep(700)
    await qnav('1:1 Mentorship'); await sleep(600)
    await fast(1100, 320)
    await w()

    w = say('s_rec')
    if (await page.locator('#recordings').count()) await qnav('Recordings')
    await sleep(300)
    await cap('Every <b>class recording</b> + slides', 'Recordings')
    await fast(500, 380)
    await w()

    w = say('s_book')
    await qnav('1:1 Mentorship'); await sleep(500)
    await cap('Tap <b>Book my next 1:1</b>, pick a slot', 'Book a 1:1')
    await quick(page.locator('#mentorship').getByRole('link', { name: /Book my next 1:1/ }).first())
    await page.waitForSelector('.ss-h1'); await sleep(500)
    const slot = page.locator('main button:not([disabled])').filter({ hasText: /\d{1,2}:\d{2}/ }).first()
    await quick(slot)
    await page.waitForSelector('.ss-modal')
    await w()

    w = say('s_mock')
    await cap('Real interview? Pick <b>"I want a mock"</b> + add details', 'Log every mock', true)
    await sleep(500)
    await quick(page.getByRole('button', { name: /I have a real interview, I want a mock/ }))
    await sleep(400)
    const typeIn = async (sel, text, delay) => { const l = page.locator(sel); await quick(l); await l.pressSequentially(text, { delay }) }
    await typeIn('#company', 'KPMG', 45)
    await typeIn('#role', 'Analyst', 35)
    await typeIn('#iname', 'Rahul Mehta', 25)
    await typeIn('#rname', 'Priya Nair', 25)
    await w()

    w = say('s_done')
    await cap('Confirm: the <b>Meet link</b> lands in your inbox', 'Booked', true)
    await quick(page.getByRole('button', { name: 'Confirm booking' }))
    await sleep(800)
    await cap('Booked! Check your <b>email</b> for the Meet link', 'Booked')
    await page.evaluate(() => window.scrollTo({ top: 170, behavior: 'smooth' }))
    await w()
    await cap('')
    await page.evaluate(() => window.__card(`<div class="logo"><i>B</i>Beyond Campus</div><h1>See you in your <em>first 1:1</em></h1>`))
    await sleep(1300)
  } else {
  // ---- 1. Title ----
  await page.evaluate(() => window.__card(`<div class="logo"><i>B</i>Beyond Campus</div><div class="k">Cohort 4 · Quick tour</div><h1>Your <em>dashboard</em> &amp; booking your 1:1s</h1><p>A quick walkthrough. Everything you need to find your way around.</p>`))
  await sleep(900)
  let w = say('intro'); await w()
  await page.evaluate(() => window.__card(''))
  await sleep(700)

  // ---- 2. Overview ----
  w = say('ov1')
  await cap('Log in at <b>beyond-campus.in/dashboard</b> with the email you enrolled with. This is your home base.', 'Overview')
  await moveTo(420, 260, 40); await w()
  w = say('ov2')
  await cap('Up top: your journey stage and what to do <b>today</b>.', 'Overview')
  await moveTo(900, 330, 40); await sleep(2500); await moveTo(1060, 470, 30); await w()
  w = say('ov3')
  await scrollBy(420, 1600)
  await cap('Your progress at a glance: 1:1s, interview calls, applications and your streak.', 'Overview')
  await w()

  // ---- 3. Navigation ----
  await scrollBy(-2000, 900)
  w = say('nav')
  await hl('.db-nav')
  await cap('Use this menu to <b>jump to any section</b>. It stays with you as you scroll.', 'Getting around')
  const nb = await page.locator('.db-nav').boundingBox()
  await moveTo(nb.x + 60, nb.y + nb.height / 2, 40); await sleep(1500); await moveTo(nb.x + 520, nb.y + nb.height / 2, 50)
  await w(); await hl('')

  // ---- 4. Mentorship ----
  w = say('men1')
  await navClick('1:1 Mentorship'); await sleep(500)
  await cap('<b>1:1 Mentorship</b>: your mentor, the 7 curriculum sessions, and what you have done.', '1:1 Mentorship')
  await sleep(2200); await moveTo(1100, 300, 40)
  await w()
  w = say('men2')
  await scrollBy(330, 1500)
  await cap('After each session your mentor leaves <b>action items</b>. Tick them off as you go.', '1:1 Mentorship')
  await w()
  await scrollBy(-330, 700)

  // ---- 5. Recordings ----
  if (await page.locator('#recordings').count()) {
    w = say('rec')
    await navClick('Recordings'); await sleep(500)
    await cap('Every <b>class recording</b> lives here, with the slides to download.', 'Recordings')
    await sleep(2500); await moveTo(500, 380, 40)
    await w()
  }

  // ---- 6. Interviews / job hunt / resources / check-in ----
  w = say('int')
  await navClick('Interview calls'); await sleep(500)
  await cap('<b>Interview calls</b>: a prep kit for each one, and mock interviews with your mentor.', 'Interview calls')
  await w()
  w = say('job')
  await navClick('Job hunt'); await sleep(500)
  await cap('<b>Job hunt</b>: your applications from the Job Tracker, stage by stage.', 'Job hunt')
  await w()
  w = say('res')
  await navClick('Resources'); await sleep(500)
  await cap('<b>Resources</b>: templates, scripts and tools, all in one place.', 'Resources')
  await w()
  w = say('chk')
  await navClick('Weekly check-in'); await sleep(500)
  await cap('A <b>30-second weekly check-in</b>, so we can help early.', 'Weekly check-in')
  await w()

  // ---- 7. Book a session ----
  w = say('bk1')
  await navClick('1:1 Mentorship'); await sleep(500)
  const bookBtn = page.locator('#mentorship').getByRole('link', { name: /Book my next 1:1/ }).first()
  await cap('Ready for your next session? Click <b>Book my next 1:1</b>.', 'Booking a 1:1')
  const bb0 = await bookBtn.boundingBox(); await moveTo(bb0.x + bb0.width / 2, bb0.y + bb0.height / 2, 45)
  await w()
  await clickEl(bookBtn, { pause: 200 })
  await page.waitForSelector('.ss-h1'); await sleep(900)

  w = say('bk2')
  await cap('You see <b>your own mentor\'s</b> open slots for the next four weeks. Each 1:1 is 20 minutes.', 'Booking a 1:1')
  await moveTo(640, 420, 40)
  const firstSlot = page.locator('main button:not([disabled])').filter({ hasText: /\d{1,2}:\d{2}/ }).first()
  await sleep(1500); await firstSlot.scrollIntoViewIfNeeded()
  await w()
  w = say('bk3')
  await cap('Pick any time that works for you.', 'Booking a 1:1')
  const fb = await firstSlot.boundingBox(); await moveTo(fb.x + fb.width / 2, fb.y + fb.height / 2, 40)
  await w()
  await clickEl(firstSlot, { pause: 150 })
  await page.waitForSelector('.ss-modal'); await sleep(700)
  w = say('bk4')
  await cap('The <b>next session in your curriculum</b> is already selected.', 'Booking a 1:1', true)
  await w()
  w = say('bk5')
  await cap('Add anything your mentor should know, then hit <b>Confirm booking</b>.', 'Booking a 1:1', true)
  const cb = page.getByRole('button', { name: 'Confirm booking' })
  const cbb = await cb.boundingBox(); await moveTo(cbb.x + cbb.width / 2, cbb.y + cbb.height / 2, 45)
  await w()
  await clickEl(cb, { pause: 150 })
  await sleep(900)

  w = say('ok1')
  await cap('Booked! You get an email with the <b>Google Meet link</b>, plus a reminder that morning.', 'Booked')
  await page.evaluate(() => window.scrollTo({ top: 170, behavior: 'smooth' }))
  await sleep(1200)
  await w()
  w = say('ok2')
  await cap('Your upcoming session: <b>Join call</b> and <b>Add to calendar</b>, right here.', 'Booked')
  { const c = page.getByRole('link', { name: /Join call/ }).first(); if (await c.count()) { const bb = await c.boundingBox(); await moveTo(bb.x + bb.width / 2, bb.y + bb.height / 2, 40) } }
  await sleep(2600)
  { const c = page.getByRole('link', { name: /Add to calendar/ }).first(); if (await c.count()) { const bb = await c.boundingBox(); await moveTo(bb.x + bb.width / 2, bb.y + bb.height / 2, 30) } }
  await w()
  w = say('ok3')
  await cap('Can\'t make it? Cancel <b>at least 12 hours before</b>, so someone else can take the slot.', 'Booked')
  { const c = page.getByRole('button', { name: 'Cancel' }).first(); if (await c.count()) { const bb = await c.boundingBox(); await moveTo(bb.x + bb.width / 2, bb.y + bb.height / 2, 35) } }
  await w()
  await cap('')

  // ---- 8. Outro ----
  await page.evaluate(() => window.__card(`<div class="logo"><i>B</i>Beyond Campus</div><div class="k">That's it</div><h1>See you in your <em>first 1:1</em></h1><p>beyond-campus.in/dashboard · Questions? Ask in your mentor WhatsApp group.</p>`))
  await sleep(500)
  w = say('outro'); await w()
  await sleep(1200)

  }
  console.log('frames', frames)
  const b64 = await recPage.evaluate(() => window.finish())
  await cdp.send('Page.stopScreencast').catch(() => {})
  fs.mkdirSync(OUT, { recursive: true })
  const outFile = path.join(OUT, process.env.OUT_NAME || 'tour-voice.mp4')
  fs.writeFileSync(outFile, Buffer.from(b64, 'base64'))
  console.log('MP4', outFile, fs.statSync(outFile).size)
  await context.close()
  await browser.close()
})().catch(e => { console.error(e); process.exit(1) })
