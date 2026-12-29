import {
  type InfiniteData,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query'
import { RefreshCcw, WifiOff } from 'lucide-react'
import { type Ref, useRef } from 'react'

import type { GamesPaginatedResponse } from '@rawg/shared'

import {
  createGamesInfiniteQueryOptions,
  selectGamesCount,
} from '@/features/games/services'
import type { GameQuery } from '@/features/games/types'
import { toGamesParams } from '@/features/games/utilities'
import {
  CountdownButton,
  ErrorIcon,
  formatNumber,
  getErrorMessage,
  Spinner,
  useOnIntersect,
  useTryAgain,
} from '@/shared'

const selectShown = (
  data: InfiniteData<GamesPaginatedResponse, number>,
): { current: number; total: number } => ({
  current: data.pages.reduce((sum, page) => sum + page.results.length, 0),
  total: selectGamesCount(data),
})

function GamesShownCount({
  ref,
  current,
  total,
}: {
  ref: Ref<HTMLParagraphElement>
  current: number
  total: number
}) {
  return (
    <p
      ref={ref}
      tabIndex={-1}
      role="status"
      aria-atomic="true"
      className="text-muted-foreground text-center text-sm"
    >
      Showing {formatNumber(current)} of {formatNumber(total)} results
    </p>
  )
}

function FooterStatus({
  isPaused,
  isLoading,
  error,
  onRetry,
}: {
  isPaused: boolean
  isLoading: boolean
  error: unknown
  onRetry: () => void
}) {
  const { isShown: canRetry, secondsLeft } = useTryAgain(error)

  if (isPaused)
    return (
      <p className="text-muted-foreground flex items-center justify-center gap-2 text-sm">
        <WifiOff aria-hidden className="size-[1em] shrink-0" />
        You’re offline. More games will load when you’re back online.
      </p>
    )

  if (isLoading)
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-0.5 text-sm">
        <Spinner aria-hidden />
        Loading…
      </div>
    )

  if (error)
    return (
      <div className="mx-auto grid w-fit items-center gap-2 sm:grid-flow-col">
        <p
          role="alert"
          className="text-warning dark:text-warning-foreground text-center text-sm text-balance"
        >
          <ErrorIcon
            error={error}
            className="me-0.5 inline size-[1em] align-[-0.125em]"
          />
          Couldn’t load more games.
          {/* Without Retry, the reason is all the user has to go on */}
          {!canRetry && ` ${getErrorMessage(error)}`}
        </p>
        {canRetry && (
          <CountdownButton
            secondsLeft={secondsLeft}
            onClick={onRetry}
            size="sm"
            className="mx-auto"
          >
            <RefreshCcw aria-hidden />
            Retry
          </CountdownButton>
        )}
      </div>
    )

  return null // idle, or last Page
}

/**
 * "Showing X of Y" under the games grid. Loads the next Page when the user
 * scrolls near it, and shows the loading, offline and error states, with Retry
 * when it can help. Reads the same cached query as `GameGrid`, so render it
 * below a grid of the same `gameQuery`. Loads nothing while `isPending`: the
 * grid still shows the previous Game query.
 */
export function InfiniteScrollFooter({
  gameQuery,
  isPending,
}: {
  gameQuery: GameQuery
  isPending: boolean
}) {
  const countRef = useRef<HTMLParagraphElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const {
    data: { current, total },
    error,
    fetchNextPage,
    hasNextPage,
    isPaused,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useSuspenseInfiniteQuery(
    createGamesInfiniteQueryOptions({
      options: toGamesParams(gameQuery),
      select: selectShown,
    }),
  )

  // With `cancelRefetch: false`, this does nothing while any fetch
  // of this query runs, so a refetch can't race the next Page
  const loadMore = () => void fetchNextPage({ cancelRefetch: false })

  const retry = () => {
    countRef.current?.focus({ preventScroll: true })
    loadMore()
  }

  useOnIntersect(footerRef, {
    enabled: hasNextPage && !isFetching && !isFetchNextPageError && !isPending,
    onIntersect: loadMore,
    rootMargin: '0px 0px 600px 0px', // about 1.5 rows before the end
  })

  return (
    <div ref={footerRef} className="mt-6 space-y-3 text-center">
      <GamesShownCount ref={countRef} current={current} total={total} />

      <FooterStatus
        isPaused={isPaused}
        isLoading={isFetchingNextPage}
        error={isFetchNextPageError ? error : null}
        onRetry={retry}
      />
    </div>
  )
}
