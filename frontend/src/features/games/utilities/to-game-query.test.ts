import { describe, expect, it } from 'vitest'

import { createGenre } from '@/tests/utilities'

import { toGameQuery } from './to-game-query'

const action = createGenre({ id: 4, name: 'Action', slug: 'action' })
const rpg = createGenre({ id: 5, name: 'RPG', slug: 'role-playing-games-rpg' })

const lists = { genres: [action, rpg] }

describe('toGameQuery', () => {
  it('resolves the genre slug to the full genre', () => {
    expect(toGameQuery({ genre: 'role-playing-games-rpg' }, lists)).toEqual({
      genre: rpg,
      platform: null,
      search: null,
      ordering: null,
    })
  })

  it('gives the default game query for an empty search', () => {
    expect(toGameQuery({}, lists)).toEqual({
      genre: null,
      platform: null,
      search: null,
      ordering: null,
    })
  })

  it('drops a genre slug missing from the genre list', () => {
    expect(toGameQuery({ genre: 'unknown' }, lists).genre).toBeNull()
  })

  it('drops the genre while the genre list is empty', () => {
    expect(toGameQuery({ genre: 'action' }, { genres: [] }).genre).toBeNull()
  })
})
