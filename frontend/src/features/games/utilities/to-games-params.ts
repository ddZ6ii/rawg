import type { GamesParams } from '@rawg/shared'

import type { GameQuery } from '@/features/games/types'

import { GAMES_PAGE_SIZE } from './page-size'

/**
 * Converts a Game query to RAWG `/games` request params.
 * Genre and Platform are sent as ids. Unset values are left out, so they never
 * reach the request as empty keys.
 *
 * @example
 * toGamesParams({ genre: action, platform: pc, search: null, sortOrder: '-rating' })
 * // → { genres: '4', parent_platforms: '1', ordering: '-rating' }
 */
export function toGamesParams(query: GameQuery): GamesParams {
  return {
    ...(query.genre && { genres: query.genre.id.toString() }),
    ...(query.platform && { parent_platforms: query.platform.id.toString() }),
    ...(query.sortOrder && { ordering: query.sortOrder }),
    ...(query.search && { search: query.search }),
    page_size: GAMES_PAGE_SIZE,
  }
}
