/** Thrown when the daily RAWG call cap is spent; `errorHandler` answers 503 + Retry-After. */
export class QuotaExceededError extends Error {
  readonly retryAfterSec: number

  constructor(retryAfterSec: number) {
    super('Daily RAWG call cap reached')
    this.name = 'QuotaExceededError'
    this.retryAfterSec = retryAfterSec
  }
}
