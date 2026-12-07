import { fireEvent, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useLastInput } from './use-last-input'

describe('useLastInput', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reports no keyboard input before any key press', () => {
    const { result } = renderHook(() => useLastInput())

    expect(result.current()).toBe(false)
  })

  it('reports keyboard input after a key press', () => {
    const { result } = renderHook(() => useLastInput())

    fireEvent.keyDown(document.body, { key: 'Tab' })

    expect(result.current()).toBe(true)
  })

  it('reports pointer input after a pointer press', () => {
    const { result } = renderHook(() => useLastInput())

    fireEvent.keyDown(document.body, { key: 'Tab' })
    fireEvent.pointerDown(document.body)

    expect(result.current()).toBe(false)
  })

  it('removes its listeners on unmount', () => {
    const removeEventListener = vi.spyOn(document, 'removeEventListener')
    const { unmount } = renderHook(() => useLastInput())

    unmount()

    expect(removeEventListener).toHaveBeenCalledWith(
      'keydown',
      expect.any(Function),
      true,
    )
    expect(removeEventListener).toHaveBeenCalledWith(
      'pointerdown',
      expect.any(Function),
      true,
    )
  })
})
