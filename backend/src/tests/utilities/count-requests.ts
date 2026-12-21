import { server } from '../msw/server.js'

/**
 * Counts the outgoing requests whose URL starts with `url` and returns a
 * getter for the current count. Call it inside the test: the setup removes
 * every listener after each test.
 */
export function countRequests(url: string): () => number {
  let count = 0
  server.events.on('request:start', ({ request }) => {
    if (request.url.startsWith(url)) count++
  })
  return () => count
}
