import { fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { isKeyboardInput } from './last-input'

describe('isKeyboardInput', () => {
  it('is true after a key press', () => {
    fireEvent.keyDown(document.body, { key: 'Tab' })

    expect(isKeyboardInput()).toBe(true)
  })

  it('is false after a pointer press', () => {
    fireEvent.keyDown(document.body, { key: 'Tab' })
    fireEvent.pointerDown(document.body)

    expect(isKeyboardInput()).toBe(false)
  })
})
