import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithRouter } from '@/tests/utilities'

import { findPageHeading, setupIndexRoute } from './helpers'

// Decides, from the search params, whether the games page throws while
// rendering. Never throws by default
const crash = vi.hoisted(() => ({
  when: (_search: { genre?: string }): boolean => false,
}))

vi.mock('@/routes/-pages/games-page', async (importOriginal) => {
  const { GamesPage } =
    await importOriginal<typeof import('@/routes/-pages/games-page')>()
  const { useSearch } = await import('@tanstack/react-router')

  return {
    GamesPage: () => {
      const search = useSearch({ strict: false })
      if (crash.when(search)) throw new Error('Games page crashed')
      return <GamesPage />
    },
  }
})

const findErrorHeading = () =>
  screen.findByRole('heading', { name: 'Something went wrong' })

describe('routing error', () => {
  setupIndexRoute()

  beforeEach(() => {
    // React and the router log caught render errors; keep test output clean
    vi.spyOn(console, 'error').mockImplementation(vi.fn())
    vi.spyOn(console, 'warn').mockImplementation(vi.fn())
  })

  afterEach(() => {
    crash.when = () => false
  })

  it('shows the error view below the header, as the only main landmark', async () => {
    crash.when = () => true
    renderWithRouter('/')

    expect(await findErrorHeading()).toBeInTheDocument()
    expect(screen.getByText('Games page crashed')).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getAllByRole('main')).toHaveLength(1)
  })

  it('renders the page again on retry, without a page reload', async () => {
    const user = userEvent.setup()
    crash.when = () => true
    renderWithRouter('/')
    await findErrorHeading()

    crash.when = () => false
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await findPageHeading('All Games')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Something went wrong' }),
    ).not.toBeInTheDocument()
  })

  it('goes back to the games when clicking "Back to games"', async () => {
    const user = userEvent.setup()
    crash.when = ({ genre }) => genre !== undefined
    const { router } = renderWithRouter('/?genre=action')

    await findErrorHeading()
    await user.click(screen.getByRole('link', { name: /back to games/i }))

    expect(await findPageHeading('All Games')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(router.state.location.searchStr).toBe('')
  })
})
