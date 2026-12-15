import { onlineManager } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { GameQuery } from '@/features/games/types'
import { EMPTY_GAME_QUERY } from '@/features/games/utilities'
import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import {
  createGame,
  createGenre,
  RenderWithProvider,
  trackGamesRequests,
} from '@/tests/utilities'

import { GameGrid } from './game-grid'
import { GamesResults } from './games-results'
import { GamesResultsCount } from './games-results-count'

// Both components must share a single request through the query cache.
describe('GamesResultsCount + GameGrid', () => {
  it('share a single request and render the same response', async () => {
    server.use(
      http.get(
        API_PATHS.games,
        paginated([createGame({ name: 'Portal 2' })], 1234),
      ),
    )
    let gamesRequestCount = 0
    server.events.on('request:start', ({ request }) => {
      if (new URL(request.url).pathname === API_PATHS.games) gamesRequestCount++
    })

    render(
      <>
        <GamesResultsCount gameQuery={EMPTY_GAME_QUERY} />
        <GameGrid gameQuery={EMPTY_GAME_QUERY} />
      </>,
      { wrapper: RenderWithProvider },
    )

    expect(
      await screen.findByText(`${(1234).toLocaleString()} results found`),
    ).toBeInTheDocument()
    expect(screen.getByText('Portal 2')).toBeInTheDocument()
    expect(gamesRequestCount).toBe(1)
  })
})

/** Holds the Game query in state, as `useGameQuery` does in the URL. */
function StatefulGamesResults({ initialQuery }: { initialQuery: GameQuery }) {
  const [gameQuery, setGameQuery] = useState(initialQuery)

  return (
    <GamesResults
      gameQuery={gameQuery}
      isPending={false}
      onClearFiltersAndSearch={() => {
        setGameQuery({ ...EMPTY_GAME_QUERY, sortOrder: gameQuery.sortOrder })
      }}
    />
  )
}

function renderGamesResults(initialQuery: GameQuery = EMPTY_GAME_QUERY) {
  return render(<StatefulGamesResults initialQuery={initialQuery} />, {
    wrapper: RenderWithProvider,
  })
}

function respondWithStatus(status: number) {
  server.use(
    http.get(API_PATHS.games, () => new HttpResponse(null, { status })),
  )
}

function setOnline(online: boolean) {
  act(() => {
    onlineManager.setOnline(online)
  })
}

const action = createGenre({ id: 4, name: 'Action', slug: 'action' })

describe('GamesResults error and offline states', () => {
  beforeEach(() => {
    // React logs errors caught by the error boundary; keep test output clean
    vi.spyOn(console, 'error').mockImplementation(vi.fn())
  })

  afterEach(() => {
    setOnline(true)
  })

  it('retries a server error from the error panel', async () => {
    respondWithStatus(500)
    const user = userEvent.setup()
    renderGamesResults()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Couldn’t load games')
    expect(alert).toHaveTextContent(
      'The server is having issues. Please try again shortly.',
    )

    server.use(
      http.get(API_PATHS.games, paginated([createGame({ name: 'Portal 2' })])),
    )
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Portal 2')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('offers no retry for a bad request', async () => {
    respondWithStatus(400)
    renderGamesResults()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong with that request.',
    )
    expect(
      screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument()
  })

  it('offers no clear action without a filter or search term', async () => {
    respondWithStatus(400)
    renderGamesResults()

    await screen.findByRole('alert')
    expect(
      screen.queryByRole('button', { name: 'Clear search and filters' }),
    ).not.toBeInTheDocument()
  })

  it('clears the filters and search term, keeping the sort order', async () => {
    server.use(
      http.get(API_PATHS.games, ({ request }) => {
        const params = new URL(request.url).searchParams
        return params.has('genres') || params.has('search')
          ? new HttpResponse(null, { status: 400 })
          : paginated([createGame({ name: 'Portal 2' })])()
      }),
    )
    const requests = trackGamesRequests()
    const user = userEvent.setup()
    renderGamesResults({
      ...EMPTY_GAME_QUERY,
      genre: action,
      search: 'zelda',
      sortOrder: '-rating',
    })

    await user.click(
      await screen.findByRole('button', { name: 'Clear search and filters' }),
    )

    expect(await screen.findByText('Portal 2')).toBeInTheDocument()
    const last = requests.at(-1)
    expect(last?.get('genres')).toBeNull()
    expect(last?.get('search')).toBeNull()
    expect(last?.get('ordering')).toBe('-rating')
  })

  it('shows the offline panel instead of a skeleton when offline before loading', async () => {
    setOnline(false)
    renderGamesResults()

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent('You’re offline')
    expect(status).toHaveTextContent(
      'Games will load automatically when you’re back online.',
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('keeps the results with a notice when going offline', async () => {
    server.use(
      http.get(API_PATHS.games, paginated([createGame({ name: 'Portal 2' })])),
    )
    renderGamesResults()
    await screen.findByText('Portal 2')

    setOnline(false)

    const status = screen.getByRole('status')

    expect(status).toHaveTextContent('You’re offline.')
    expect(status).toHaveTextContent(
      'Showing saved results. They’ll refresh when you’re back online.',
    )
    expect(
      within(screen.getByRole('list', { name: 'Games' })).getByText('Portal 2'),
    ).toBeInTheDocument()
  })

  it('loads the games once back online after a network error', async () => {
    server.use(http.get(API_PATHS.games, () => HttpResponse.error()))
    renderGamesResults()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Can’t reach the server. Check your connection.',
    )

    setOnline(false)
    expect(await screen.findByRole('status')).toHaveTextContent(
      'You’re offline',
    )

    server.use(
      http.get(API_PATHS.games, paginated([createGame({ name: 'Portal 2' })])),
    )
    setOnline(true)

    expect(await screen.findByText('Portal 2')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })
  })
})
