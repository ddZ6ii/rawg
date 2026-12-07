// Unlike `:focus-visible`, which browsers carry over when code moves focus
// (e.g. a menu returning focus to its trigger after a mouse pick)
let lastInput: 'keyboard' | 'pointer' = 'pointer'

document.addEventListener('keydown', () => (lastInput = 'keyboard'), true)
document.addEventListener('pointerdown', () => (lastInput = 'pointer'), true)

/** Whether the latest user input was a key press rather than a pointer press. */
export function isKeyboardInput() {
  return lastInput === 'keyboard'
}
