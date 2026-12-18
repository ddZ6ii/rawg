import { infiniteQueryOptions } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { useDeferredValue } from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { GamesPaginatedResponse, GamesParams } from '@rawg/shared'

import { createGamesInfiniteQueryOptions } from '@/features/games/services'
import type { GameQuery } from '@/features/games/types'
import { EMPTY_GAME_QUERY, GAMES_PAGE_SIZE } from '@/features/games/utilities'
import { SuspenseQueryBoundary } from '@/shared'
import {
  RenderWithProvider,
  silenceConsoleErrors,
  toPaginatedResponse,
} from '@/tests/utilities'

import { GamesResultsCount, GamesResultsSkeleton } from './games-results-count'

vi.mock('@/features/games/services', () => ({
  createGamesInfiniteQueryOptions: vi.fn(),
}))

/** Mocks the query options, resolving each query with `queryFn(options)`. */
function mockInfiniteQuery(
  queryFn: (options?: {
    pageParam?: number
    params?: GamesParams
  }) => Promise<GamesPaginatedResponse>,
) {
  vi.mocked(createGamesInfiniteQueryOptions).mockImplementation(
    ({ options, select } = {}) =>
      infiniteQueryOptions({
        queryKey: ['games', options],
        queryFn: ({ pageParam }) => queryFn({ params: options, pageParam }),
        initialPageParam: 1,
        getNextPageParam: (lastPage, _allPages, lastPageParam) =>
          lastPage.next !== null ? lastPageParam + 1 : undefined,
        select,
      }) as unknown as ReturnType<typeof createGamesInfiniteQueryOptions>,
  )
}

function mockCount(count: number) {
  mockInfiniteQuery(() => Promise.resolve(toPaginatedResponse([], count)))
}

function renderGamesResultsCount(gameQuery: GameQuery = EMPTY_GAME_QUERY) {
  return render(<GamesResultsCount isPending={false} gameQuery={gameQuery} />, {
    wrapper: RenderWithProvider,
  })
}

/**
 * Mirrors `GamesHeading` and `useGameQuery`: the deferred query inside a
 * boundary that renders nothing on error, pending while it lags behind.
 */
function DeferredCount({ gameQuery }: { gameQuery: GameQuery }) {
  const deferredGameQuery = useDeferredValue(gameQuery)
  const isPending = gameQuery !== deferredGameQuery

  return (
    <SuspenseQueryBoundary
      fallbackRender={() => null}
      loadingFallback={<GamesResultsSkeleton />}
    >
      <GamesResultsCount isPending={isPending} gameQuery={deferredGameQuery} />
    </SuspenseQueryBoundary>
  )
}

describe('GamesResultsCount', () => {
  it('uses the singular for a single result', async () => {
    mockCount(1)
    renderGamesResultsCount()

    expect(await screen.findByText('1 result found')).toBeInTheDocument()
  })

  it('uses the plural with a formatted count', async () => {
    mockCount(1234)
    renderGamesResultsCount()

    expect(
      await screen.findByText(`${(1234).toLocaleString()} results found`),
    ).toBeInTheDocument()
  })

  it('uses the plural for zero results', async () => {
    mockCount(0)
    renderGamesResultsCount()

    expect(await screen.findByText('0 results found')).toBeInTheDocument()
  })

  it('passes the query filters as options', async () => {
    mockCount(1)
    renderGamesResultsCount({ ...EMPTY_GAME_QUERY, search: 'portal' })

    await screen.findByText('1 result found')
    expect(createGamesInfiniteQueryOptions).toHaveBeenCalledWith(
      expect.objectContaining({
        options: { search: 'portal', page_size: GAMES_PAGE_SIZE },
      }),
    )
  })

  it('renders nothing when the request fails', async () => {
    silenceConsoleErrors()
    mockInfiniteQuery(() => Promise.reject(new Error('boom')))

    const { container } = render(
      <DeferredCount gameQuery={EMPTY_GAME_QUERY} />,
      {
        wrapper: RenderWithProvider,
      },
    )

    await vi.waitFor(() => {
      expect(
        container.querySelector('[data-slot="skeleton"]'),
      ).not.toBeInTheDocument()
    })
    expect(container).toBeEmptyDOMElement()
  })

  it('shows "Loading…" instead of the previous count while the next query loads', async () => {
    let resolveNext: (response: GamesPaginatedResponse) => void = vi.fn()
    mockInfiniteQuery((options) =>
      options?.params?.search === 'portal'
        ? new Promise((resolve) => (resolveNext = resolve))
        : Promise.resolve(toPaginatedResponse([], 1)),
    )

    const { container, rerender } = render(
      <DeferredCount gameQuery={EMPTY_GAME_QUERY} />,
      { wrapper: RenderWithProvider },
    )
    await screen.findByText('1 result found')

    rerender(
      <DeferredCount gameQuery={{ ...EMPTY_GAME_QUERY, search: 'portal' }} />,
    )

    // The deferred query lags behind: no skeleton, and no stale count either
    expect(await screen.findByText('Loading…')).toBeInTheDocument()
    expect(screen.queryByText('1 result found')).not.toBeInTheDocument()
    expect(
      container.querySelector('[data-slot="skeleton"]'),
    ).not.toBeInTheDocument()

    // act() flushes the resumed (previously suspended) render
    await act(async () => {
      resolveNext(toPaginatedResponse([], 2))
      await Promise.resolve()
    })

    expect(await screen.findByText('2 results found')).toBeInTheDocument()
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument()
  })
})

describe('GamesResultsSkeleton', () => {
  it('renders a skeleton placeholder', () => {
    const { container } = render(<GamesResultsSkeleton />)

    expect(
      container.querySelector('[data-slot="skeleton"]'),
    ).toBeInTheDocument()
  })
})
