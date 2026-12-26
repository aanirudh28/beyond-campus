// Shared helpers for the question factory. A template returns null when its
// random numbers are not clean; the runner simply tries again.
export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return { f, int: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)), pick: (x) => x[Math.floor(f() * x.length)], step: (lo, hi, s) => lo + s * Math.floor(f() * (Math.floor((hi - lo) / s) + 1)),
    shuffle: (x) => { const c = [...x]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [c[i], c[j]] = [c[j], c[i]] } return c } } }
export const N = (x) => (+(+x).toFixed(2)).toLocaleString('en-IN')
export const rs = (x) => '₹' + N(x), pct = (x) => N(x) + '%', F = (x) => String(+(+x).toFixed(4)), un = (u) => (x) => `${N(x)} ${N(x) === '1' && u.endsWith('s') ? u.slice(0, -1) : u}`, id = (x) => String(x)
export const clean = (x, d = 0) => Number.isFinite(x) && Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-7
export const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => (a * b) / gcd(a, b)
export const ratio = (a, b) => { const g = gcd(a, b); return `${a / g} : ${b / g}` }
export const NAMES = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sana', 'Vikram', 'Priya', 'Aisha', 'Nikhil', 'Tanvi', 'Farhan', 'Ishita', 'Dev', 'Zoya', 'Arjun']
export const names = (r, n) => r.shuffle(NAMES).slice(0, n)
// numeric options: keeps the first three wrong answers that are positive, tidy and distinct
export function num(fmt, ans, wrongs) {
  if (!clean(ans, 2) || ans <= 0) return null
  const seen = new Set([fmt(ans)]), traps = new Set(), w = []
  for (const [t, v, why] of wrongs) { if (!Number.isFinite(v) || v <= 0 || seen.has(fmt(v)) || traps.has(t) || Math.abs(v - ans) < 0.004) continue; seen.add(fmt(v)); traps.add(t); w.push([t, fmt(v), why]); if (w.length === 3) break }
  return w.length === 3 ? { a: fmt(ans), w } : null
}
// text options: first three distinct wrong answers
export function txt(ans, wrongs) {
  const seen = new Set([ans]), traps = new Set(), w = []
  for (const [t, v, why] of wrongs) { if (v == null || seen.has(v) || traps.has(t)) continue; seen.add(v); traps.add(t); w.push([t, v, why]); if (w.length === 3) break }
  return w.length === 3 ? { a: ans, w } : null
}
export const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])))
export const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')
