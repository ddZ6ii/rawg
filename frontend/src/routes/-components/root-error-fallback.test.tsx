import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { reloadPage } from '@/shared/utilities/reload-page'

import { RootErrorFallback } from './root-error-fallback'

vi.mock('@/shared/utilities/reload-page', () => ({ reloadPage: vi.fn() }))

describe('RootErrorFallback', () => {
  it('renders the error view', () => {
    render(
      <RootErrorFallback
        error={new Error('boom')}
        resetErrorBoundary={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Something went wrong' }),
    ).toBeInTheDocument()
  })

  it('reloads the page on retry, without resetting the boundary', async () => {
    const user = userEvent.setup()
    const resetErrorBoundary = vi.fn()
    render(
      <RootErrorFallback
        error={new Error('boom')}
        resetErrorBoundary={resetErrorBoundary}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Reload page' }))

    expect(reloadPage).toHaveBeenCalledOnce()
    expect(resetErrorBoundary).not.toHaveBeenCalled()
  })

  it('offers no link: it renders outside the router', () => {
    render(
      <RootErrorFallback
        error={new Error('boom')}
        resetErrorBoundary={vi.fn()}
      />,
    )

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
