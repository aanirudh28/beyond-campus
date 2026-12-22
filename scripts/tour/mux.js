// Mixes narration clips (and a soft synthesized music bed that ducks under the
// voice) onto the silent Playwright recording, and encodes an H.264/AAC MP4
// using the installed Google Chrome's MediaRecorder. Runs in real time.
// Usage: PW_PATH=... node scripts/tour/mux.js <video.webm> <cues.json> <voiceDir> <out.mp4> [trimSeconds]
const { chromium } = require(process.env.PW_PATH)
const fs = require('fs'), path = require('path')

;(async () => {
  const [, , video, cuesFile, voiceDir, out, trim = '0'] = process.argv
  const cues = JSON.parse(fs.readFileSync(cuesFile, 'utf8'))
  const files = { 'v.webm': video }
  cues.forEach(c => { files[`${c.key}.mp3`] = path.join(voiceDir, `${c.key}.mp3`) })

  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] })
  const p = await b.newPage()
  p.on('console', m => console.log('page:', m.text()))
  await p.route('http://tour.local/**', r => {
    const name = decodeURIComponent(new URL(r.request().url()).pathname.slice(1))
    if (name === 'index.html') return r.fulfill({ body: '<body style="margin:0"><video id=v src="v.webm" muted playsinline></video></body>', contentType: 'text/html' })
    const f = files[name]
    if (!f) return r.fulfill({ status: 404, body: '' })
    r.fulfill({ body: fs.readFileSync(f), contentType: name.endsWith('.mp3') ? 'audio/mpeg' : 'video/webm' })
  })
  await p.goto('http://tour.local/index.html', { waitUntil: 'commit' })
  await p.waitForFunction(() => document.getElementById('v').readyState >= 2)

  const b64 = await p.evaluate(async ([cues, trim]) => {
    const mime = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t))
    console.log('mime ' + mime)
    const v = document.getElementById('v')
    const ctx = new AudioContext({ sampleRate: 48000 })
    const dest = ctx.createMediaStreamDestination()

    // voice bus with gentle compression + a touch of warmth
    const voiceBus = ctx.createGain(); voiceBus.gain.value = 1.0
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2
    voiceBus.connect(comp).connect(dest)

    const clips = await Promise.all(cues.map(async c => {
      const buf = await (await fetch(c.key + '.mp3')).arrayBuffer()
      return { ...c, audio: await ctx.decodeAudioData(buf) }
    }))

    // ---- soft music bed (synthesized pads, I–V–vi–IV in C, ~4.8s per chord) ----
    const dur = v.duration - trim
    const music = ctx.createGain(); music.gain.value = 0
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.4
    music.connect(lp).connect(dest)
    const chords = [[261.63, 329.63, 392.0, 523.25], [196.0, 246.94, 293.66, 392.0], [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23]]
    const bass = [65.41, 49.0, 55.0, 43.65]

    v.currentTime = trim
    await new Promise(r => (v.onseeked = r))
    const vs = v.captureStream(25)
    const stream = new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()])
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000, audioBitsPerSecond: 160_000 })
    const parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data)
    const stopped = new Promise(r => (rec.onstop = r))

    await ctx.resume()
    const t0 = ctx.currentTime + 0.25
    // schedule pads
    const step = 4.8
    for (let t = 0, i = 0; t < dur + step; t += step, i++) {
      const notes = [...chords[i % 4].map(f => f / 2), bass[i % 4]]
      notes.forEach((f, n) => {
        const o = ctx.createOscillator(); o.type = n === 4 ? 'sine' : 'triangle'; o.frequency.value = f
        o.detune.value = (n % 2 ? 4 : -4)
        const g = ctx.createGain(); const peak = n === 4 ? 0.22 : 0.11
        const s = t0 + t, e = s + step + 1.6
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(peak, s + 1.4); g.gain.setValueAtTime(peak, e - 1.8); g.gain.linearRampToValueAtTime(0, e)
        o.connect(g).connect(music); o.start(s); o.stop(e + 0.05)
      })
    }
    // music level: fade in, duck under voice, fade out
    const BED = 0.16, DUCK = 0.07
    music.gain.setValueAtTime(0, t0); music.gain.linearRampToValueAtTime(BED, t0 + 2.5)
    for (const c of clips) {
      const at = c.at - trim; if (at < 0) continue
      const s = t0 + at, e = s + c.audio.duration
      music.gain.setTargetAtTime(DUCK, s - 0.25, 0.15)
      music.gain.setTargetAtTime(BED, e + 0.2, 0.5)
      const src = ctx.createBufferSource(); src.buffer = c.audio; src.connect(voiceBus); src.start(s)
    }
    music.gain.setTargetAtTime(0, t0 + dur - 3, 0.8)

    // start video + recorder aligned with t0
    await new Promise(r => setTimeout(r, Math.max(0, (t0 - ctx.currentTime) * 1000)))
    rec.start(1000); await v.play()
    await new Promise(r => (v.onended = r))
    await new Promise(r => setTimeout(r, 300))
    rec.stop(); await stopped
    const buf = await new Blob(parts, { type: mime }).arrayBuffer()
    let s = ''; const u = new Uint8Array(buf)
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000))
    return btoa(s)
  }, [cues, +trim])

  fs.writeFileSync(out, Buffer.from(b64, 'base64'))
  console.log('wrote', out, fs.statSync(out).size)
  await b.close()
})().catch(e => { console.error(e); process.exit(1) })
