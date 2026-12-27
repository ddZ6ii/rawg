import { useCallback, useSyncExternalStore } from 'react'

/**
 * Whole seconds from now until `timestamp` (epoch ms), rounded up so 0 means
 * it has passed; never negative.
 */
function secondsUntil(timestamp: number): number {
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1_000))
}

/**
 * Whole seconds left until `timestamp` (epoch ms), rounded up; 0 once it has
 * passed or when undefined. Ticks are aligned to `timestamp`, not to mount, so
 * they don't drift and 0 is reached on time.
 */
export function useSecondsUntil(timestamp = 0): number {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      let id: ReturnType<typeof setTimeout> | undefined

      const scheduleNextTick = () => {
        const msLeft = timestamp - Date.now()
        if (msLeft <= 0) return

        // Fire on the next whole second before `timestamp`; a whole number of seconds left gives 0, so wait a full second
        const nextTick = msLeft % 1_000 || 1_000

        id = setTimeout(() => {
          scheduleNextTick()
          onStoreChange()
        }, nextTick)
      }

      scheduleNextTick()
      return () => {
        clearTimeout(id)
      }
    },
    [timestamp],
  )

  const getSnapshot = useCallback(() => secondsUntil(timestamp), [timestamp])

  // The snapshot reads the clock, so it can change between two reads; it's a number, so React only re-renders
  return useSyncExternalStore(subscribe, getSnapshot)
}
