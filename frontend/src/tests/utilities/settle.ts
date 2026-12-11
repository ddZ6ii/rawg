import { act } from '@testing-library/react'

/** Lets a navigation, scroll or commit that shouldn't happen get the chance to. */
export async function settle(ms = 50) {
  await act(() => new Promise((resolve) => setTimeout(resolve, ms)))
}
