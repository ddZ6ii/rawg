import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { mockIntersectionObserver } from '@/tests/utilities'

import { useOnIntersect } from './use-on-intersect'

type Props = Parameters<typeof useOnIntersect>[1]

function setup({ enabled = true } = {}) {
  const { setInRange } = mockIntersectionObserver()
  const onIntersect = vi.fn()
  const ref = { current: document.createElement('div') }
  const initialProps: Props = { enabled, onIntersect }
  const hook = renderHook(
    ({ rootMargin = '10px', ...props }) => {
      useOnIntersect(ref, { rootMargin, ...props })
    },
    { initialProps },
  )
  return { ...hook, onIntersect, setInRange }
}

describe('useOnIntersect', () => {
  it('calls onIntersect when the element comes into range', () => {
    const { onIntersect, setInRange } = setup()
    expect(onIntersect).not.toHaveBeenCalled()

    setInRange(true)

    expect(onIntersect).toHaveBeenCalledOnce()
  })

  it('does not call onIntersect when the first report is out of range', () => {
    const { onIntersect, setInRange } = setup()

    setInRange(false) // delivers the first report now, instead of in a microtask

    expect(onIntersect).not.toHaveBeenCalled()
  })

  it('does not observe while disabled', () => {
    const { onIntersect, setInRange } = setup({ enabled: false })

    setInRange(true)

    expect(window.IntersectionObserver).not.toHaveBeenCalled()
    expect(onIntersect).not.toHaveBeenCalled()
  })

  it('calls onIntersect again when re-enabled while still in range', async () => {
    const { onIntersect, rerender, setInRange } = setup()

    setInRange(true)

    expect(onIntersect).toHaveBeenCalledOnce()

    rerender({ enabled: false, onIntersect })
    rerender({ enabled: true, onIntersect })

    expect(onIntersect).toHaveBeenCalledOnce() // the new observer hasn't reported yet

    await act(() => Promise.resolve()) // flush its first report

    expect(onIntersect).toHaveBeenCalledTimes(2)
  })

  it('stops calling onIntersect once disabled', () => {
    const { onIntersect, rerender, setInRange } = setup()

    rerender({ enabled: false, onIntersect })
    setInRange(true)

    expect(onIntersect).not.toHaveBeenCalled()
  })

  it('stops calling onIntersect when unmounted', () => {
    const { onIntersect, unmount, setInRange } = setup()

    unmount()
    setInRange(true)

    expect(onIntersect).not.toHaveBeenCalled()
  })

  it('calls the latest onIntersect without recreating the observer on re-render', () => {
    const { onIntersect: onIntersect1, rerender, setInRange } = setup()

    setInRange(true)

    const onIntersect2 = vi.fn()
    rerender({ enabled: true, onIntersect: onIntersect2 })
    setInRange(false) // observers only report changes: leave, then re-enter
    setInRange(true)

    expect(window.IntersectionObserver).toHaveBeenCalledOnce()
    expect(onIntersect1).toHaveBeenCalledOnce()
    expect(onIntersect2).toHaveBeenCalledOnce()
  })

  it('observes with `rootMargin`', () => {
    setup()

    expect(window.IntersectionObserver).toHaveBeenCalledWith(
      expect.any(Function),
      { rootMargin: '10px' },
    )
  })

  it('observes again when `rootMargin` changes', () => {
    const { onIntersect, rerender } = setup()

    rerender({ enabled: true, onIntersect, rootMargin: '20px' })

    expect(window.IntersectionObserver).toHaveBeenCalledTimes(2)
    expect(window.IntersectionObserver).toHaveBeenLastCalledWith(
      expect.any(Function),
      { rootMargin: '20px' },
    )
  })
})
