import type { Genre, Platform } from '@rawg/shared'

import type { GamesSearch } from '@/features/games/schemas'
import type { GameQuery } from '@/features/games/types'
import { paginatedGenresByName } from '@/features/genres'
import { paginatedPlatformsByName } from '@/features/platforms'

import { EMPTY_GAME_QUERY } from './empty-game-query'

type Lists = {
  genres: Genre[]
  platforms: Platform[]
}

// Slugs resolve against the static snapshot, not the live lists: a genre
// or a platform RAWG adds later is dropped from the URL until the snapshot
// is refreshed (see docs/adr/0001-game-query-in-the-url.md)
const defaultLists: Lists = {
  genres: paginatedGenresByName.results,
  platforms: paginatedPlatformsByName.results,
}

/**
 * Resolves URL search params to the Game query. Inverse of `toGamesSearch`.
 * Genre and Platform slugs become the full objects from `lists`; an unknown
 * slug becomes `null`. `sort` becomes the ordering. The Search term is not
 * read from the URL yet (#79) and stays empty.
 *
 * @example
 * toGameQuery({ genre: 'action', platform: 'pc', sort: 'name' })
 * // → { genre: { id: 4, slug: 'action', … }, platform: { id: 1, slug: 'pc', … }, search: null, ordering: 'name' }
 */
export function toGameQuery(
  gamesSearch: GamesSearch,
  lists = defaultLists,
): GameQuery {
  const genre =
    lists.genres.find((genre) => genre.slug === gamesSearch.genre) ?? null
  const platform =
    lists.platforms.find(
      (platform) => platform.slug === gamesSearch.platform,
    ) ?? null

  return {
    ...EMPTY_GAME_QUERY,
    genre,
    platform,
    ordering: gamesSearch.sort ?? null,
  }
}
