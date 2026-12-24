import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createHttpError } from '@/tests/utilities'

describe('HttpError', () => {
  const NOW = Date.UTC(2026, 11, 24, 12)

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('sets retryAt to now plus the Retry-After seconds', () => {
    const httpError = createHttpError(503, { retryAfter: '30' })
    expect(httpError.retryAt).toBe(NOW + 30_000)
    expect(httpError.status).toBe(503)
  })

  it('leaves retryAt undefined when Retry-After is absent (e.g. a RAWG 503)', () => {
    const httpError = createHttpError(503)
    expect(httpError.retryAt).toBeUndefined()
  })

  it('sets retryAt to now when Retry-After is 0', () => {
    const httpError = createHttpError(503, { retryAfter: '0' })
    expect(httpError.retryAt).toBe(NOW)
  })

  it.each([
    ['empty string', ''],
    ['text', 'abc'],
    ['negative number', '-5'],
    ['decimal number', '1.5'],
    ['HTTP-date', 'Wed, 21 Oct 2026 07:28:00 GMT'],
  ])('leaves retryAt undefined when Retry-After is %s', (_, retryAfter) => {
    const httpError = createHttpError(503, {
      retryAfter,
    })
    expect(httpError.retryAt).toBeUndefined()
  })

  it('leaves retryAt undefined on a network error (no response)', () => {
    const httpError = createHttpError()
    expect(httpError.retryAt).toBeUndefined()
  })
})
