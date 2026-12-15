import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it, vi } from 'vitest'

import { EMPTY_GAME_QUERY } from '@/features/games/utilities'
import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import { createGame, createGate, RenderWithProvider } from '@/tests/utilities'

import { GamesResults } from './games-results'

function renderGamesResults() {
  return render(
    <GamesResults
      gameQuery={EMPTY_GAME_QUERY}
      isPending={false}
      onClearFiltersAndSearch={vi.fn()}
    />,
    { wrapper: RenderWithProvider },
  )
}

function querySkeleton(container: HTMLElement) {
  return container.querySelector('[data-slot="skeleton"]')
}

describe('GamesResults', () => {
  it('shows the error with a retry action when the request fails', async () => {
    // React logs errors caught by the error boundary; keep test output clean
    vi.spyOn(console, 'error').mockImplementation(vi.fn())
    server.use(
      http.get(API_PATHS.games, () => new HttpResponse(null, { status: 500 })),
    )

    renderGamesResults()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t load games',
    )
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('shows an empty state when no game matches', async () => {
    server.use(http.get(API_PATHS.games, paginated([])))

    renderGamesResults()

    expect(await screen.findByText('No games found.')).toBeInTheDocument()
  })

  it('shows skeletons until a delayed response resolves', async () => {
    const gate = createGate()
    const respond = paginated([createGame({ name: 'Portal 2' })])
    server.use(
      http.get(API_PATHS.games, async () => {
        await gate.released
        return respond()
      }),
    )

    const { container } = renderGamesResults()

    expect(querySkeleton(container)).not.toBeNull()
    expect(screen.queryByText('Portal 2')).not.toBeInTheDocument()

    gate.release()

    expect(await screen.findByText('Portal 2')).toBeInTheDocument()
    expect(querySkeleton(container)).toBeNull()
  })
})
