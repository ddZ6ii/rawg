import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { CountdownButton } from './countdown-button'

describe('CountdownButton', () => {
  it('shows the seconds left and ignores clicks while waiting', () => {
    const onClick = vi.fn()
    render(
      <CountdownButton secondsLeft={30} onClick={onClick}>
        Retry
      </CountdownButton>,
    )

    const button = screen.getByRole('button', { name: 'Retry (30s)' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    // Not `disabled`: it must stay focusable
    expect(button).toBeEnabled()

    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('works as a plain button once the wait is over', () => {
    const onClick = vi.fn()
    render(
      <CountdownButton secondsLeft={0} onClick={onClick}>
        Retry
      </CountdownButton>,
    )

    const button = screen.getByRole('button', { name: 'Retry' })
    expect(button).toHaveAttribute('aria-disabled', 'false')

    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('ignores clicks without a countdown when aria-disabled is passed', () => {
    const onClick = vi.fn()
    render(
      <CountdownButton secondsLeft={0} aria-disabled onClick={onClick}>
        Loading…
      </CountdownButton>,
    )

    const button = screen.getByRole('button', { name: 'Loading…' })
    expect(button).toHaveAttribute('aria-disabled', 'true')

    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
