import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { createHttpError } from '@/tests/utilities'

import { InlineError } from './inline-error'

describe('InlineError', () => {
  it('announces which resource failed to load', () => {
    render(
      <InlineError
        error={createHttpError(500)}
        resource="genres"
        onRetry={vi.fn()}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load genres.')
  })

  it('retries when the error is retryable', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <InlineError
        error={createHttpError(500)}
        resource="platforms"
        onRetry={onRetry}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('offers no retry when retrying cannot help', () => {
    render(
      <InlineError
        error={createHttpError(400)}
        resource="genres"
        onRetry={vi.fn()}
      />,
    )

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
