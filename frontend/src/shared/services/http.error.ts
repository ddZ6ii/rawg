import type { AxiosError } from 'axios'
import * as z from 'zod/mini'

const RetryAfterSecSchema = z.pipe(
  z.string().check(z.regex(/^\d+$/)),
  z.transform((value) => Number(value)),
)

function parseRetryAt(retryAfter: unknown): number | undefined {
  const parsed = RetryAfterSecSchema.safeParse(retryAfter)
  if (!parsed.success) return undefined
  return Date.now() + parsed.data * 1_000
}

export class HttpError extends Error {
  status?: number
  /** When retrying can succeed, in epoch ms. Set only from a `Retry-After` in seconds. */
  readonly retryAt?: number

  constructor(error: AxiosError) {
    super(error.message)
    this.name = 'HttpError'
    this.status = error.response?.status
    this.cause = error
    this.retryAt = parseRetryAt(error.response?.headers['retry-after'])
  }
}
