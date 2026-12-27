import { getTryAgain } from '@/shared/utilities'

import { useSecondsUntil } from './use-seconds-until'

/** How a retry button for `error` behaves: shown or not, and seconds left before it works. */
export function useTryAgain(error: unknown): {
  isShown: boolean
  secondsLeft: number
} {
  const retry = getTryAgain(error)

  const secondsLeft = useSecondsUntil(
    retry.kind === 'after' ? retry.retryAt : undefined,
  )

  return {
    isShown: retry.kind !== 'never',
    secondsLeft,
  }
}
