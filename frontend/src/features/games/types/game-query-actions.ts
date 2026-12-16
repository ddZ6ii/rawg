import type { GamesSortOrder, Genre, Platform } from '@rawg/shared'

/**
 * The writes to the Game query, returned by `useGameQuery` as `actions`.
 * Components receive this object, never the router. `null` clears a part.
 */
export type GameQueryActions = {
  clearFilters: () => void
  /** Clears the Filters and the Search term at once; keeps the Sort order. */
  clearFiltersAndSearch: () => void
  clearSearch: () => void
  selectGenre: (genre: Genre | null) => void
  selectPlatform: (platform: Platform | null) => void
  selectSortOrder: (sortOrder: GamesSortOrder | null) => void
  setSearch: (search: string | null) => void
}
