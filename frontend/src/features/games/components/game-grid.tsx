import {
  type InfiniteData,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query'
import { PlusIcon } from 'lucide-react'

import type { Game, GamesPaginatedResponse } from '@rawg/shared'

import { createGamesInfiniteQueryOptions } from '@/features/games/services'
import type { GameQuery } from '@/features/games/types'
import { GAMES_PAGE_SIZE, toGamesParams } from '@/features/games/utilities'
import { Button, cn, formatNumber, InlineError, Spinner } from '@/shared'

import { GameCard, GameCardSkeleton } from './game-card'

const selectGames = (
  data: InfiniteData<GamesPaginatedResponse, number>,
): {
  games: Game[]
  total: number
} => ({
  games: data.pages.flatMap((page) => page.results),
  total: data.pages[0]?.count ?? 0,
})

function GamesShownCount({
  current,
  total,
}: {
  current: number
  total: number
}) {
  return (
    <p
      role="status"
      aria-atomic="true"
      className="text-muted-foreground text-center text-sm"
    >
      Showing {formatNumber(current)} of {formatNumber(total)} results
    </p>
  )
}

function LoadMoreFooter({
  current,
  error,
  hasNextPage,
  isFetching,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
  total,
}: {
  current: number
  error: Error | null
  hasNextPage: boolean
  isFetching: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  onLoadMore: () => void
  total: number
}) {
  const showError = isFetchNextPageError && !isFetchingNextPage

  return (
    <div className="mt-6 space-y-3">
      <GamesShownCount current={current} total={total} />

      {hasNextPage && (
        <div className="mx-auto w-fit">
          {showError ? (
            <InlineError
              error={error}
              resource="more games"
              onRetry={onLoadMore}
            />
          ) : (
            <Button
              type="button"
              aria-disabled={isFetching}
              onClick={onLoadMore}
              className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
            >
              {isFetchingNextPage ? <Spinner /> : <PlusIcon aria-hidden />}
              {isFetchingNextPage ? 'Loading…' : 'Load more'}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

function GameGridContainer({ children }: React.PropsWithChildren) {
  return (
    <ul
      aria-label="Games"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(350px,100%),1fr))] gap-2 md:gap-6"
    >
      {children}
    </ul>
  )
}

function GameGrid({
  isPending,
  gameQuery,
}: {
  isPending: boolean
  gameQuery: GameQuery
}) {
  const {
    data,
    fetchNextPage,
    error,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useSuspenseInfiniteQuery(
    createGamesInfiniteQueryOptions({
      options: toGamesParams(gameQuery),
      select: selectGames,
    }),
  )

  const { games, total } = data

  const loadMore = () => {
    if (isFetching) return
    void fetchNextPage({ cancelRefetch: false })
  }

  if (games.length === 0) {
    return (
      <div className="grid h-full">
        <p className="text-muted-foreground">No games found.</p>
      </div>
    )
  }

  return (
    <div
      aria-busy={isPending}
      className={cn('transition-opacity', isPending && 'opacity-60 delay-150')}
    >
      <GameGridContainer>
        {games.map((game) => (
          <li key={game.id}>
            <GameCard game={game} />
          </li>
        ))}
      </GameGridContainer>

      <LoadMoreFooter
        current={games.length}
        error={error}
        hasNextPage={hasNextPage}
        isFetching={isFetching}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        onLoadMore={loadMore}
        total={total}
      />
    </div>
  )
}

function GameGridSkeleton({ length = GAMES_PAGE_SIZE }: { length?: number }) {
  return (
    <GameGridContainer>
      {Array.from({ length }).map((_, index) => (
        // eslint-disable-next-line react-x/no-array-index-key -- static-length skeleton placeholders, never reordered/added/removed individually
        <li key={index}>
          <GameCardSkeleton />
        </li>
      ))}
    </GameGridContainer>
  )
}

export { GameGrid, GameGridSkeleton }
