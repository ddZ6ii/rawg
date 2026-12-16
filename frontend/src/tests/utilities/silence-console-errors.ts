import { vi } from 'vitest'

/**
 * Silences `console.error` for the rest of the test, e.g. React logging an
 * error caught by an error boundary. The setup restores it after each test.
 */
export function silenceConsoleErrors() {
  return vi.spyOn(console, 'error').mockImplementation(vi.fn())
}
