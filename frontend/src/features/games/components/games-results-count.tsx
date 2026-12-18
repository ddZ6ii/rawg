import {
  type InfiniteData,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query'

import type { GamesPaginatedResponse } from '@rawg/shared'

import { createGamesInfiniteQueryOptions } from '@/features/games/services'
import type { GameQuery } from '@/features/games/types'
import { toGamesParams } from '@/features/games/utilities'
import { formatNumber, Skeleton, Spinner } from '@/shared'

const selectCount = (
  data: InfiniteData<GamesPaginatedResponse, number>,
): number => data.pages[0]?.count ?? 0

function GamesResultsCount({
  isPending,
  gameQuery,
}: {
  isPending: boolean
  gameQuery: GameQuery
}) {
  const options = toGamesParams(gameQuery)

  const { data: count } = useSuspenseInfiniteQuery(
    createGamesInfiniteQueryOptions({ options, select: selectCount }),
  )

  if (isPending)
    return (
      <span className="flex items-center gap-2">
        <Spinner aria-hidden />
        Loading…
      </span>
    )

  return (
    <span>
      {formatNumber(count)} {count === 1 ? 'result' : 'results'} found
    </span>
  )
}

function GamesResultsSkeleton() {
  return <Skeleton className="h-5 w-36" />
}

export { GamesResultsCount, GamesResultsSkeleton }
