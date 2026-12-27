import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { advanceTimers, createHttpError } from '@/tests/utilities'

import { GamesErrorPanel } from './games-error-panel'

function renderGamesErrorPanel(error: unknown) {
  const retry = vi.fn()
  const view = render(<GamesErrorPanel error={error} onRetry={retry} />)
  return { ...view, retry }
}

describe('GamesErrorPanel', () => {
  const NOW = Date.UTC(2026, 11, 25, 12) // Dec 25, 12:00 UTC

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows a retry button with a 30s delay on a 429 with Retry-After', () => {
    const { retry } = renderGamesErrorPanel(
      createHttpError(429, { retryAfter: '30' }),
    )

    let retryBtn = screen.getByRole('button', { name: 'Retry (30s)' })

    expect(retryBtn).toBeInTheDocument()
    expect(retryBtn).toHaveAttribute('aria-disabled', 'true')

    advanceTimers(5_000)

    retryBtn = screen.getByRole('button', { name: 'Retry (25s)' })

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
    renderGamesErrorPanel(createHttpError(503, { retryAfter: '43200' }))
    expect(
      screen.queryByRole('button', { name: /retry/i }),
    ).not.toBeInTheDocument()
  })
})
