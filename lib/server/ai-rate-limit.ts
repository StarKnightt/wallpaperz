import { getCloudflareContext } from '@opennextjs/cloudflare'
import { getDb, type D1Like } from '@/lib/server/d1'
import { FREE_PER_DAY, type AiUsage, type LimitCode } from '@/lib/ai-limits'

export const AI_LIMITS = {
  freePerDay: FREE_PER_DAY,
  /** Site-wide ceiling so throwaway accounts can't drain Stability credits. */
  freeGlobalPerDay: 150,
}

const DAY = 24 * 60 * 60 * 1000
/** Privacy policy: generation logs are kept 90 days. Longer than every window read below. */
const LOG_RETENTION = 90 * DAY
const RETENTION_SWEEP_RATE = 0.01

// Opportunistic retention sweep (no cron on the free plan): an indexed delete on
// ~1% of reservations, run after the response via waitUntil. Only touches
// ai_generations.
async function maybePruneGenerationLogs(db: D1Like, now: number) {
  if (Math.random() >= RETENTION_SWEEP_RATE) return
  const sweep = db
    .prepare('DELETE FROM ai_generations WHERE created_at < ?')
    .bind(now - LOG_RETENTION)
    .run()
    .catch(() => {})
  try {
    const { ctx } = await getCloudflareContext({ async: true })
    ctx.waitUntil(sweep)
  } catch {
    await sweep
  }
}

export type LimitResult =
  | { allowed: true; usage: AiUsage; release: () => Promise<void> }
  | { allowed: false; code: LimitCode; message: string; resetTime: number | null; usage: AiUsage }

function summarize(used: number, oldest: number | null): AiUsage {
  return {
    used,
    limit: AI_LIMITS.freePerDay,
    remaining: Math.max(0, AI_LIMITS.freePerDay - used),
    resetAt: oldest != null ? oldest + DAY : null,
  }
}

// `source` predates the removal of paid plans; every row written now is 'free'.
const USER_SINCE = "FROM ai_generations WHERE user_id = ? AND source = 'free' AND created_at > ?"
const GLOBAL_SINCE = "FROM ai_generations WHERE source = 'free' AND created_at > ?"

async function loadUsage(db: D1Like, userId: string, now: number): Promise<AiUsage> {
  const row = await db
    .prepare(`SELECT COUNT(*) AS n, MIN(created_at) AS oldest ${USER_SINCE}`)
    .bind(userId, now - DAY)
    .first<{ n: number; oldest: number | null }>()
  return summarize(row?.n ?? 0, row?.oldest ?? null)
}

// Dev fallback only (`next dev` has no D1 binding): per-isolate, not durable.
const memory = new Map<string, number[]>()

function memoryTimes(userId: string, now: number): number[] {
  const times = (memory.get(userId) ?? []).filter((t) => t > now - DAY)
  memory.set(userId, times)
  return times
}

export async function getUsage(userId: string): Promise<AiUsage> {
  const now = Date.now()
  const db = await getDb()
  if (db) return loadUsage(db, userId, now)
  const times = memoryTimes(userId, now)
  return summarize(times.length, times[0] ?? null)
}

/**
 * Reserves one generation from the user's daily allowance. Call `release()`
 * when the upstream generation fails, so it doesn't count.
 */
export async function reserveGeneration(userId: string): Promise<LimitResult> {
  const now = Date.now()
  const db = await getDb()

  if (!db) {
    const times = memoryTimes(userId, now)
    if (times.length >= AI_LIMITS.freePerDay) return deny('FREE_LIMIT', summarize(times.length, times[0]), now)
    times.push(now)
    return {
      allowed: true,
      usage: summarize(times.length, times[0]),
      release: async () => {
        const current = memory.get(userId) ?? []
        const i = current.indexOf(now)
        if (i >= 0) current.splice(i, 1)
      },
    }
  }

  await maybePruneGenerationLogs(db, now)
  return reserveInDb(db, userId, now)
}

/**
 * D1 path of reserveGeneration. The slot is claimed with one conditional
 * INSERT ... SELECT ... WHERE (count) < limit, so concurrent requests can't
 * both pass a check made before either one inserted.
 */
export async function reserveInDb(db: D1Like, userId: string, now: number): Promise<LimitResult> {
  const res = await db
    .prepare(
      `INSERT INTO ai_generations (user_id, created_at, source) SELECT ?, ?, 'free'
       WHERE (SELECT COUNT(*) ${USER_SINCE}) < ? AND (SELECT COUNT(*) ${GLOBAL_SINCE}) < ?`
    )
    .bind(userId, now, userId, now - DAY, AI_LIMITS.freePerDay, now - DAY, AI_LIMITS.freeGlobalPerDay)
    .run()
  if (res.meta?.changes !== 1) {
    const usage = await loadUsage(db, userId, now)
    return deny(usage.remaining > 0 ? 'GLOBAL_LIMIT' : 'FREE_LIMIT', usage, now)
  }

  const rowId = res.meta.last_row_id
  const release = async () => {
    if (rowId != null) await db.prepare('DELETE FROM ai_generations WHERE id = ?').bind(rowId).run()
  }
  try {
    return { allowed: true, usage: await loadUsage(db, userId, now), release }
  } catch (err) {
    await release()
    throw err
  }
}

function deny(code: LimitCode, usage: AiUsage, now: number): LimitResult {
  if (code === 'FREE_LIMIT') {
    return {
      allowed: false,
      code,
      usage,
      message: `You've used all ${AI_LIMITS.freePerDay} of your wallpapers for today.`,
      resetTime: usage.resetAt,
    }
  }
  return {
    allowed: false,
    code,
    usage,
    message: 'The generator has reached its limit for everyone today. Please try again tomorrow.',
    resetTime: now + DAY,
  }
}
