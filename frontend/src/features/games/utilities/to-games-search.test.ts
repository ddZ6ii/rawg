import { describe, expect, it } from 'vitest'

import { createGenre } from '@/tests/utilities'

import { toGameQuery } from './to-game-query'
import { toGamesSearch } from './to-games-search'

const action = createGenre({ id: 4, name: 'Action', slug: 'action' })
const rpg = createGenre({ id: 5, name: 'RPG', slug: 'role-playing-games-rpg' })

const lists = { genres: [action, rpg] }

describe('toGamesSearch', () => {
  it('writes the genre as its slug', () => {
    expect(
      toGamesSearch({
        genre: action,
        platform: null,
        search: null,
        ordering: null,
      }),
    ).toEqual({ genre: 'action' })
  })

  // No `genre: undefined` key: it would leave an empty `genre=` in the URL
  it('leaves the genre key out when no genre is selected', () => {
    const search = toGamesSearch({
      genre: null,
      platform: null,
      search: null,
      ordering: null,
    })

    expect(search).toEqual({})
    expect(search).not.toHaveProperty('genre')
  })

  it('round-trips through toGameQuery', () => {
    const gameQuery = toGameQuery(
      toGamesSearch({
        genre: rpg,
        platform: null,
        search: null,
        ordering: null,
      }),
      lists,
    )

    expect(gameQuery.genre).toEqual(rpg)
  })
})
