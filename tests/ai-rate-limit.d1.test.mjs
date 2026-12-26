// Fires concurrent reservations at the real limiter against a throwaway local
// D1 (Miniflare). No network, no Stability calls.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { importServerModule, startD1 } from './d1-harness.mjs'

let d1, db, limiter

before(async () => {
  limiter = await importServerModule('lib/server/ai-rate-limit.ts')
  d1 = await startD1()
  db = d1.db
})

after(() => d1?.stop())

const fire = (n, userFor) =>
  Promise.all(Array.from({ length: n }, (_, i) => limiter.reserveInDb(db, userFor(i), Date.now())))

test('per-user free limit holds under 25 concurrent requests', async () => {
  const results = await fire(25, () => 'user_free')
  const allowed = results.filter((r) => r.allowed)
  assert.equal(allowed.length, limiter.AI_LIMITS.freePerDay)
  assert.ok(results.filter((r) => !r.allowed).every((r) => r.code === 'FREE_LIMIT'))
})

test('global free limit holds under concurrent distinct users', async () => {
  await db.prepare('DELETE FROM ai_generations').run()
  const n = limiter.AI_LIMITS.freeGlobalPerDay + 40
  const results = await fire(n, (i) => `user_g${i}`)
  assert.equal(results.filter((r) => r.allowed).length, limiter.AI_LIMITS.freeGlobalPerDay)
  assert.ok(results.filter((r) => !r.allowed).every((r) => r.code === 'GLOBAL_LIMIT'))
})

test('release() frees the slot again', async () => {
  await db.prepare('DELETE FROM ai_generations').run()
  const user = 'user_release'
  const first = await fire(limiter.AI_LIMITS.freePerDay, () => user)
  assert.ok(first.every((r) => r.allowed))
  assert.equal((await limiter.reserveInDb(db, user, Date.now())).allowed, false)
  await first[0].release()
  assert.equal((await limiter.reserveInDb(db, user, Date.now())).allowed, true)
})
