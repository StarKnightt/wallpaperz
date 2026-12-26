// The AI generator is free with an account. Limits shared by the UI and the server.

export const FREE_PER_DAY = 5

export type LimitCode = 'FREE_LIMIT' | 'GLOBAL_LIMIT'

/** Shape returned by /api/me/ai-usage and embedded in /api/ai-generate responses. */
export interface AiUsage {
  used: number
  limit: number
  remaining: number
  resetAt: number | null
}
