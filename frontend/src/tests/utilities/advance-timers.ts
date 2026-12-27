import { act } from '@testing-library/react'
import { vi } from 'vitest'

/**
 * Moves the fake clock by `ms`, fires the timers due, and flushes the React
 * updates they cause. Use it when only timers are involved, such as a debounce
 * or a countdown. It doesn't wait for promises: for a fetch, query or Suspense,
 * use `advanceAsyncTimers`. Needs `vi.useFakeTimers()`.
 */
function advanceTimers(ms = 0) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

/**
 * Like `advanceTimers`, but also lets promises settle, so mocked data can
 * arrive and render. Call it without `ms` after a render or click that starts
 * a query: it flushes pending work without moving the clock. Always `await` it,
 * or the test carries on before the update. Needs `vi.useFakeTimers()`.
 */
async function advanceAsyncTimers(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

export { advanceAsyncTimers, advanceTimers }
