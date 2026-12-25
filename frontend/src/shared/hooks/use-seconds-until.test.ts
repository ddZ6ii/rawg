import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useSecondsUntil } from './use-seconds-until'

describe('useSecondsUntil', () => {
  const NOW = Date.UTC(2026, 11, 25, 12) // Dec 25, 12:00 UTC

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns 0 and no timer started when given undefined', () => {
    const { result } = renderHook(() => useSecondsUntil())
    expect(result.current).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('returns 0 and no timer started when given a time in the past', () => {
    const { result } = renderHook(() => useSecondsUntil(NOW - 1))
    expect(result.current).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('counts down from 30s down to 0', () => {
    const { result } = renderHook(() => useSecondsUntil(NOW + 30_000))
    expect(result.current).toBe(30)
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(result.current).toBe(29)
    act(() => {
      vi.advanceTimersByTime(29_000)
    })
    expect(result.current).toBe(0)
  })

  it('removes the timer when it stops at 0', () => {
    const { result } = renderHook(() => useSecondsUntil(NOW + 1_000))
    expect(result.current).toBe(1)
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(result.current).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reaches 0 at the deadline, not at the next whole second after mount', () => {
    const { result } = renderHook(() => useSecondsUntil(NOW + 1_500))
    expect(result.current).toBe(2)
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(result.current).toBe(1)
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(result.current).toBe(0)
  })

  it('returns the new value at once when rerendered with a new timestamp', () => {
    const { result, rerender } = renderHook(
      (timestamp: number) => useSecondsUntil(timestamp),
      { initialProps: NOW + 1_000 },
    )
    expect(result.current).toBe(1)

    rerender(NOW + 3_000)

    expect(result.current).toBe(3)
    expect(vi.getTimerCount()).toBe(1)
  })

  it('removes the timer when unmounted mid-countdown', () => {
    const { result, unmount } = renderHook(() => useSecondsUntil(NOW + 500))
    expect(result.current).toBe(1)
    expect(vi.getTimerCount()).toBe(1)

    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(result.current).toBe(1)

    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
