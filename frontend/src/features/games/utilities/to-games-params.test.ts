import { describe, expect, it } from 'vitest'

import type { GamesParams } from '@rawg/shared'

import { EMPTY_GAME_QUERY, GAMES_PAGE_SIZE } from '@/features/games/utilities'
import { createGenre, createPlatform } from '@/tests/utilities'

import { toGamesParams } from './to-games-params'

const genre = createGenre({ id: 4, name: 'Action' })
const platform = createPlatform({ id: 1, name: 'PC', slug: 'pc' })
const defaultParams: GamesParams = { page_size: GAMES_PAGE_SIZE }

describe('toGamesParams', () => {
  it('returns an empty object when no filters are set', () => {
    expect(toGamesParams(EMPTY_GAME_QUERY)).toEqual({
      ...defaultParams,
    })
  })

  it('maps genre to genres', () => {
    expect(toGamesParams({ ...EMPTY_GAME_QUERY, genre })).toEqual({
      ...defaultParams,
      genres: '4',
    })
  })

  it('maps platform to parent_platforms', () => {
    expect(toGamesParams({ ...EMPTY_GAME_QUERY, platform })).toEqual({
      ...defaultParams,
      parent_platforms: '1',
    })
  })

  it('maps the sort order to `ordering`', () => {
    expect(
      toGamesParams({ ...EMPTY_GAME_QUERY, sortOrder: '-released' }),
    ).toEqual({
      ...defaultParams,
      ordering: '-released',
    })
  })

  it('maps search as-is', () => {
    expect(toGamesParams({ ...EMPTY_GAME_QUERY, search: 'zelda' })).toEqual({
      ...defaultParams,
      search: 'zelda',
    })
  })

  it('combines all filters when present', () => {
    expect(
      toGamesParams({ genre, platform, search: 'zelda', sortOrder: 'name' }),
    ).toEqual({
      ...defaultParams,
      genres: '4',
      parent_platforms: '1',
      search: 'zelda',
      ordering: 'name',
    })
  })
})
