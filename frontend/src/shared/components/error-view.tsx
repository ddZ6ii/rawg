import { Bot, RefreshCcw } from 'lucide-react'

import { cn } from '@/shared/lib'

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
 * Full-page error view: renders the page's `<main>` landmark, so render it
 * only where no other `<main>` is mounted. Shows the error message in
 * development only.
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
    <main
      className={cn(
        'grid place-content-center justify-items-center gap-6 p-4 text-center',
        className,
      )}
    >
      <Bot aria-hidden className="text-muted-foreground size-24 lg:size-40" />
      <span className="font-heading text-6xl font-semibold lg:text-8xl">
        Oops!
      </span>
      <h1 className="text-xl font-semibold lg:text-2xl">
        Something went wrong
      </h1>
      <p className="text-muted-foreground max-w-prose">
        Please try again. If this keeps happening, let us know.
      </p>

      {import.meta.env.DEV && (
        <pre className="text-destructive w-full min-w-0 text-sm wrap-anywhere whitespace-pre-line">
          {devMessage}
        </pre>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={onRetry}>
          <RefreshCcw aria-hidden />
          <span>{retryLabel}</span>
        </Button>
        {actions}
      </div>
    </main>
  )
}
