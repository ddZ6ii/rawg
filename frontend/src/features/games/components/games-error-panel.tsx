import { RefreshCcw, X } from 'lucide-react'

import {
  Button,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  ErrorIcon,
  useTryAgain,
} from '@/shared'
import { getErrorMessage } from '@/shared/utilities'

/**
 * The games results slot when the games request fails: what failed, why, and
 * the ways out. "Retry" shows only when retrying can help; "Clear search
 * and filters" only when `onClearFiltersAndSearch` is given.
 */
export function GamesErrorPanel({
  error,
  onRetry,
  onClearFiltersAndSearch,
}: {
  error: unknown
  onRetry: () => void
  onClearFiltersAndSearch?: () => void
}) {
  const { isShown: canRetry, secondsLeft } = useTryAgain(error)

  const hasToWait = secondsLeft > 0
  // The raw message, not `getErrorMessage`: that one hides it for plain errors
  const devMessage = error instanceof Error ? error.message : String(error)

  return (
    <Empty className="min-h-96 border">
      <EmptyMedia variant="icon">
        <ErrorIcon error={error} />
      </EmptyMedia>
      <EmptyHeader role="alert">
        <EmptyTitle>
          <h2>Couldn&rsquo;t load games</h2>
        </EmptyTitle>
        <EmptyDescription>{getErrorMessage(error)}</EmptyDescription>
      </EmptyHeader>
      {/* Outside the alert region, so screen readers announce only the reason */}
      {import.meta.env.DEV && (
        <pre className="text-destructive w-full min-w-0 text-sm wrap-anywhere whitespace-pre-line">
          {devMessage}
        </pre>
      )}
      <EmptyContent className="flex-row flex-wrap justify-center gap-2">
        {canRetry && (
          <Button
            aria-disabled={hasToWait}
            onClick={hasToWait ? undefined : onRetry}
            className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          >
            <RefreshCcw aria-hidden />
            Retry{' '}
            {hasToWait && (
              <span className="tabular-nums">({secondsLeft.toString()}s)</span>
            )}
          </Button>
        )}
        {onClearFiltersAndSearch && (
          <Button variant="outline" onClick={onClearFiltersAndSearch}>
            <X aria-hidden />
            Clear search and filters
          </Button>
        )}
      </EmptyContent>
    </Empty>
  )
}
