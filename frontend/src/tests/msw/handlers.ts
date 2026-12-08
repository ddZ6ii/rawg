import { http, HttpResponse } from 'msw/http'

// Relative imports, not the `@/` barrels: the barrels also pull in React and
// axios, and the alias would have to be configured in any other runner (e.g.
// Playwright) reusing these handlers.
import {
  API_BASE_URL,
  API_ENDPOINTS,
} from '../../shared/services/api-endpoints'
import {
  createGame,
  createGenre,
  createPlatform,
  toPaginatedResponse,
} from '../utilities/fixtures'

// Full API paths the frontend calls, built from the endpoints the services use
// (the backend maps them to RAWG endpoints).
const API_PATHS = {
  games: `${API_BASE_URL}${API_ENDPOINTS.games}`,
  genres: `${API_BASE_URL}${API_ENDPOINTS.genres}`,
  platforms: `${API_BASE_URL}${API_ENDPOINTS.platforms}`,
} as const

// Resolver answering with `results` in the API's paginated response shape.
function paginated(results: unknown[], count?: number) {
  return () => HttpResponse.json(toPaginatedResponse(results, count))
}

// Default handlers with neutral fixtures.
// A test overrides one with `server.use(http.get(API_PATHS.games, paginated([...])))`.
const handlers = [
  http.get(API_PATHS.games, paginated([createGame()])),
  http.get(API_PATHS.genres, paginated([createGenre()])),
  http.get(API_PATHS.platforms, paginated([createPlatform()])),
]

export { API_PATHS, handlers, paginated }
