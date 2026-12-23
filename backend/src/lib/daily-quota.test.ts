import { describe, expect, it } from 'vitest'

import { createDailyQuota } from './daily-quota.js'

describe('createDailyQuota', () => {
  it('allows `limit` calls, then refuses the next one', () => {
    const timestamp = Date.UTC(2026, 0, 15, 12) // Jan 15, 12:00 UTC
    const quota = createDailyQuota({ limit: 2, now: () => timestamp })

    expect(quota.tryConsume()).toEqual({ ok: true })
    expect(quota.tryConsume()).toEqual({ ok: true })
    expect(quota.tryConsume()).toEqual({
      ok: false,
      retryAfterSec: 43_200, // 12h in seconds
    })
  })

  it('`retryAfterSec` is correct: at 23:59:30 UTC, expect 30', () => {
    const timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const quota = createDailyQuota({ limit: 0, now: () => timestamp })

    expect(quota.tryConsume()).toEqual({
      ok: false,
      retryAfterSec: 30,
    })
  })

  it('23:59:59.500 gives 1, not 0', () => {
    const timestamp = Date.UTC(2026, 0, 15, 23, 59, 59, 500) // Jan 15, 23:59:59.500 UTC
    const quota = createDailyQuota({ limit: 0, now: () => timestamp })

    expect(quota.tryConsume()).toEqual({
      ok: false,
      retryAfterSec: 1,
    })
  })

  it('resets at exactly UTC midnight', () => {
    let timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const quota = createDailyQuota({ limit: 1, now: () => timestamp })

    expect(quota.tryConsume()).toEqual({ ok: true })
    expect(quota.tryConsume()).toEqual({ ok: false, retryAfterSec: 30 })

    timestamp = Date.UTC(2026, 0, 16) // Jan 16, 00:00 UTC

    expect(quota.tryConsume()).toEqual({ ok: true })
  })

  it('does not reset at 23:59:59.999', () => {
    let timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const quota = createDailyQuota({ limit: 1, now: () => timestamp })

    expect(quota.tryConsume()).toEqual({ ok: true })

    timestamp = Date.UTC(2026, 0, 15, 23, 59, 59, 999) // Jan 15, 23:59:59.999 UTC

    expect(quota.tryConsume()).toEqual({ ok: false, retryAfterSec: 1 })
  })

  it('month boundary: Jan 31 23:00, then Feb 1 00:00, resets', () => {
    let timestamp = Date.UTC(2026, 0, 31, 23) // Jan 31, 23:00 UTC
    const quota = createDailyQuota({ limit: 1, now: () => timestamp })

    expect(quota.tryConsume()).toEqual({ ok: true })
    expect(quota.tryConsume()).toEqual({ ok: false, retryAfterSec: 3_600 })

    timestamp = Date.UTC(2026, 1, 1) // Feb 1, 00:00 UTC

    expect(quota.tryConsume()).toEqual({ ok: true })
  })

  it('gives a full new limit after midnight', () => {
    let timestamp = Date.UTC(2026, 0, 15, 23)
    const quota = createDailyQuota({ limit: 2, now: () => timestamp })

    quota.tryConsume()
    quota.tryConsume()
    timestamp = Date.UTC(2026, 0, 16)

    expect(quota.tryConsume()).toEqual({ ok: true })
    expect(quota.tryConsume()).toEqual({ ok: true })
    expect(quota.tryConsume()).toEqual({ ok: false, retryAfterSec: 86_400 })
  })
})
