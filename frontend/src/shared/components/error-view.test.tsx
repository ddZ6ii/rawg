import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ErrorView } from './error-view'

describe('ErrorView', () => {
  it('renders a single main landmark with the heading and the error message', () => {
    render(<ErrorView error={new Error('boom')} onRetry={vi.fn()} />)

    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument()
    // Tests run in development mode, where the raw message shows
    expect(screen.getByText('boom')).toBeInTheDocument()
  })

  it('shows a non-Error value as text', () => {
    render(<ErrorView error="plain failure" onRetry={vi.fn()} />)

    expect(screen.getByText('plain failure')).toBeInTheDocument()
  })

  it('calls onRetry when clicking the retry button', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <ErrorView
        error={new Error('boom')}
        onRetry={onRetry}
        retryLabel="Again"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Again' }))

    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('renders the extra actions', () => {
    render(
      <ErrorView
        error={new Error('boom')}
        onRetry={vi.fn()}
        actions={<a href="/">Home</a>}
      />,
    )

    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument()
  })
})
