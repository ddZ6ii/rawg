import { infiniteQueryOptions } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { GamesPaginatedResponse } from '@rawg/shared'

import { createGamesInfiniteQueryOptions } from '@/features/games/services'
import { EMPTY_GAME_QUERY } from '@/features/games/utilities'
import {
  advanceAsyncTimers,
  advanceTimers,
  createGame,
  createHttpError,
  mockIntersectionObserver,
  RenderWithProvider,
  toPaginatedResponse,
} from '@/tests/utilities'

import { InfiniteScrollFooter } from './infinite-scroll-footer'

vi.mock('@/features/games/services', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/games/services')>()),
  createGamesInfiniteQueryOptions: vi.fn(),
}))

const portal2 = createGame({ name: 'Portal 2' })
const halfLife = createGame({ name: 'Half Life' })

function mockGames() {
  const queryFn = vi.fn<() => Promise<GamesPaginatedResponse>>()

  vi.mocked(createGamesInfiniteQueryOptions).mockImplementation(
    ({ select } = {}) =>
      infiniteQueryOptions({
        queryKey: ['games', 'test'],
        queryFn,
        initialPageParam: 1,
        getNextPageParam: () => 2,
        select,
      }) as unknown as ReturnType<typeof createGamesInfiniteQueryOptions>,
  )

  return queryFn
}

function setup() {
  const { setInRange } = mockIntersectionObserver()
  const view = render(
    <InfiniteScrollFooter gameQuery={EMPTY_GAME_QUERY} isPending={false} />,
    {
      wrapper: RenderWithProvider,
    },
  )
  return { ...view, setInRange }
}

describe('InfiniteScrollFooter', () => {
  const NOW = Date.UTC(2026, 11, 25, 12) // Dec 25, 12:00 UTC

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('observes the footer from 600px before the end of the grid', async () => {
    mockGames().mockResolvedValueOnce(toPaginatedResponse([portal2]))

    setup()
    await advanceAsyncTimers()

    expect(window.IntersectionObserver).toHaveBeenCalledWith(
      expect.any(Function),
      { rootMargin: '0px 0px 600px 0px' },
    )
  })

  it('shows a retry button with a 30s delay on a 429 with Retry-After', async () => {
    const queryFn = mockGames()
      .mockResolvedValueOnce(toPaginatedResponse([portal2]))
      .mockRejectedValueOnce(createHttpError(429, { retryAfter: '30' }))
      .mockResolvedValueOnce(toPaginatedResponse([halfLife]))

    const { setInRange } = setup()
    await advanceAsyncTimers()

    setInRange(true)
    await advanceAsyncTimers()

    expect(screen.getByRole('button', { name: 'Retry (30s)' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    // The countdown says enough: no reason next to it
    expect(screen.getByRole('alert')).toHaveTextContent(
      /^Couldn’t load more games\.$/,
    )
    expect(queryFn).toHaveBeenCalledTimes(2) // page 1 + failed page 2

    advanceTimers(5_000)

    fireEvent.click(screen.getByRole('button', { name: 'Retry (25s)' }))
    await advanceAsyncTimers()
    expect(queryFn).toHaveBeenCalledTimes(2)

    advanceTimers(25_000)

    setInRange(false)
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await advanceAsyncTimers()

    expect(queryFn).toHaveBeenCalledTimes(3)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/^Showing 2 of/)
  })

  it('shows the reset time and no retry button for a 503 with Retry-After (cap limit)', async () => {
    mockGames()
      .mockResolvedValueOnce(toPaginatedResponse([portal2]))
      .mockRejectedValueOnce(createHttpError(503, { retryAfter: '43200' }))

    const { setInRange } = setup()
    await advanceAsyncTimers()

    setInRange(true)
    await advanceAsyncTimers()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Couldn’t load more games. Daily limit reached. New searches will be available tomorrow after 12:00 AM.',
    )
    expect(
      screen.queryByRole('button', { name: /retry/i }),
    ).not.toBeInTheDocument()
  })
})
