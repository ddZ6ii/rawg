import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  return onlineManager.subscribe(onChange)
}

function getSnapshot() {
  return onlineManager.isOnline()
}

/**
 * Whether TanStack Query considers the browser online (browser `online` and
 * `offline` events). Offline, queries pause instead of failing. A connection
 * with no internet still reads as online.
 */
export function useIsOnline() {
  return useSyncExternalStore(subscribe, getSnapshot)
}
