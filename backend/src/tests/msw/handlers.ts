import { passthrough } from 'msw'
import { http, HttpResponse } from 'msw/http'

import { RAWG_API_URLS } from '../../lib/rawg-client.js'
import {
  createRawgGamesResponse,
  createRawgGenresResponse,
  createRawgPlatformsResponse,
} from '../utilities/fixtures.js'

export const handlers = [
  // supertest calls the app over real HTTP, which MSW also intercepts: let it reach the app
  http.all(/^http:\/\/127\.0\.0\.1:\d+\//, () => passthrough()),
  http.get(RAWG_API_URLS.games, () =>
    HttpResponse.json(createRawgGamesResponse()),
  ),
  http.get(RAWG_API_URLS.genres, () =>
    HttpResponse.json(createRawgGenresResponse()),
  ),
  http.get(RAWG_API_URLS.platforms, () =>
    HttpResponse.json(createRawgPlatformsResponse()),
  ),
]
