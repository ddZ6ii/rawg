import type { Genre } from '@rawg/shared'

import type { GamesSearch } from '@/features/games/schemas'
import type { GameQuery } from '@/features/games/types'
import { paginatedGenresByName } from '@/features/genres'

import { EMPTY_GAME_QUERY } from './empty-game-query'

type Lists = {
  genres: Genre[]
}

// Slugs resolve against the static snapshot, not the live genre list: a genre
// RAWG adds later is dropped from the URL until the snapshot is refreshed
// (see docs/adr/0001-game-query-in-the-url.md)
const defaultLists: Lists = {
  genres: paginatedGenresByName.results,
}

/**
 * Resolves URL search params to the Game query. Inverse of `toGamesSearch`.
 * The genre slug becomes the full Genre from `lists`; an unknown slug becomes
 * `null`. Other fields are not read from the URL yet and stay empty.
 *
 * @example
 * toGameQuery({ genre: 'action' })
 * // → { genre: { id: 4, slug: 'action', … }, platform: null, search: null, ordering: null }
 */
export function toGameQuery(
  gamesSearch: GamesSearch,
  lists = defaultLists,
): GameQuery {
  const genre =
    lists.genres.find((genre) => genre.slug === gamesSearch.genre) ?? null

  return {
    ...EMPTY_GAME_QUERY,
    genre,
  }
}
