import { cn } from '@/shared/lib'
import { isRetryableError } from '@/shared/utilities'

import { ErrorIcon } from './error-icon'

/**
 * One-line error for a small widget: "Couldn’t load {resource}." with a Retry
 * button when retrying can help. Takes the error boundary's `error` and
 * `resetErrorBoundary` (as `onRetry`).
 */
export function InlineError({
  error,
  resource,
  onRetry,
  className,
}: {
  error: unknown
  /** What failed to load, plural and lowercase: "genres". */
  resource: string
  onRetry: () => void
  className?: string
}) {
  return (
    <p
      role="alert"
      className={cn(
        'text-muted-foreground flex items-center gap-2 text-sm',
        className,
      )}
    >
      <ErrorIcon error={error} className="size-4 shrink-0" />
      <span>
        Couldn’t load {resource}.{' '}
        {isRetryableError(error) && (
          <button
            type="button"
            className="text-foreground focus-visible:ring-ring/50 rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-[3px]"
            onClick={onRetry}
          >
            Retry
          </button>
        )}
      </span>
    </p>
  )
}
