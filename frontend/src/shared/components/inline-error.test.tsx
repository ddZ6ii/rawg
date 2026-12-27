import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { advanceTimers, createHttpError } from '@/tests/utilities'

import { InlineError } from './inline-error'

function createInlineError(error: unknown, resource: string) {
  const retry = vi.fn()
  const view = render(
    <InlineError error={error} resource={resource} onRetry={retry} />,
  )
  return { ...view, retry }
}

describe('InlineError', () => {
  const NOW = Date.UTC(2026, 11, 25, 12) // Dec 25, 12:00 UTC

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('announces which resource failed to load', () => {
    createInlineError(createHttpError(500), 'genres')
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load genres.')
  })

  it('retries when the error is retryable', () => {
    const { retry } = createInlineError(createHttpError(500), 'platforms')

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(retry).toHaveBeenCalledOnce()
  })

  it('offers no retry when retrying cannot help', () => {
    createInlineError(createHttpError(400), 'genres')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows a retry button with a 30s delay on a 429 with Retry-After', () => {
    const { retry } = createInlineError(
      createHttpError(429, { retryAfter: '30' }),
      'genres',
    )

    expect(
      screen.getByRole('button', { name: 'Retry (30s)' }),
    ).toBeInTheDocument()

    advanceTimers(5_000)

    let retryBtn = screen.getByRole('button', { name: 'Retry (25s)' })

    expect(retryBtn).toBeInTheDocument()
    fireEvent.click(retryBtn)
    expect(retry).not.toHaveBeenCalled()

    advanceTimers(25_000)

    retryBtn = screen.getByRole('button', { name: 'Retry' })
    expect(retryBtn).toBeInTheDocument()
    fireEvent.click(retryBtn)
    expect(retry).toHaveBeenCalledOnce()
  })

  it('does not show a retry button for a 503 with Retry-After (cap limit)', () => {
    createInlineError(createHttpError(503, { retryAfter: '43200' }), 'genres')
    expect(
      screen.queryByRole('button', { name: /retry/i }),
    ).not.toBeInTheDocument()
  })
})
