import { rng } from './kit.mjs'
const T = (await import(process.argv[2])).default; let n = 0
for (const [s, id, , , want, fn] of T) { const seen = new Set(); let tries = 0; let last; const r = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)); while (seen.size < want && tries++ < 6000) { const x = fn(r); if (!x || !x.o) continue; seen.add(x.q); last = x } n += seen.size; if (seen.size < want) console.log('SHORT', s, id, seen.size, '/', want); if (process.argv[3]) console.log(`[${id}] ${last?.q}\n   = ${last?.o.a} | ${last?.o.w.map((w) => w[1]).join(' | ')}\n   ${last?.sol.replace(/\n/g, ' / ')}`) }
console.log(T.length, 'templates', n, 'questions')
