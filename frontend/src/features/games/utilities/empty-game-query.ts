import type { GameQuery } from '@/features/games/types'

export const EMPTY_GAME_QUERY: Readonly<GameQuery> = Object.freeze({
  genre: null,
  platform: null,
  search: null,
  sortOrder: null,
})
