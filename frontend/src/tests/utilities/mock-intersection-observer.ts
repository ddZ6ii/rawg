import { act } from '@testing-library/react'
import { vi } from 'vitest'

/**
 * Mocks `IntersectionObserver` with an "in range" state the test controls,
 * shared by every observed element and `false` at first. Returns `setInRange`,
 * which notifies the active observers when the state changes. Like a browser,
 * an observer also reports the current state shortly after `observe()`, never
 * during it. Call it before rendering; it's undone after each test.
 *
 * @example
 * const { setInRange } = mockIntersectionObserver()
 * render(<InfiniteScrollFooter gameQuery={gameQuery} isPending={false} />)
 * setInRange(true) // the footer comes into range: the next Page is requested
 */
export function mockIntersectionObserver() {
  let inRange = false
  const observers = new Set<MockObserver>()

  class MockObserver implements IntersectionObserver {
    readonly #callback: IntersectionObserverCallback
    readonly #lastReported = new Map<Element, boolean | undefined>()
    readonly root = null
    readonly rootMargin = ''
    readonly scrollMargin = ''
    readonly thresholds = []

    constructor(callback: IntersectionObserverCallback) {
      this.#callback = callback
    }

    observe(target: Element) {
      if (this.#lastReported.has(target)) return

      this.#lastReported.set(target, undefined)
      observers.add(this) // so setInRange can reach it
      queueMicrotask(() => {
        this.report()
      })
    }

    disconnect() {
      this.#lastReported.clear()
      observers.delete(this)
    }

    report() {
      const targets = [...this.#lastReported]
        .filter(([, state]) => state !== inRange)
        .map(([target]) => target)

      if (!targets.length) return

      for (const target of targets) {
        this.#lastReported.set(target, inRange)
      }

      const entries = targets.map(
        (target) =>
          ({ target, isIntersecting: inRange }) as IntersectionObserverEntry,
      )
      this.#callback(entries, this)
    }

    unobserve(target: Element) {
      this.#lastReported.delete(target)
    }

    takeRecords(): IntersectionObserverEntry[] {
      return []
    }
  }

  // Not `MockObserver` itself: Vitest would construct it with the spy's
  // prototype, and the instance would have none of its methods
  vi.spyOn(window, 'IntersectionObserver').mockImplementation(
    function (callback) {
      return new MockObserver(callback)
    },
  )

  return {
    setInRange: (next: boolean) => {
      inRange = next
      act(() => {
        for (const observer of [...observers]) {
          observer.report()
        }
      })
    },
  }
}
