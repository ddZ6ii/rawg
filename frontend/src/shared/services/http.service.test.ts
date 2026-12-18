import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { GameSchema } from '@rawg/shared'

import { API_PATHS } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import { createGame, toPaginatedResponse } from '@/tests/utilities'

import { API_ENDPOINTS } from './api-endpoints'
import { createHttpService } from './http.service'

/** Answers the games endpoint and returns the query params it received. */
function captureGamesParams() {
  let params: URLSearchParams | undefined
  server.use(
    http.get(API_PATHS.games, ({ request }) => {
      params = new URL(request.url).searchParams
      return HttpResponse.json(toPaginatedResponse([createGame()]))
    }),
  )
  return () => params
}

describe('HttpService.getAll', () => {
  it('sends the page with the other params', async () => {
    const params = captureGamesParams()

    await createHttpService(API_ENDPOINTS.games).getAll({
      schema: GameSchema,
      pageParam: 2,
      params: { genres: '4' },
    })

    expect(params()?.get('page')).toBe('2')
    expect(params()?.get('genres')).toBe('4')
  })

  it('leaves the page out when none is given', async () => {
    const params = captureGamesParams()

    await createHttpService(API_ENDPOINTS.games).getAll({ schema: GameSchema })

    expect(params()?.has('page')).toBe(false)
  })
})
