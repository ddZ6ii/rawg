import { afterAll, afterEach, beforeAll, expect } from 'vitest'

import { cache } from '../lib/cache.js'
import { server } from './msw/server.js'

// ---------------------------------------------------------------------------
// API mocking (MSW)
// ---------------------------------------------------------------------------

// Throwing in `onUnhandledFrame` blocks unhandled RAWG requests, but the app
// catches failed requests (`errorHandler`) and turns them into a 5xx, so a test
// expecting an error status would still pass. Record each unhandled request and
// fail the test in `afterEach` instead.
// A request can fire after its test ended (e.g. one the test didn't await) and
// then fails the next test, so each record names the test that was running when
// it fired.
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
      // `defaults.error()` only prints: without a throw, MSW lets the request through
      throw new Error('Blocked: no MSW handler for this request')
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
