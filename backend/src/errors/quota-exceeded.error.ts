import type { QuotaScope } from '../lib/daily-quota.js'

/**
 * Thrown when a daily RAWG call limit is spent. `errorHandler` answers with
 * Retry-After: 429 for one client's limit, 503 for the app's.
 */
export class QuotaExceededError extends Error {
  readonly scope: QuotaScope
  readonly retryAfterSec: number

  constructor(scope: QuotaScope, retryAfterSec: number) {
    super(`Daily RAWG call limit reached (${scope})`)
    this.name = 'QuotaExceededError'
    this.scope = scope
    this.retryAfterSec = retryAfterSec
  }
}
