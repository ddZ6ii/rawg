import type { GamesSearch } from '@/features/games/schemas'
import type { GameQuery } from '@/features/games/types'

import { omitUndefinedKeys } from './omit-undefined-keys'

/**
 * Writes the Game query as URL search params. Inverse of `toGameQuery`.
 * Genre and Platform become their slugs, the Sort order becomes `sort`;
 * unset values are left out, so the empty Game query is a bare `/`. The
 * Search term is not in the URL yet (#79).
 *
 * @example
 * toGamesSearch({ genre: action, platform: pc, search: null, ordering: '-rating' })
 * // → { genre: 'action', platform: 'pc', sort: '-rating' }
 */
export function toGamesSearch({
  genre,
  platform,
  ordering,
}: GameQuery): GamesSearch {
  // `satisfies` fails typecheck when a `GamesSearch` key is missing here (or
  // an unknown one is written), so a key added to the schema can't be
  // forgotten on this side
  return omitUndefinedKeys({
    genre: genre?.slug,
    platform: platform?.slug,
    sort: ordering ?? undefined,
  } satisfies Record<keyof GamesSearch, unknown>)
}
