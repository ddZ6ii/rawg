import { useEffect, useEffectEvent } from 'react'

type IntersectOptions = {
  enabled: boolean
  onIntersect: () => void
  rootMargin?: string
}

/**
 * Calls `onIntersect` when the referenced element comes into the viewport,
 * grown by `rootMargin`. Each time `enabled` becomes true it observes afresh,
 * so it also calls if the element is already in range. The element must be
 * mounted by then: a later change of `ref.current` isn't noticed.
 */
export function useOnIntersect(
  ref: React.RefObject<Element | null>,
  { enabled, onIntersect, rootMargin }: IntersectOptions,
): void {
  const handleIntersect = useEffectEvent(onIntersect)

  useEffect(() => {
    const target = ref.current
    if (!target || !enabled) return

    const handleEntries = (entries: IntersectionObserverEntry[]) => {
      if (entries.at(-1)?.isIntersecting) handleIntersect()
    }
    const observer = new IntersectionObserver(handleEntries, { rootMargin })
    observer.observe(target)

    return () => {
      observer.disconnect()
    }
  }, [enabled, ref, rootMargin])
}
