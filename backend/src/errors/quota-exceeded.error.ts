/** Thrown when the daily RAWG call cap is spent; `errorHandler` answers 503 + Retry-After. */
export class QuotaExceededError extends Error {
  readonly retryAfterSec: number

  constructor(retryAfterSec: number, message = 'Daily RAWG call cap reached') {
    super(message)
    this.name = 'QuotaExceededError'
    this.retryAfterSec = retryAfterSec
  }
}
