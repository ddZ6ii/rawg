import type { GamesSortOrders, Genre, Platform } from '@rawg/shared'

/**
 * The Game query as app state: Genre and Platform as full objects, `null` when
 * unset. Read and written through `useGameQuery`; components receive this one.
 * The URL holds it as `GamesSearch` and the API receives it as `GamesParams`
 * (see docs/adr/0001-game-query-in-the-url.md).
 */
export type GameQuery = {
  genre: Genre | null
  platform: Platform | null
  search: string | null
  ordering: GamesSortOrders | null
}
