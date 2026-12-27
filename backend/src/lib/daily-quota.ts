type DailyQuotaOptions = {
  limit: number
  now?: () => number
}

type ConsumeResult = { ok: true } | { ok: false; retryAfterSec: number }

type DailyQuota = {
  tryConsume: () => ConsumeResult
}

/** The next UTC midnight after `timestamp`, as epoch ms. */
function nextUtcMidnightAt(timestamp: number): number {
  const date = new Date(timestamp)
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
  )
}

/**
 * Daily cap on outgoing calls: `limit` per UTC day, reset at UTC midnight.
 * Create one per app and share it across routes. Call `tryConsume()` right
 * before each upstream call (never for cache hits): it reserves the call, or
 * returns `ok: false` with `retryAfterSec` until the reset, for `Retry-After`.
 * `now` is injectable for tests.
 */
function createDailyQuota({
  limit,
  now = Date.now,
}: DailyQuotaOptions): DailyQuota {
  let count = 0
  let windowEnd = 0

  return {
    tryConsume() {
      const timestamp = now()

      if (timestamp >= windowEnd) {
        count = 0
        windowEnd = nextUtcMidnightAt(timestamp)
      }

      if (count >= limit) {
        return {
          ok: false,
          retryAfterSec: Math.ceil((windowEnd - timestamp) / 1000),
        }
      }

      count++
      return { ok: true }
    },
  }
}

export { createDailyQuota, type DailyQuota }
