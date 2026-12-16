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
} from '@/shared'
import { getErrorMessage, isRetryableError } from '@/shared/utilities'

/**
 * The games results slot when the games request fails: what failed, why, and
 * the ways out. "Try again" shows only when retrying can help; "Clear search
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
        {isRetryableError(error) && (
          <Button onClick={onRetry}>
            <RefreshCcw aria-hidden />
            Try again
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
