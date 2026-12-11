import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderWithRouter } from '@/tests/utilities'

describe('/nope invalid route', () => {
  it('shows the navbar', async () => {
    renderWithRouter('/nope')

    expect(
      await screen.findByRole('navigation', { name: /main/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /home/i })).toBeInTheDocument()
  })

  it('shows the 404', async () => {
    renderWithRouter('/nope')

    expect(
      await screen.findByRole('heading', { name: '404' }),
    ).toBeInTheDocument()
  })

  it('goes back to the games when clicking "Back to games"', async () => {
    const user = userEvent.setup()
    const { router } = renderWithRouter('/nope')

    await user.click(
      await screen.findByRole('link', { name: /back to games/i }),
    )

    expect(
      await screen.findByRole('heading', { name: /all games/i }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})
