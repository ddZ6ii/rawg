import { type ErrorComponentProps, useRouter } from '@tanstack/react-router'

import { ButtonLink, ErrorView } from '@/shared'

/**
 * The router's `defaultErrorComponent`. Renders in place of the failed route,
 * below the header. Retry is soft: it reloads the route's data without
 * reloading the page.
 */
export function DefaultErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter()

  return (
    <ErrorView
      error={error}
      className="grow"
      onRetry={async () => {
        // Re-runs `beforeLoad` and the loaders. The new match also resets the
        // boundary; `reset` still covers a render error on an unchanged match
        await router.invalidate()
        reset()
      }}
      actions={
        // Escape hatch when retry keeps failing, e.g. on a bad search param.
        // No `replace`: the error may be transient, so Back stays useful
        <ButtonLink to="/" variant="secondary">
          Back to games
        </ButtonLink>
      }
    />
  )
}
