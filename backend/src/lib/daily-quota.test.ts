import { describe, expect, it } from 'vitest'

import { createDailyQuota } from './daily-quota.js'

const CLIENT_A = '203.0.113.1'
const CLIENT_B = '203.0.113.2'

/** A quota with no per-client limit, to test the app-wide one alone. */
function createAppQuota(options: { appLimit: number; now: () => number }) {
  return createDailyQuota({ ...options, clientLimit: Infinity })
}

describe('createDailyQuota', () => {
  it('allows `appLimit` calls, then refuses the next one', () => {
    const quota = createAppQuota({
      appLimit: 2,
      now: () => Date.UTC(2026, 0, 15, 12), // Jan 15, 12:00 UTC
    })
    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'app',
      retryAfterSec: 43_200, // 12h in seconds
    })
  })

  it('`retryAfterSec` is correct: at 23:59:30 UTC, expect 30', () => {
    const quota = createAppQuota({
      appLimit: 0,
      now: () => Date.UTC(2026, 0, 15, 23, 59, 30), // Jan 15, 23:59:30 UTC
    })
    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'app',
      retryAfterSec: 30,
    })
  })

  it('23:59:59.500 gives 1, not 0', () => {
    const quota = createAppQuota({
      appLimit: 0,
      now: () => Date.UTC(2026, 0, 15, 23, 59, 59, 500), // Jan 15, 23:59:59.500 UTC
    })
    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'app',
      retryAfterSec: 1,
    })
  })

  it('resets at exactly UTC midnight', () => {
    let timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const quota = createAppQuota({
      appLimit: 1,
      now: () => timestamp,
    })

    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'app',
      retryAfterSec: 30,
    })

    timestamp = Date.UTC(2026, 0, 16) // Jan 16, 00:00 UTC

    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
  })

  it('does not reset at 23:59:59.999', () => {
    let timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const quota = createAppQuota({
      appLimit: 1,
      now: () => timestamp,
    })

    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })

    timestamp = Date.UTC(2026, 0, 15, 23, 59, 59, 999) // Jan 15, 23:59:59.999 UTC

    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'app',
      retryAfterSec: 1,
    })
  })

  it('month boundary: Jan 31 23:00, then Feb 1 00:00, resets', () => {
    let timestamp = Date.UTC(2026, 0, 31, 23) // Jan 31, 23:00 UTC
    const quota = createAppQuota({
      appLimit: 1,
      now: () => timestamp,
    })

    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'app',
      retryAfterSec: 3_600,
    })

    timestamp = Date.UTC(2026, 1, 1) // Feb 1, 00:00 UTC

    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
  })

  it('gives a full new limit after midnight', () => {
    let timestamp = Date.UTC(2026, 0, 15, 23)
    const quota = createAppQuota({
      appLimit: 2,
      now: () => timestamp,
    })

    quota.tryConsume(CLIENT_A)
    quota.tryConsume(CLIENT_A)
    timestamp = Date.UTC(2026, 0, 16)

    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'app',
      retryAfterSec: 86_400,
    })
  })
})

describe('createDailyQuota per client', () => {
  it('refuses a client past its own limit and still serves the others', () => {
    const quota = createDailyQuota({
      appLimit: 10,
      clientLimit: 1,
      now: () => Date.UTC(2026, 0, 15, 12), // Jan 15, 12:00 UTC
    })
    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toEqual({
      ok: false,
      scope: 'client',
      retryAfterSec: 12 * 60 * 60, // 12h in seconds
    })
    expect(quota.tryConsume(CLIENT_B)).toEqual({ ok: true })
  })

  it('does not count a call refused for one client against the app limit', () => {
    const quota = createDailyQuota({
      appLimit: 2,
      clientLimit: 1,
      now: () => Date.UTC(2026, 0, 15, 12), // Jan 15, 12:00 UTC
    })
    quota.tryConsume(CLIENT_A)
    quota.tryConsume(CLIENT_A)
    quota.tryConsume(CLIENT_A)
    expect(quota.tryConsume(CLIENT_B)).toEqual({ ok: true })
  })

  it('does not count a call refused by the app limit against the client', () => {
    const quota = createDailyQuota({
      appLimit: 1,
      clientLimit: 1,
      now: () => Date.UTC(2026, 0, 15, 12), // Jan 15, 12:00 UTC
    })
    quota.tryConsume(CLIENT_A)
    expect(quota.tryConsume(CLIENT_B)).toMatchObject({ scope: 'app' })
    // Had the first refusal been counted, B's own limit would refuse this one
    expect(quota.tryConsume(CLIENT_B)).toMatchObject({ scope: 'app' })
  })

  it('gives each client a full new limit at UTC midnight', () => {
    let timestamp = Date.UTC(2026, 0, 15, 23, 59, 30) // Jan 15, 23:59:30 UTC
    const quota = createDailyQuota({
      appLimit: 10,
      clientLimit: 1,
      now: () => timestamp,
    })

    quota.tryConsume(CLIENT_A)
    expect(quota.tryConsume(CLIENT_A)).toMatchObject({ ok: false })

    timestamp = Date.UTC(2026, 0, 16) // Jan 16, 00:00 UTC

    expect(quota.tryConsume(CLIENT_A)).toEqual({ ok: true })
    expect(quota.tryConsume(CLIENT_A)).toMatchObject({ ok: false })
  })
})
