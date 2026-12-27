import { HttpError, ValidationError } from '@/shared/services'

/**
 * What failed, as the user sees it: the connection (`network`), our side
 * (`server`), the request itself (`client`), or something else (`unknown`).
 * Picks the icon and decides whether retrying can help.
 */
type ErrorKind = 'network' | 'server' | 'client' | 'unknown'

/** Classifies an error thrown by a request (see `ErrorKind`). */
function getErrorKind(error: unknown): ErrorKind {
  // An unexpected response shape is a server-side problem, not the user's
  if (error instanceof ValidationError) return 'server'

  if (error instanceof HttpError) {
    // No response at all: offline, DNS failure or timeout
    if (error.status === undefined) return 'network'
    if (error.status >= 500) return 'server'
    return 'client'
  }

  return 'unknown'
}

/** Whether sending the same request again can succeed. */
function isRetryableError(error: unknown): boolean {
  // Same response shape on retry: retrying can't fix it
  if (error instanceof ValidationError) return false

  const kind = getErrorKind(error)
  return kind === 'network' || kind === 'server'
}

/** Whether TanStack Query should retry a failed query on its own. */
function shouldAutoRetry(error: unknown): boolean {
  // Retry-After means "not before then"; a 504 already waited 10 s upstream
  if (
    error instanceof HttpError &&
    (error.retryAt !== undefined || error.status === 504)
  )
    return false
  return isRetryableError(error)
}

/** A reset time within the next 24 h, as "today/tomorrow after HH:MM" in local time. */
function formatResetTime(timestamp: number): string {
  const date = new Date(timestamp)
  const day =
    date.toDateString() === new Date().toDateString() ? 'today' : 'tomorrow'
  const time = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
  return `${day} after ${time}`
}

/** One sentence telling the user why the request failed. */
function getErrorMessage(error: unknown): string {
  if (error instanceof ValidationError)
    return 'Something went wrong on our end. Please try again later.'

  if (error instanceof HttpError) {
    if (error.status === undefined)
      return 'Can’t reach the server. Check your connection.'

    if (error.status === 404)
      return 'We couldn’t find what you were looking for.'

    if (error.isDailyLimit && error.retryAt !== undefined)
      return `Daily limit reached. New searches will be available ${formatResetTime(error.retryAt)}.`

    // Without a known wait there is no Retry button, so don't suggest a short one
    if (error.status === 429)
      return error.retryAt === undefined
        ? 'Too many requests. Please try again later.'
        : 'Too many requests. Please wait a moment and try again.'

    if (error.status >= 500)
      return 'The server is having issues. Please try again shortly.'

    return 'Something went wrong with that request.'
  }

  return 'An unexpected error occurred.'
}

type TryAgain =
  { kind: 'now' } | { kind: 'after'; retryAt: number } | { kind: 'never' }

/** Whether the user can retry from a Retry button, and from when. */
function getTryAgain(error: unknown): TryAgain {
  if (error instanceof HttpError && error.retryAt !== undefined)
    // The per-minute 429 clears in seconds; a daily limit lasts until UTC midnight
    return error.status === 429 && !error.isDailyLimit
      ? { kind: 'after', retryAt: error.retryAt }
      : { kind: 'never' }
  return isRetryableError(error) ? { kind: 'now' } : { kind: 'never' }
}

export {
  type ErrorKind,
  getErrorKind,
  getErrorMessage,
  getTryAgain,
  shouldAutoRetry,
}
