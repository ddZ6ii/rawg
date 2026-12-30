import { API_PATHS } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'

/**
 * Records the query params of every games request, in order. Call it inside
 * a test: the setup removes `server.events` listeners after each test.
 */
function trackGamesRequests() {
  const requests: URLSearchParams[] = []
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url)
    if (url.pathname === API_PATHS.games) requests.push(url.searchParams)
  })
  return requests
}

/** The `page` param of each request recorded by `trackGamesRequests`. */
function requestedPages(requests: URLSearchParams[]) {
  return requests.map((params) => params.get('page'))
}

export { requestedPages, trackGamesRequests }
