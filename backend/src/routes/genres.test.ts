import { http, HttpResponse } from 'msw/http'
import supertest from 'supertest'
import { describe, expect, it } from 'vitest'

import { createApp } from '../app.js'
import { cache } from '../lib/cache.js'
import { RAWG_API_URLS } from '../lib/rawg-client.js'
import { server } from '../tests/msw/server.js'
import { countRequests } from '../tests/utilities/count-requests.js'
import { createRawgGenresResponse } from '../tests/utilities/fixtures.js'

describe('GET /genres', () => {
  it('forwards ordering to RAWG', async () => {
    const testApp = createApp()
    let rawgUrl: URL | undefined

    server.use(
      http.get(RAWG_API_URLS.genres, ({ request }) => {
        rawgUrl = new URL(request.url)
        return HttpResponse.json(createRawgGenresResponse())
      }),
    )

    const response = await supertest(testApp).get('/genres?ordering=name')

    expect(response.status).toBe(200)
    expect(rawgUrl?.searchParams.get('ordering')).toBe('name')
  })

  it('rejects a repeated ordering with a 400 without calling RAWG', async () => {
    const testApp = createApp()
    const rawgRequestCount = countRequests(RAWG_API_URLS.genres)

    const response = await supertest(testApp).get(
      '/genres?ordering=name&ordering=slug',
    )

    expect(response.status).toBe(400)
    expect(response.body).toStrictEqual({ error: 'Invalid query parameters' })
    expect(rawgRequestCount()).toBe(0)
    expect(cache.size).toBe(0)
  })

  it('returns RAWG results, with an empty image URL as null', async () => {
    const testApp = createApp()

    const response = await supertest(testApp).get('/genres')

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('results', [
      {
        id: 1,
        name: 'Genre',
        image_background: null,
        slug: 'genre',
      },
    ])
  })
})
