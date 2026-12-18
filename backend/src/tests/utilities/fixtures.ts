import type { GamesPaginatedResponse } from '@rawg/shared'

import { RAWG_API_URLS } from '../../lib/rawg-client.js'

const apiKey = process.env.RAWG_API_KEY

if (!apiKey) throw new Error('RAWG_API_KEY must be set in vitest.config.ts')

/** The RAWG API key the tests run with: set in `vitest.config.ts`. */
const TEST_API_KEY: string = apiKey

/** A RAWG `/games` response as RAWG sends it, with the API key in `next`. */
function createRawgGamesResponse(
  overrides: Partial<GamesPaginatedResponse> = {},
) {
  const next = new URL(RAWG_API_URLS.games)
  next.searchParams.set('key', TEST_API_KEY)

  return {
    count: 1,
    next: next.href,
    previous: null,
    results: [
      {
        id: 1,
        name: 'Game',
        background_image: '',
        metacritic: null,
        parent_platforms: null,
      },
    ],
    ...overrides,
  }
}

export { createRawgGamesResponse, TEST_API_KEY }
