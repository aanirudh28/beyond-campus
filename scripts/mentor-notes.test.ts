// Run: node --test scripts/mentor-notes.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NoteSaver, type SendResult } from '../lib/note-saver.ts'
import { cvEmbedUrl } from '../lib/cv-embed.ts'

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

/** A tiny server with the same version rule as the API. */
function server(body = '', rev = 0) {
  const db = { body, rev, calls: 0, offline: false, dropReply: false, delay: 0 }
  const send = async (b: string, r: number): Promise<SendResult> => {
    db.calls++
    if (db.delay) await wait(db.delay)
    if (db.offline) throw new Error('offline')
    if (r !== db.rev) return { kind: 'conflict', rev: db.rev, body: db.body }
    db.body = b; db.rev++
    if (db.dropReply) { db.dropReply = false; throw new Error('reply lost') }
    return { kind: 'saved', rev: db.rev }
  }
  return { db, send }
}

test('a burst of typing becomes one save', async () => {
  const { db, send } = server()
  const n = new NoteSaver({ body: '', rev: 0 }, send, 20)
  for (const t of ['a', 'ab', 'abc']) n.edit(t)
  await wait(60)
  assert.deepEqual([db.body, db.calls, n.getState().status], ['abc', 1, 'saved'])
})

test('typing during a slow save is saved too', async () => {
  const { db, send } = server()
  db.delay = 30
  const n = new NoteSaver({ body: '', rev: 0 }, send, 5)
  n.edit('one'); const p = n.flush()
  await wait(10); n.edit('one two')
  await p
  assert.equal(db.body, 'one two')
  assert.ok(n.settled)
  await wait(20)
  assert.equal(db.calls, 2)
})

test('a failed save keeps the text and retries', async () => {
  const { db, send } = server()
  db.offline = true
  const n = new NoteSaver({ body: '', rev: 0 }, send, 5, 30)
  n.edit('keep me'); await n.flush()
  assert.deepEqual([n.getState().status, n.getState().body], ['error', 'keep me'])
  db.offline = false
  await wait(70)
  assert.equal(db.body, 'keep me')
})

test('a save whose reply was lost is not a conflict', async () => {
  const { db, send } = server()
  db.dropReply = true
  const n = new NoteSaver({ body: '', rev: 0 }, send, 5, 20)
  n.edit('hello'); await n.flush(); await wait(50)
  assert.deepEqual([n.getState().status, db.body, db.rev], ['saved', 'hello', 1])
})

test('another device never gets overwritten, and both versions can be kept', async () => {
  for (const choice of ['theirs', 'both'] as const) {
    const { db, send } = server('from phone', 2)
    const n = new NoteSaver({ body: 'old', rev: 1 }, send, 5)
    n.edit('from laptop'); await n.flush()
    assert.equal(n.getState().status, 'conflict')
    assert.equal(db.body, 'from phone')
    n.resolve(choice); await n.flush()
    assert.ok(n.settled)
    assert.equal(db.body.includes('from phone'), true)
    assert.equal(db.body.includes('from laptop'), choice === 'both')
  }
})

test('CV links become previews only where that works', () => {
  const id = '1AbCdEfGhIjKlMnOpQrStUvWxYz_-12345'
  const file = `https://drive.google.com/file/d/${id}/preview`
  assert.equal(cvEmbedUrl(`https://drive.google.com/file/d/${id}/view?usp=sharing`), file)
  assert.equal(cvEmbedUrl(`https://drive.google.com/file/u/1/d/${id}/view`), file)
  assert.equal(cvEmbedUrl(`https://drive.google.com/open?id=${id}`), file)
  assert.equal(cvEmbedUrl(`https://drive.google.com/uc?export=download&id=${id}`), file)
  assert.equal(cvEmbedUrl(`https://drive.google.com/file/d/${id}/view?resourcekey=0-ab`), `${file}?resourcekey=0-ab`)
  assert.equal(cvEmbedUrl(`https://docs.google.com/document/u/0/d/${id}/edit?tab=t.0`), `https://docs.google.com/document/d/${id}/preview`)
  assert.equal(cvEmbedUrl(`https://drive.google.com/drive/folders/${id}?usp=sharing`), `https://drive.google.com/embeddedfolderview?id=${id}#list`)
  for (const u of ['https://www.dropbox.com/s/x/cv.pdf', 'https://drive.google.com.evil.com/file/d/' + id, '/cv.pdf', 'nonsense', 'https://linkedin.com/in/x']) assert.equal(cvEmbedUrl(u), null)
})
