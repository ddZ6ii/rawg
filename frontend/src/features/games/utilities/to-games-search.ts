import type { GamesSearch } from '@/features/games/schemas'
import type { GameQuery } from '@/features/games/types'

import { omitUndefinedKeys } from './omit-undefined-keys'

/**
 * Writes the Game query as URL search params. Inverse of `toGameQuery`.
 * Genre and Platform become their slugs, the Search term stays `search`, the
 * Sort order becomes `sort`; unset values are left out, so the empty Game
 * query is a bare `/`.
 *
 * @example
 * toGamesSearch({ genre: action, platform: pc, search: null, sortOrder: '-rating' })
 * // → { genre: 'action', platform: 'pc', sort: '-rating' }
 */
export function toGamesSearch({
  genre,
  platform,
  search,
  sortOrder,
}: GameQuery): GamesSearch {
  // `satisfies` fails typecheck when a `GamesSearch` key is missing here (or
  // an unknown one is written), so a key added to the schema can't be
  // forgotten on this side
  return omitUndefinedKeys({
    genre: genre?.slug,
    platform: platform?.slug,
    search: search ?? undefined,
    sort: sortOrder ?? undefined,
  } satisfies Record<keyof GamesSearch, unknown>)
}
