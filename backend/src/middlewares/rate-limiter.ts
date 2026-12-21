import { rateLimit } from 'express-rate-limit'

const ONE_MINUTE_MS = 60_000

/** Per-IP limiter: `limit` requests per minute, 429 + Retry-After past it. Create one per app; each has its own store. */
export function createRateLimiter({ limit }: { limit: number }) {
  return rateLimit({
    windowMs: ONE_MINUTE_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' },
  })
}
