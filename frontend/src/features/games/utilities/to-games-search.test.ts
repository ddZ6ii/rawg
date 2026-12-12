import { describe, expect, it } from 'vitest'

import { createGenre, createPlatform } from '@/tests/utilities'

import { EMPTY_GAME_QUERY } from './empty-game-query'
import { toGameQuery } from './to-game-query'
import { toGamesSearch } from './to-games-search'

const action = createGenre({ id: 4, name: 'Action', slug: 'action' })
const rpg = createGenre({ id: 5, name: 'RPG', slug: 'role-playing-games-rpg' })
const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })
const playstation = createPlatform({
  id: 2,
  name: 'PlayStation',
  slug: 'playstation',
})

const lists = { genres: [action, rpg], platforms: [pc, playstation] }

describe('toGamesSearch', () => {
  it('writes the genre as its slug', () => {
    expect(toGamesSearch({ ...EMPTY_GAME_QUERY, genre: action })).toEqual({
      genre: 'action',
    })
  })

  it('writes the platform as its slug', () => {
    expect(
      toGamesSearch({ ...EMPTY_GAME_QUERY, platform: playstation }),
    ).toEqual({ platform: 'playstation' })
  })

  it('writes the sort order as `sort`', () => {
    expect(
      toGamesSearch({ ...EMPTY_GAME_QUERY, sortOrder: '-rating' }),
    ).toEqual({ sort: '-rating' })
  })

  it('writes the search term as `search`', () => {
    expect(toGamesSearch({ ...EMPTY_GAME_QUERY, search: 'zelda' })).toEqual({
      search: 'zelda',
    })
  })

  // No `key: undefined`: it would leave an empty `key=` in the URL. The empty
  // Game query (All Genres, All Platforms, relevance) is a bare `/`
  it('leaves every key out for the empty game query', () => {
    const search = toGamesSearch(EMPTY_GAME_QUERY)

    expect(search).toEqual({})
    expect(search).not.toHaveProperty('genre')
    expect(search).not.toHaveProperty('platform')
    expect(search).not.toHaveProperty('search')
    expect(search).not.toHaveProperty('sort')
  })

  it('round-trips through toGameQuery', () => {
    const gameQuery = {
      genre: rpg,
      platform: playstation,
      search: 'zelda',
      sortOrder: '-released',
    } as const

    expect(toGameQuery(toGamesSearch(gameQuery), lists)).toEqual(gameQuery)
  })
})
