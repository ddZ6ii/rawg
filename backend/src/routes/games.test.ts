import { http, HttpResponse } from 'msw/http'
import supertest from 'supertest'
import { describe, expect, it } from 'vitest'

import { createApp } from '../app.js'
import { cache } from '../lib/cache.js'
import { RAWG_API_URLS } from '../lib/rawg-client.js'
import { server } from '../tests/msw/server.js'
import { countRequests } from '../tests/utilities/count-requests.js'
import { createRawgGamesResponse } from '../tests/utilities/fixtures.js'

describe('GET /games', () => {
  it('forwards page and page_size to RAWG', async () => {
    const testApp = createApp()
    let rawgUrl: URL | undefined

    server.use(
      http.get(RAWG_API_URLS.games, ({ request }) => {
        rawgUrl = new URL(request.url)
        return HttpResponse.json(createRawgGamesResponse())
      }),
    )

    const response = await supertest(testApp).get('/games?page=2&page_size=24')

    expect(response.status).toBe(200)
    expect(rawgUrl?.searchParams.get('page')).toBe('2')
    expect(rawgUrl?.searchParams.get('page_size')).toBe('24')
  })

  it.each([
    'page=0',
    'page=1.5',
    'page=abc',
    'page_size=0',
    'page_size=41',
    'page_size=1.5',
  ])('rejects %s with a 400 without calling RAWG', async (query) => {
    const testApp = createApp()
    const rawgRequestCount = countRequests(RAWG_API_URLS.games)

    const response = await supertest(testApp).get(`/games?${query}`)

    expect(response.status).toBe(400)
    expect(response.body).toStrictEqual({ error: 'Invalid query parameters' })
    expect(rawgRequestCount()).toBe(0)
    expect(cache.size).toBe(0)
  })

  it('returns RAWG results, with an empty image URL as null', async () => {
    const testApp = createApp()

    const response = await supertest(testApp).get('/games')

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('results', [
      {
        id: 1,
        name: 'Game',
        background_image: null,
        metacritic: null,
        parent_platforms: null,
      },
    ])
  })

  it('accepts a game without parent_platforms', async () => {
    const game = {
      id: 1,
      name: 'Game',
      background_image: null,
      metacritic: null,
    }

    server.use(
      http.get(RAWG_API_URLS.games, () =>
        HttpResponse.json(createRawgGamesResponse({ results: [game] })),
      ),
    )

    const response = await supertest(createApp()).get('/games')

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('results', [game])
  })
})
