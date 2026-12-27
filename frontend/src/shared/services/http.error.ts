import type { AxiosError } from 'axios'
import * as z from 'zod/mini'

// The per-minute limit never asks for a longer wait: past it, a 429 is daily
const MAX_SHORT_WAIT_MS = 60_000

const RetryAfterSecSchema = z.pipe(
  z.string().check(z.regex(/^\d+$/)),
  z.transform((value) => Number(value)),
)

function parseRetryAfterMs(retryAfter: unknown): number | undefined {
  const parsed = RetryAfterSecSchema.safeParse(retryAfter)
  if (!parsed.success) return undefined
  return parsed.data * 1_000
}

export class HttpError extends Error {
  status?: number
  /** When retrying can succeed, in epoch ms. Set only from a `Retry-After` in seconds. */
  readonly retryAt?: number
  /** Whether a daily limit is spent (the app's or this client's): `retryAt` is then the reset time. */
  readonly isDailyLimit: boolean

  constructor(error: AxiosError) {
    super(error.message)
    this.name = 'HttpError'
    this.status = error.response?.status
    this.cause = error

    const waitMs = parseRetryAfterMs(error.response?.headers['retry-after'])
    this.retryAt = waitMs === undefined ? undefined : Date.now() + waitMs
    // Decided once, on arrival: the time left shrinks while the error is cached
    this.isDailyLimit =
      waitMs !== undefined &&
      (this.status === 503 ||
        (this.status === 429 && waitMs > MAX_SHORT_WAIT_MS))
  }
}
