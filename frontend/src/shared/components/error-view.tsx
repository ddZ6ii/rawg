import { Bot, RefreshCcw } from 'lucide-react'

import { PageMessage } from './page-message'
import { Button } from './ui'

type ErrorViewProps = {
  error: unknown
  onRetry: () => void | Promise<void>
  retryLabel?: string
  /**
   * Extra actions shown after the retry button, e.g. a link home. The root
   * fallback renders outside the router, so nothing passed there may need
   * router context.
   */
  actions?: React.ReactNode
  className?: string
}

/**
 * Full-page error view with a retry button. Renders the page's `<main>`
 * landmark (see `PageMessage`). Shows the error message in development only.
 */
export function ErrorView({
  error,
  onRetry,
  retryLabel = 'Retry',
  actions,
  className,
}: ErrorViewProps) {
  // The raw message, not `getErrorMessage`: that one hides it for plain errors
  const devMessage = error instanceof Error ? error.message : String(error)

  return (
    <PageMessage
      icon={Bot}
      title="Oops!"
      heading="Something went wrong"
      description="If this keeps happening, let us know."
      className={className}
      actions={
        <>
          <Button type="button" onClick={onRetry}>
            <RefreshCcw aria-hidden />
            <span>{retryLabel}</span>
          </Button>
          {actions}
        </>
      }
    >
      {import.meta.env.DEV && (
        <pre className="text-destructive w-full min-w-0 text-sm wrap-anywhere whitespace-pre-line">
          {devMessage}
        </pre>
      )}
    </PageMessage>
  )
}
