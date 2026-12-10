import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it, onTestFinished } from 'vitest'

import { EMPTY_GAME_QUERY } from '@/features/games/utilities'
import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import { createGame, RenderWithProvider } from '@/tests/utilities'

import { GamesResults } from './games-results'

function renderGamesResults() {
  return render(
    <GamesResults gameQuery={EMPTY_GAME_QUERY} isPending={false} />,
    { wrapper: RenderWithProvider },
  )
}

function querySkeleton(container: HTMLElement) {
  return container.querySelector('[data-slot="skeleton"]')
}

describe('GamesResults', () => {
  it('shows the error with a retry action when the request fails', async () => {
    server.use(
      http.get(API_PATHS.games, () => new HttpResponse(null, { status: 500 })),
    )

    renderGamesResults()

    expect(await screen.findByText("Couldn't load games.")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('shows an empty state when no game matches', async () => {
    server.use(http.get(API_PATHS.games, paginated([])))

    renderGamesResults()

    expect(await screen.findByText('No games found.')).toBeInTheDocument()
  })

  it('shows skeletons until a delayed response resolves', async () => {
    // The response waits for the test to release it, so the loading state is
    // asserted deterministically instead of racing a timer.
    let release!: () => void
    const released = new Promise<void>((resolve) => {
      release = resolve
    })
    // Never leave the request hanging, even if an assertion fails first.
    onTestFinished(() => {
      release()
    })
    const respond = paginated([createGame({ name: 'Portal 2' })])
    server.use(
      http.get(API_PATHS.games, async () => {
        await released
        return respond()
      }),
    )

    const { container } = renderGamesResults()

    expect(querySkeleton(container)).not.toBeNull()
    expect(screen.queryByText('Portal 2')).not.toBeInTheDocument()

    release()

    expect(await screen.findByText('Portal 2')).toBeInTheDocument()
    expect(querySkeleton(container)).toBeNull()
  })
})
