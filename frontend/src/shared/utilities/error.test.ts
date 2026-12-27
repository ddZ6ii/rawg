import { describe, expect, it, vi } from 'vitest'

import { createHttpError, createValidationError } from '@/tests/utilities'

import {
  getErrorKind,
  getErrorMessage,
  getTryAgain,
  shouldAutoRetry,
} from './error'

describe('getErrorKind', () => {
  it('returns network for HttpError with no status (offline, DNS, timeout)', () => {
    expect(getErrorKind(createHttpError(undefined))).toBe('network')
  })

  it('returns server for HttpError with 5xx status', () => {
    expect(getErrorKind(createHttpError(500))).toBe('server')
    expect(getErrorKind(createHttpError(503))).toBe('server')
    expect(getErrorKind(createHttpError(504))).toBe('server')
  })

  it('returns server for ValidationError', () => {
    expect(getErrorKind(createValidationError())).toBe('server')
  })

  it('returns client for HttpError with 4xx status', () => {
    expect(getErrorKind(createHttpError(400))).toBe('client')
    expect(getErrorKind(createHttpError(404))).toBe('client')
  })

  it('returns unknown for other errors', () => {
    expect(getErrorKind(new Error('oops'))).toBe('unknown')
    expect(getErrorKind('oops')).toBe('unknown')
    expect(getErrorKind(undefined)).toBe('unknown')
  })
})

describe('test environment', () => {
  // Guards `env` in vite.config.ts: without it, local time assertions depend on the machine
  it('runs in the UTC time zone and en-US locale', () => {
    const { timeZone, locale } = Intl.DateTimeFormat().resolvedOptions()
    expect(timeZone).toBe('UTC')
    expect(locale).toBe('en-US')
  })
})

describe('getErrorMessage', () => {
  it('returns generic server message for ValidationError', () => {
    expect(getErrorMessage(createValidationError())).toBe(
      'Something went wrong on our end. Please try again later.',
    )
  })

  it('returns network message for HttpError with no status', () => {
    expect(getErrorMessage(createHttpError(undefined))).toBe(
      'Can’t reach the server. Check your connection.',
    )
  })

  it('returns not-found message for 404', () => {
    expect(getErrorMessage(createHttpError(404))).toBe(
      'We couldn’t find what you were looking for.',
    )
  })

  it('returns try-later message for 429 without Retry-After', () => {
    expect(getErrorMessage(createHttpError(429))).toBe(
      'Too many requests. Please try again later.',
    )
  })

  it('returns daily-limit message for 503 with Retry-After', () => {
    const NOW = Date.UTC(2026, 11, 24, 9) // Dec 24, 09:00 UTC
    const untilMidnight = String(15 * 60 * 60)

    try {
      vi.useFakeTimers({ now: NOW })
      expect(
        getErrorMessage(createHttpError(503, { retryAfter: untilMidnight })),
      ).toBe(
        'Daily limit reached. New searches will be available tomorrow after 12:00 AM.',
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('returns daily-limit message for 429 with a Retry-After over a minute', () => {
    const NOW = Date.UTC(2026, 11, 24, 9) // Dec 24, 09:00 UTC
    try {
      vi.useFakeTimers({ now: NOW })
      expect(
        getErrorMessage(
          createHttpError(429, { retryAfter: String(15 * 60 * 60) }),
        ),
      ).toBe(
        'Daily limit reached. New searches will be available tomorrow after 12:00 AM.',
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('returns rate-limit message for 429 with a Retry-After of a minute', () => {
    expect(getErrorMessage(createHttpError(429, { retryAfter: '60' }))).toBe(
      'Too many requests. Please wait a moment and try again.',
    )
  })

  it('says today when the reset falls on the same local day', () => {
    const NOW = Date.UTC(2026, 11, 24, 14) // 09:00 in New York
    try {
      // Node applies a new TZ at once, unlike the locale (see vite.config.ts)
      vi.stubEnv('TZ', 'America/New_York')
      vi.useFakeTimers({ now: NOW })
      expect(
        getErrorMessage(
          createHttpError(503, { retryAfter: String(10 * 3600) }),
        ),
      ).toBe(
        'Daily limit reached. New searches will be available today after 07:00 PM.',
      )
    } finally {
      vi.useRealTimers()
      vi.unstubAllEnvs()
    }
  })

  it('returns server-issues message for 503 without Retry-After', () => {
    expect(getErrorMessage(createHttpError(503))).toBe(
      'The server is having issues. Please try again shortly.',
    )
  })

  it('returns server-issues message for 5xx', () => {
    expect(getErrorMessage(createHttpError(500))).toBe(
      'The server is having issues. Please try again shortly.',
    )
    expect(getErrorMessage(createHttpError(504))).toBe(
      'The server is having issues. Please try again shortly.',
    )
  })

  it('returns generic request message for other statuses', () => {
    expect(getErrorMessage(createHttpError(400))).toBe(
      'Something went wrong with that request.',
    )
  })

  it('returns generic fallback for unknown errors', () => {
    expect(getErrorMessage(new Error('oops'))).toBe(
      'An unexpected error occurred.',
    )
    expect(getErrorMessage('oops')).toBe('An unexpected error occurred.')
  })
})

describe('shouldAutoRetry', () => {
  it('returns false for ValidationError', () => {
    expect(shouldAutoRetry(createValidationError())).toBe(false)
  })

  it('returns true for HttpError with no status', () => {
    expect(shouldAutoRetry(createHttpError())).toBe(true)
  })

  it.each([500, 502, 503])(
    'returns true for HttpError with %i status and no Retry-After',
    (status) => {
      expect(shouldAutoRetry(createHttpError(status))).toBe(true)
    },
  )

  it('returns false for HttpError with 504 status (timeout)', () => {
    expect(shouldAutoRetry(createHttpError(504))).toBe(false)
  })

  it('returns false for HttpError with 429 status and Retry-After (rate limit)', () => {
    expect(shouldAutoRetry(createHttpError(429, { retryAfter: '30' }))).toBe(
      false,
    )
  })

  it('returns false for HttpError with 503 status and Retry-After (daily cap)', () => {
    expect(shouldAutoRetry(createHttpError(503, { retryAfter: '30' }))).toBe(
      false,
    )
  })

  it('returns false for HttpError with 500 status and Retry-After', () => {
    expect(shouldAutoRetry(createHttpError(500, { retryAfter: '30' }))).toBe(
      false,
    )
  })

  it('returns true for HttpError with other 5xx status', () => {
    expect(shouldAutoRetry(createHttpError(501))).toBe(true)
  })

  it.each([404, 429])(
    'returns false for HttpError with %i status and no Retry-After',
    (status) => {
      expect(shouldAutoRetry(createHttpError(status))).toBe(false)
    },
  )

  it('returns false for unknown errors', () => {
    expect(shouldAutoRetry(new Error('unknown'))).toBe(false)
  })
})

describe('getTryAgain', () => {
  it('returns never for ValidationError', () => {
    expect(getTryAgain(createValidationError())).toStrictEqual({
      kind: 'never',
    })
  })

  it('returns now for HttpError with no status', () => {
    expect(getTryAgain(createHttpError())).toStrictEqual({
      kind: 'now',
    })
  })

  it.each([500, 502, 503])(
    'returns now for HttpError with %i status and no Retry-After',
    (status) => {
      expect(getTryAgain(createHttpError(status))).toStrictEqual({
        kind: 'now',
      })
    },
  )

  it('returns now for HttpError with 504 status (timeout)', () => {
    expect(getTryAgain(createHttpError(504))).toStrictEqual({ kind: 'now' })
  })

  it('returns after retryAt for HttpError with 429 status and Retry-After (rate limit)', () => {
    const NOW = Date.UTC(2026, 11, 24, 12) // Dec 24, 12:00 UTC
    try {
      vi.useFakeTimers({ now: NOW })

      expect(
        getTryAgain(createHttpError(429, { retryAfter: '30' })),
      ).toStrictEqual({ kind: 'after', retryAt: NOW + 30_000 })
    } finally {
      vi.useRealTimers()
    }
  })

  it('returns after retryAt for a 429 with a Retry-After of exactly a minute', () => {
    expect(
      getTryAgain(createHttpError(429, { retryAfter: '60' })),
    ).toMatchObject({ kind: 'after' })
  })

  it('returns never for a 429 with a Retry-After over a minute (daily limit)', () => {
    expect(
      getTryAgain(createHttpError(429, { retryAfter: '61' })),
    ).toStrictEqual({ kind: 'never' })
  })

  it('still returns never for a daily-limit 429 once less than a minute is left', () => {
    try {
      vi.useFakeTimers({ now: Date.UTC(2026, 11, 24, 23, 58) })
      const error = createHttpError(429, { retryAfter: '120' })
      vi.advanceTimersByTime(90_000)

      expect(getTryAgain(error)).toStrictEqual({ kind: 'never' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('returns never for HttpError with 503 status and Retry-After (daily cap)', () => {
    expect(
      getTryAgain(createHttpError(503, { retryAfter: '30' })),
    ).toStrictEqual({ kind: 'never' })
  })

  it('returns never for HttpError with 500 status and Retry-After', () => {
    expect(
      getTryAgain(createHttpError(500, { retryAfter: '30' })),
    ).toStrictEqual({ kind: 'never' })
  })

  it('returns now for HttpError with other 5xx status', () => {
    expect(getTryAgain(createHttpError(501))).toStrictEqual({ kind: 'now' })
  })

  it.each([404, 429])(
    'returns never for HttpError with %i status and no Retry-After',
    (status) => {
      expect(getTryAgain(createHttpError(status))).toStrictEqual({
        kind: 'never',
      })
    },
  )

  it('returns never for unknown errors', () => {
    expect(getTryAgain(new Error('unknown'))).toStrictEqual({
      kind: 'never',
    })
  })
})
