import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, vi } from 'vitest'

import { server } from '@/tests/msw/server'

// ---------------------------------------------------------------------------
// Browser APIs missing from jsdom
// ---------------------------------------------------------------------------

// jsdom doesn't implement window.matchMedia — mock it so UI libraries don't throw
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// jsdom doesn't implement these — Radix's Select calls them when opening/interacting
window.HTMLElement.prototype.scrollIntoView = vi.fn()
window.HTMLElement.prototype.hasPointerCapture = vi.fn()
window.HTMLElement.prototype.releasePointerCapture = vi.fn()

// jsdom doesn't implement window.scrollTo (it only logs "Not implemented"):
// the router calls it to reset the scroll to the top on every navigation
window.scrollTo = vi.fn()

// Vaul (Drawer) captures the pointer while dragging, and reads the computed
// transform as `transform || webkitTransform || mozTransform`. jsdom computes
// `transform` as '' so the chain ends on undefined: end it on 'none' instead.
window.HTMLElement.prototype.setPointerCapture = vi.fn()
Object.defineProperty(CSSStyleDeclaration.prototype, 'mozTransform', {
  configurable: true,
  get: () => 'none',
})

// jsdom doesn't implement ResizeObserver — mock it so Radix UI components
// (e.g. Select, Popover) don't throw when measuring content
window.ResizeObserver = class implements ResizeObserver {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

// jsdom doesn't implement IntersectionObserver — mock it so components using it don't throw
window.IntersectionObserver = class implements IntersectionObserver {
  root = null
  rootMargin = ''
  scrollMargin = ''
  thresholds = []
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
  takeRecords = vi.fn(() => [])
}

// ---------------------------------------------------------------------------
// API mocking (MSW)
// ---------------------------------------------------------------------------

// Throwing in `onUnhandledFrame` blocks the request, but the app catches failed
// requests (query error state, error boundaries), so the test would still
// pass. Record each unhandled request and fail the test in `afterEach` instead.
// A request can fire after its test ended (e.g. a late refetch) and then fails
// the next test, so each record names the test that was running when it fired.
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

// Isolate each test: unmount rendered trees, clear mock calls, drop per-test
// MSW overrides (server.use) and every `server.events` listener (so a test can
// count requests without cleaning up, but a listener can't outlive its test),
// then fail the test if it made an unhandled request.
afterEach(async () => {
  cleanup()
  vi.clearAllMocks()
  vi.restoreAllMocks()
  server.resetHandlers()
  server.events.removeAllListeners()

  await assertNoUnhandledRequests()
})

// A request fired after the file's last test (e.g. a late refetch) has no next
// afterEach to report it: check once more before closing the server.
afterAll(async () => {
  try {
    await assertNoUnhandledRequests()
  } finally {
    server.close()
  }
})
