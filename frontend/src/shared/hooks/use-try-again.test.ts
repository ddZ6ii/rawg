import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createHttpError, createValidationError } from '@/tests/utilities'

import { useTryAgain } from './use-try-again'

describe('useTryAgain', () => {
  const NOW = Date.UTC(2026, 11, 25, 12) // Dec 25, 12:00 UTC

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the button with no wait when the error can be retried now (network error)', () => {
    const { result } = renderHook(() => useTryAgain(createHttpError()))
    expect(result.current.isShown).toBe(true)
    expect(result.current.secondsLeft).toBe(0)
  })

  it('hides the button when a 503 has a retry-after (daily cap)', () => {
    const { result } = renderHook(() =>
      useTryAgain(createHttpError(503, { retryAfter: '3600' })),
    )
    expect(result.current.isShown).toBe(false)
    expect(result.current.secondsLeft).toBe(0)
  })

  it('shows the button with the seconds left when a 429 has a retry-after', () => {
    const { result } = renderHook(() =>
      useTryAgain(createHttpError(429, { retryAfter: '30' })),
    )
    expect(result.current.isShown).toBe(true)
    expect(result.current.secondsLeft).toBe(30)
  })

  it('hides the button when a 429 has no retry-after', () => {
    const { result } = renderHook(() => useTryAgain(createHttpError(429)))
    expect(result.current.isShown).toBe(false)
    expect(result.current.secondsLeft).toBe(0)
  })

  it('hides the button for a validation error', () => {
    const { result } = renderHook(() => useTryAgain(createValidationError()))
    expect(result.current.isShown).toBe(false)
    expect(result.current.secondsLeft).toBe(0)
  })
})
