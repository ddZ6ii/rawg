import {
  type InfiniteData,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query'
import { PlusIcon, RefreshCcw } from 'lucide-react'

import type { GamesPaginatedResponse } from '@rawg/shared'

import {
  createGamesInfiniteQueryOptions,
  selectGamesCount,
} from '@/features/games/services'
import type { GameQuery } from '@/features/games/types'
import { toGamesParams } from '@/features/games/utilities'
import {
  Button,
  ErrorIcon,
  formatNumber,
  getErrorMessage,
  Spinner,
  useTryAgain,
} from '@/shared'

const selectShown = (
  data: InfiniteData<GamesPaginatedResponse, number>,
): { current: number; total: number } => ({
  current: data.pages.reduce((sum, page) => sum + page.results.length, 0),
  total: selectGamesCount(data),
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

/**
 * "Showing X of Y" and the Load more button under the games grid, with an
 * inline error and Retry when the next Page fails. Reads the same cached query
 * as `GameGrid`, so render it below a grid of the same `gameQuery`.
 */
export function LoadMoreFooter({ gameQuery }: { gameQuery: GameQuery }) {
  const {
    data: { current, total },
    fetchNextPage,
    error,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useSuspenseInfiniteQuery(
    createGamesInfiniteQueryOptions({
      options: toGamesParams(gameQuery),
      select: selectShown,
    }),
  )

  const { isShown, secondsLeft } = useTryAgain(error)

  const hasToWait = secondsLeft > 0
  const hasError = isFetchNextPageError && !isFetchingNextPage
  const canRetry = !hasError || isShown

  // cancelRefetch: false ignores clicks while any fetch of this query runs,
  // so a refetch can't race the next Page
  const loadMore = () => void fetchNextPage({ cancelRefetch: false })

  return (
    <div className="mt-6 space-y-3 text-center">
      <GamesShownCount current={current} total={total} />

      {hasNextPage && (
        <div className="mx-auto w-fit">
          {hasError && (
            <p
              role="alert"
              className="text-warning dark:text-warning-foreground mb-2 flex items-center gap-2 text-sm"
            >
              <ErrorIcon error={error} className="size-4 shrink-0" />
              <span>
                Couldn’t load more games.
                {/* Without Retry, the reason is all the user has to go on */}
                {!canRetry && ` ${getErrorMessage(error)}`}
              </span>
            </p>
          )}

          {canRetry && (
            <Button
              type="button"
              aria-disabled={isFetching || hasToWait}
              onClick={hasToWait ? undefined : loadMore}
              className="mx-auto aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
            >
              {hasError ? (
                <>
                  <RefreshCcw aria-hidden />
                  Retry{' '}
                  {hasToWait && (
                    <span className="tabular-nums">
                      ({secondsLeft.toString()}s)
                    </span>
                  )}
                </>
              ) : (
                <>
                  {isFetchingNextPage ? (
                    <Spinner aria-hidden />
                  ) : (
                    <PlusIcon aria-hidden />
                  )}
                  {isFetchingNextPage ? 'Loading…' : 'Load more'}
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
