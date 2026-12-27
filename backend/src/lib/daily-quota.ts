type DailyQuotaOptions = {
  appLimit: number
  clientLimit: number
  now?: () => number
}

/** Whose limit is spent: one client's, or the whole app's. */
type QuotaScope = 'client' | 'app'

type ConsumeResult =
  { ok: true } | { ok: false; scope: QuotaScope; retryAfterSec: number }

type DailyQuota = {
  tryConsume: (clientKey: string) => ConsumeResult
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
 * Daily limits on outgoing calls: `appLimit` for the whole app and
 * `clientLimit` for each client, both reset at UTC midnight. Create one per
 * app and share it across routes. Call `tryConsume(clientKey)` right before
 * each upstream call (never for cache hits): it reserves the call, or returns
 * `ok: false` with the `scope` of the spent limit and `retryAfterSec` until the
 * reset, for `Retry-After`. A refused call counts against neither limit. `now`
 * is injectable for tests.
 */
function createDailyQuota({
  appLimit,
  clientLimit,
  now = Date.now,
}: DailyQuotaOptions): DailyQuota {
  let count = 0
  let windowEnd = 0
  const countByClient = new Map<string, number>()

  return {
    tryConsume(clientKey: string): ConsumeResult {
      const timestamp = now()

      if (timestamp >= windowEnd) {
        count = 0
        countByClient.clear()
        windowEnd = nextUtcMidnightAt(timestamp)
      }

      const clientCount = countByClient.get(clientKey) ?? 0
      const retryAfterSec = Math.ceil((windowEnd - timestamp) / 1000)

      if (clientCount >= clientLimit)
        return { ok: false, scope: 'client', retryAfterSec }

      if (count >= appLimit) return { ok: false, scope: 'app', retryAfterSec }

      // Only allowed calls are recorded, so the map never outgrows `appLimit`
      countByClient.set(clientKey, clientCount + 1)
      count++
      return { ok: true }
    },
  }
}

export { createDailyQuota, type DailyQuota, type QuotaScope }
