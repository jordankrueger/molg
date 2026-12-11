import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scrub } from '../components/error-reporting.mjs'

const loc = { origin: 'https://aiprogresstracker.com', pathname: '/privacy/' }

test('scrub drops the user and the query string', () => {
  const out = scrub({ user: { ip_address: '1.2.3.4' }, request: { url: 'https://aiprogresstracker.com/privacy/?email=a@b.c', headers: { Referer: 'r' } } }, loc)
  assert.equal(out.user, undefined)
  assert.deepEqual(out.request, { url: 'https://aiprogresstracker.com/privacy/' })
})

test('scrub strips query and fragment from stack frame URLs', () => {
  const out = scrub({ exception: { values: [{ stacktrace: { frames: [
    { filename: 'https://aiprogresstracker.com/privacy/?email=a@b.c#top', abs_path: 'https://aiprogresstracker.com/privacy/?t=1' },
    { filename: '/_next/static/chunks/a.js' },
  ] } }] } }, loc)
  const [f1, f2] = out.exception.values[0].stacktrace.frames
  assert.equal(f1.filename, 'https://aiprogresstracker.com/privacy/')
  assert.equal(f1.abs_path, 'https://aiprogresstracker.com/privacy/')
  assert.equal(f2.filename, '/_next/static/chunks/a.js')
})

test('scrub strips query strings from message text and drops extra and breadcrumbs', () => {
  const out = scrub({ message: 'see https://x.org/a?token=1 now', extra: { __serialized__: { email: 'a@b.c' } }, breadcrumbs: [{}],
    exception: { values: [{ value: 'fetch https://api.x.org/v1/u?email=a@b.c#f failed' }] } }, loc)
  assert.equal(out.message, 'see https://x.org/a now')
  assert.equal(out.exception.values[0].value, 'fetch https://api.x.org/v1/u failed')
  assert.equal(out.extra, undefined)
  assert.equal(out.breadcrumbs, undefined)
})

test('scrub keeps only allowlisted fields (no contexts, tags, user, mechanism data or frame vars)', () => {
  const all = scrub({ event_id: 'e1', level: 'error', contexts: { browser: {} }, tags: { a: 1 }, user: { id: 1 },
    exception: { values: [{ type: 'TypeError', value: 'x', mechanism: { type: 'onerror', handled: false, data: { secret: 1 } }, stacktrace: { frames: [{ filename: '/a.js', vars: { pw: 1 } }] } }] } }, loc)
  assert.deepEqual(Object.keys(all).filter((k) => all[k] !== undefined).sort(), ['event_id', 'exception', 'level', 'request'])
  assert.deepEqual(all.exception.values[0].mechanism, { type: 'onerror', handled: false })
  assert.equal(all.exception.values[0].stacktrace.frames[0].vars, undefined)
})
