import { onTestFinished } from 'vitest'

/**
 * A promise the test resolves with `release()`, to hold a mocked response
 * and assert the loading state deterministically instead of racing a timer.
 * Released at the end of the test anyway, so a failed assertion never leaves
 * a request hanging. Call it inside a test.
 */
export function createGate() {
  let release!: () => void
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  onTestFinished(() => {
    release()
  })
  return { release, released }
}
