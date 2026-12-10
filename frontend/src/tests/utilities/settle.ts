import { act } from '@testing-library/react'

/** Lets a navigation or a scroll that shouldn't happen get the chance to. */
export async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
}
