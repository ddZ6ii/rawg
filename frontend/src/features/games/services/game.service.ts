import { type InfiniteData, infiniteQueryOptions } from '@tanstack/react-query'

import {
  GameSchema,
  type GamesPaginatedResponse,
  type GamesParams,
  GamesParamsSchema,
  InvalidInputError,
} from '@rawg/shared'

import { API_ENDPOINTS, createHttpService } from '@/shared'

const GAME_KEYS = {
  // Query keys
  all: ['games'] as const,
}

const gameService = createHttpService(API_ENDPOINTS.games)

/**
 * RAWG's `count` for the whole Game query, read from the first Page. Pass it as
 * `select`, or call it inside one.
 */
const selectGamesCount = (
  data: InfiniteData<GamesPaginatedResponse, number>,
): number => data.pages[0]?.count ?? 0

/**
 * Infinite query options for RAWG `/games`, one Page per `pageParam`, starting at 1.
 * `select` receives every Page loaded so far (`InfiniteData`), not just
 * `results`: flatten `pages` for the games, use `selectGamesCount` for the total.
 * Components passing the same `options` share one cached query, each selecting
 * its own slice. Load more Pages with `fetchNextPage`.
 */
function createGamesInfiniteQueryOptions<
  TData = InfiniteData<GamesPaginatedResponse, number>,
>({
  options = {},
  select,
}: {
  options?: GamesParams
  select?: (data: InfiniteData<GamesPaginatedResponse, number>) => TData
} = {}) {
  const parsedOptions = GamesParamsSchema.safeParse(options)
  if (!parsedOptions.success) {
    throw new InvalidInputError(
      parsedOptions.error,
      'Invalid query options passed to createGamesInfiniteQueryOptions',
    )
  }

  const params = parsedOptions.data

  return infiniteQueryOptions({
    queryKey:
      Object.keys(params).length > 0
        ? [...GAME_KEYS.all, params]
        : GAME_KEYS.all,
    queryFn: ({ pageParam, signal }) =>
      gameService.getAll({
        schema: GameSchema,
        signal,
        params: { ...params, page: pageParam },
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.next !== null ? lastPageParam + 1 : undefined,
    select,
  })
}

export { createGamesInfiniteQueryOptions, selectGamesCount }
