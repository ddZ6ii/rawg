import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// jsdom doesn't implement ResizeObserver — mock it so Radix UI components
// (e.g. Select, Popover) don't throw when measuring content
window.ResizeObserver = class ResizeObserver {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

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

// Vaul (Drawer) captures the pointer while dragging, and reads the computed
// transform as `transform || webkitTransform || mozTransform`. jsdom computes
// `transform` as '' so the chain ends on undefined: end it on 'none' instead.
window.HTMLElement.prototype.setPointerCapture = vi.fn()
Object.defineProperty(CSSStyleDeclaration.prototype, 'mozTransform', {
  configurable: true,
  get: () => 'none',
})

// runs a clean after each test case (e.g. clearing jsdom)
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})
