import { afterAll, afterEach, beforeAll, expect } from 'vitest'

import { cache } from '../lib/cache.js'
import { server } from './msw/server.js'

// ---------------------------------------------------------------------------
// API mocking (MSW)
// ---------------------------------------------------------------------------

// An unhandled RAWG request errors, and errorHandler turns that into a 5xx, so
// a test expecting an error status would still pass. Record each unhandled
// request and fail the test in afterEach instead, naming the test it fired in.
const unhandledRequests: Promise<string>[] = []

/** Throws if any unhandled request was recorded since the last check. */
async function assertNoUnhandledRequests() {
  const messages = await Promise.all(unhandledRequests.splice(0))
  if (messages.length > 0) {
    throw new Error(`Unhandled request(s):\n${messages.join('\n')}`)
  }
}

// ---------------------------------------------------------------------------
// Test lifecycle
// ---------------------------------------------------------------------------

beforeAll(() => {
  server.listen({
    onUnhandledFrame({ frame, defaults }) {
      const testName = expect.getState().currentTestName ?? 'unknown test'
      unhandledRequests.push(
        frame
          .getUnhandledMessage()
          .then((message) => `${message}\n  (fired during: ${testName})`),
      )
      defaults.error()
    },
  })
})

// Isolate each test: drop per-test MSW overrides (server.use) and every
// `server.events` listener (so a test can count requests without cleaning up,
// but a listener can't outlive its test), and clear the response cache, which
// is module-level. Then fail the test if it made an unhandled request. Cleanup
// runs first, so a failing test can't leak into the next.
afterEach(async () => {
  server.resetHandlers()
  server.events.removeAllListeners()
  cache.clear()

  await assertNoUnhandledRequests()
})

// A request that settles after the file's last test has no next afterEach to
// report it: check once more before closing the server.
afterAll(async () => {
  try {
    await assertNoUnhandledRequests()
  } finally {
    server.close()
  }
})
