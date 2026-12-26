// Account deletion and webhook bookkeeping against a throwaway local D1.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { importServerModule, startD1 } from './d1-harness.mjs'

let d1, db, clerk, events, signature

before(async () => {
  clerk = await importServerModule('lib/server/clerk-webhook.ts')
  events = await importServerModule('lib/server/webhook-events.ts')
  signature = await importServerModule('lib/server/webhook-signature.ts')
  d1 = await startD1()
  db = d1.db
})

after(() => d1?.stop())

const day = 86400e3

test('deleting an account erases its rows and anonymises old orders', async () => {
  const now = Date.now()
  for (const user of ['user_gone', 'user_stays']) {
    await db.prepare("INSERT INTO ai_generations (user_id, created_at, source) VALUES (?, ?, 'free')").bind(user, now).run()
    await db.prepare('INSERT INTO user_credits (user_id, balance, updated_at) VALUES (?, 50, ?)').bind(user, now).run()
    await db.prepare("INSERT INTO payments (dodo_payment_id, user_id, product_id, created_at) VALUES (?, ?, 'p', ?)").bind(`pay_${user}`, user, now).run()
  }
  const result = await clerk.handleClerkEvent(db, { type: 'user.deleted', data: { id: 'user_gone' } })
  assert.equal(result.handled, true)

  const count = async (table, user) => (await db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`).bind(user).first()).n
  for (const table of ['ai_generations', 'user_credits', 'payments']) {
    assert.equal(await count(table, 'user_gone'), 0, table)
    assert.equal(await count(table, 'user_stays'), 1, table)
  }
  assert.equal(await count('payments', clerk.DELETED_USER_ID), 1)
})

test('webhook signatures: a valid one passes, a changed body or old timestamp fails', async () => {
  const secretBytes = Buffer.from('test-signing-secret')
  const now = Math.floor(Date.now() / 1000)
  const key = await crypto.subtle.importKey('raw', secretBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`msg_1.${now}.{}`))
  const headers = { id: 'msg_1', timestamp: String(now), signature: `v1,${Buffer.from(mac).toString('base64')}` }
  const secret = `whsec_${secretBytes.toString('base64')}`
  assert.equal(await signature.verifyWebhook('{}', headers, secret), true)
  assert.equal(await signature.verifyWebhook('{"a":1}', headers, secret), false)
  assert.equal(await signature.verifyWebhook('{}', headers, secret, now + 3600), false)
})

test('processed webhook ids are remembered and old ones pruned', async () => {
  const now = Date.now()
  assert.equal(await events.alreadyProcessed(db, 'clerk:msg_1'), false)
  await events.markProcessed(db, 'clerk:msg_1', now - 40 * day)
  assert.equal(await events.alreadyProcessed(db, 'clerk:msg_1'), true)
  await events.markProcessed(db, 'clerk:msg_1', now)
  await events.markProcessed(db, 'clerk:msg_2', now)
  assert.equal(await events.alreadyProcessed(db, 'clerk:msg_1'), false)
  assert.equal(await events.alreadyProcessed(db, 'clerk:msg_2'), true)
})
