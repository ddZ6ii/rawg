import { useCallback, useMemo, useSyncExternalStore } from 'react'

const mq = (breakpoint: number) =>
  `screen and (max-width: ${String(breakpoint - 1)}px)`

/**
 * Returns whether the viewport is narrower than the given breakpoint.
 * Subscribes to media query changes and re-renders on resize.
 *
 * @param breakpoint - Max viewport width (px) before considered mobile. Defaults to 1024.
 * @returns `true` when the viewport width is below the breakpoint.
 */
export function useIsMobile(breakpoint = 1024) {
  const mql = useMemo(() => window.matchMedia(mq(breakpoint)), [breakpoint])

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      mql.addEventListener('change', onStoreChange)
      return () => {
        mql.removeEventListener('change', onStoreChange)
      }
    },
    [mql],
  )

  const getSnapshot = useCallback(() => mql.matches, [mql])

  return useSyncExternalStore(subscribe, getSnapshot)
}
