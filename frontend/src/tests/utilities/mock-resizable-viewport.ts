import { act } from '@testing-library/react'
import { vi } from 'vitest'

/**
 * Mocks `matchMedia` with a viewport that can change mid-test, unlike
 * `setViewportWidth`. Returns `resize`, which notifies the `change` listeners
 * so `useIsMobile` switches the layout.
 *
 * @example
 * const resize = mockResizableViewport(1024)
 * renderWithRouter('/')
 * resize(390) // the page re-renders with the mobile layout
 */
export function mockResizableViewport(initialWidth: number) {
  let width = initialWidth
  const listeners = new Set<() => void>()

  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    const maxWidth = /max-width:\s*(\d+)px/.exec(query)?.[1]
    return {
      get matches() {
        return maxWidth !== undefined && width <= Number(maxWidth)
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_: string, listener: () => void) => {
        listeners.add(listener)
      },
      removeEventListener: (_: string, listener: () => void) => {
        listeners.delete(listener)
      },
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList
  })

  return function resize(nextWidth: number) {
    width = nextWidth
    act(() => {
      listeners.forEach((listener) => {
        listener()
      })
    })
  }
}
