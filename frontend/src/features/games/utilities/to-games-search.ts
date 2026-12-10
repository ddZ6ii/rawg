import type { GamesSearch } from '@/features/games/schemas'
import type { GameQuery } from '@/features/games/types'

import { omitUndefinedKeys } from './omit-undefined-keys'

/**
 * Writes the Game query as URL search params. Inverse of `toGameQuery`.
 * Genre becomes its slug; unset values are left out, so the empty Game query
 * is a bare `/`. Only `genre` lives in the URL so far.
 *
 * @example
 * toGamesSearch({ genre: action, platform: null, search: null, ordering: null })
 * // → { genre: 'action' }
 */
export function toGamesSearch({ genre }: GameQuery): GamesSearch {
  // `satisfies` fails typecheck when a `GamesSearch` key is missing here (or
  // an unknown one is written), so a key added to the schema can't be
  // forgotten on this side
  return omitUndefinedKeys({
    genre: genre?.slug,
  } satisfies Record<keyof GamesSearch, unknown>)
}
