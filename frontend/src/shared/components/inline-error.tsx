import { RefreshCcw } from 'lucide-react'

import { useTryAgain } from '@/shared/hooks'
import { cn } from '@/shared/lib'

import { CountdownButton } from './countdown-button'
import { ErrorIcon } from './error-icon'
import { Alert, AlertTitle } from './ui'

/**
 * Compact warning alert for a small widget: "Couldn’t load {resource}." with a
 * Retry button when retrying can help, beside the message when there's room,
 * below it otherwise. Takes the error boundary's `error` and
 * `resetErrorBoundary` (as `onRetry`).
 */
export function InlineError({
  error,
  resource,
  onRetry,
  className,
  retryStyle = 'button',
}: {
  error: unknown
  /** What failed to load, plural and lowercase: "genres". */
  resource: string
  onRetry: () => void
  className?: string
  /** `link` for tight spaces such as the genres sidebar. */
  retryStyle?: 'button' | 'link'
}) {
  const { isShown: canRetry, secondsLeft } = useTryAgain(error)

  const isLinkVariant = retryStyle === 'link'

  return (
    <Alert variant="warning" className={cn('@container/alert', className)}>
      <ErrorIcon error={error} className="size-4 shrink-0" />

      <div className="col-start-2 grid items-center gap-2 @sm/alert:grid-cols-[1fr_auto]">
        <AlertTitle className="col-start-1 line-clamp-none">
          Couldn’t load {resource}.
        </AlertTitle>
        {canRetry && (
          <CountdownButton
            secondsLeft={secondsLeft}
            size="xs"
            variant={isLinkVariant ? 'link' : 'default'}
            onClick={onRetry}
            className={cn(
              'justify-self-start',
              isLinkVariant && '-ml-2 underline underline-offset-4',
            )}
          >
            {!isLinkVariant && <RefreshCcw aria-hidden />}
            Retry
          </CountdownButton>
        )}
      </div>
    </Alert>
  )
}
