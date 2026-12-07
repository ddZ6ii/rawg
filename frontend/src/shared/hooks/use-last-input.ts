import { useCallback, useEffect, useRef } from 'react'

/**
 * Tracks whether the latest key or pointer press came from the keyboard.
 * Unlike `:focus-visible`, which browsers carry over when code moves focus
 * (e.g. a menu returning focus to its trigger after a mouse pick).
 * @returns A stable `isKeyboardInput()` reading the latest press.
 */
export function useLastInput() {
  const lastInputRef = useRef<'keyboard' | 'pointer'>('pointer')

  useEffect(() => {
    const handleKeyDown = () => {
      lastInputRef.current = 'keyboard'
    }
    const handlePointerDown = () => {
      lastInputRef.current = 'pointer'
    }
    // Capture phase: record the press before any handler moves focus
    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('pointerdown', handlePointerDown, true)
    }
  }, [])

  return useCallback(() => lastInputRef.current === 'keyboard', [])
}
