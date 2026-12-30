import { onlineManager } from '@tanstack/react-query'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { Suspense, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { GameQuery } from '@/features/games/types'
import { EMPTY_GAME_QUERY, GAMES_PAGE_SIZE } from '@/features/games/utilities'
import { createQueryClient } from '@/query-client'
import { AppProviders } from '@/shared'
import { API_PATHS, paginated, paginatedPages } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import {
  advanceTimers,
  createGame,
  createGames,
  createGate,
  createGenre,
  gameItems,
  gamesRegion,
  mockIntersectionObserver,
  RenderWithProvider,
  requestedPages,
  settle,
  silenceConsoleErrors,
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
        <GamesResultsCount isPending={false} gameQuery={EMPTY_GAME_QUERY} />
        <GameGrid isPending={false} gameQuery={EMPTY_GAME_QUERY} />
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

function respondWithStatus(status: number, headers?: Record<string, string>) {
  server.use(
    http.get(
      API_PATHS.games,
      () => new HttpResponse(null, { status, headers }),
    ),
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
    silenceConsoleErrors()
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
    await user.click(screen.getByRole('button', { name: 'Retry' }))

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
      screen.queryByRole('button', { name: 'Retry' }),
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

    const status = screen.getByTestId('offline-notice')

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
      expect(screen.queryByText(/You’re offline/)).not.toBeInTheDocument()
    })
  })
})

const GAMES_COUNT = GAMES_PAGE_SIZE + 6
const LAST_GAME = `Game ${String(GAMES_COUNT)}`

/**
 * Answers the games requests one page at a time. Before answering page 2,
 * awaits `onPage2()`: return a response to answer with it instead.
 */
function mockPage2(onPage2: () => Promise<Response | undefined>) {
  const respondWithPage = paginatedPages(createGames(GAMES_COUNT))
  server.use(
    http.get(API_PATHS.games, async ({ request }) => {
      if (new URL(request.url).searchParams.get('page') === '2') {
        const response = await onPage2()
        if (response) return response
      }
      return respondWithPage({ request })
    }),
  )
}

/**
 * Delays a response like a real network. Await it in tests where the footer
 * stays in range: an instant answer can arrive before `isFetching` renders as
 * true, and the footer then never observes again.
 */
const networkDelay = () => new Promise((resolve) => setTimeout(resolve, 20))

/** Holds a response until the gate opens, then answers it as usual. */
const until = (released: Promise<void>) => async () => {
  await released
  return undefined
}

function renderPagedResults({ isPending = false } = {}) {
  const { setInRange } = mockIntersectionObserver()
  const view = render(
    <>
      <GamesResultsCount isPending={false} gameQuery={EMPTY_GAME_QUERY} />
      <GamesResults
        gameQuery={EMPTY_GAME_QUERY}
        isPending={isPending}
        onClearFiltersAndSearch={() => undefined}
      />
    </>,
    { wrapper: RenderWithProvider },
  )
  return { ...view, setInRange }
}

describe('GamesResults rate limits', () => {
  beforeEach(() => {
    silenceConsoleErrors()
    // shouldAdvanceTime: the clock also follows real time, or MSW and findBy* would hang
    vi.useFakeTimers({
      now: Date.UTC(2026, 11, 25, 12), // Dec 25, 12:00 UTC
      shouldAdvanceTime: true,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  /** Uses the production auto-retry rule, which `RenderWithProvider` turns off. */
  function renderWithAutoRetry() {
    return render(
      <AppProviders queryClient={createQueryClient()}>
        <Suspense fallback={null}>
          <StatefulGamesResults initialQuery={EMPTY_GAME_QUERY} />
        </Suspense>
      </AppProviders>,
    )
  }

  it('counts down on a 429 without auto-retrying, then lets the user retry', async () => {
    respondWithStatus(429, { 'Retry-After': '30' })
    const requests = trackGamesRequests()
    renderWithAutoRetry()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many requests. Please wait a moment and try again.',
    )
    // Not exactly 30s: the clock keeps running
    expect(
      screen.getByRole('button', { name: /^Retry \(\d+s\)$/ }),
    ).toHaveAttribute('aria-disabled', 'true')

    server.use(
      http.get(API_PATHS.games, paginated([createGame({ name: 'Portal 2' })])),
    )
    advanceTimers(30_000)
    expect(requests).toHaveLength(1)

    // findBy: under load, the clock can move before the countdown subscribes to it
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Portal 2')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(requests).toHaveLength(2)
  })

  it.each([
    ['daily-cap 503', 503],
    ['per-IP daily-limit 429', 429],
  ])('shows the reset time and no retry on the %s', async (_, status) => {
    respondWithStatus(status, { 'Retry-After': String(12 * 60 * 60) })
    const requests = trackGamesRequests()
    renderWithAutoRetry()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Daily limit reached. New searches will be available tomorrow after 12:00 AM.',
    )
    expect(
      screen.queryByRole('button', { name: /retry/i }),
    ).not.toBeInTheDocument()
    expect(requests).toHaveLength(1)
  })
})

describe('Infinite scroll', () => {
  afterEach(() => {
    setOnline(true)
  })

  it('requests nothing until the footer comes into range', async () => {
    server.use(
      http.get(API_PATHS.games, paginatedPages(createGames(GAMES_COUNT))),
    )
    const requests = trackGamesRequests()
    renderPagedResults()
    await screen.findByText('Game 1')

    await settle()

    expect(requestedPages(requests)).toEqual(['1'])
  })

  it('appends the next page when the footer comes into range', async () => {
    server.use(
      http.get(API_PATHS.games, paginatedPages(createGames(GAMES_COUNT))),
    )
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    expect(gameItems()).toHaveLength(GAMES_PAGE_SIZE)

    setInRange(true)

    expect(await screen.findByText(LAST_GAME)).toBeInTheDocument()
    expect(gameItems()).toHaveLength(GAMES_COUNT)
    expect(screen.getByText('Game 1')).toBeInTheDocument()
  })

  it('requests nothing more when the first page is the last', async () => {
    server.use(http.get(API_PATHS.games, paginatedPages(createGames(3))))
    const requests = trackGamesRequests()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 3')

    setInRange(true)
    await settle()

    expect(requestedPages(requests)).toEqual(['1'])
  })

  it('keeps the results count, and updates how many are shown', async () => {
    server.use(
      http.get(API_PATHS.games, paginatedPages(createGames(GAMES_COUNT))),
    )
    const { setInRange } = renderPagedResults()

    expect(
      await screen.findByText(`${String(GAMES_COUNT)} results found`),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        `Showing ${String(GAMES_PAGE_SIZE)} of ${String(GAMES_COUNT)} results`,
      ),
    ).toBeInTheDocument()

    setInRange(true)
    await screen.findByText(LAST_GAME)

    expect(
      screen.getByText(`${String(GAMES_COUNT)} results found`),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        `Showing ${String(GAMES_COUNT)} of ${String(GAMES_COUNT)} results`,
      ),
    ).toBeInTheDocument()
  })

  it('requests the next page once, however often the footer comes into range', async () => {
    const gate = createGate()
    mockPage2(until(gate.released))
    const requests = trackGamesRequests()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    setInRange(true)

    expect(await screen.findByText('Loading…')).toBeInTheDocument()

    setInRange(false)
    setInRange(true)
    await settle()
    gate.release()

    await screen.findByText(LAST_GAME)
    expect(requestedPages(requests)).toEqual(['1', '2'])
  })

  it('leaves the games undimmed while the next page loads', async () => {
    const gate = createGate()
    mockPage2(until(gate.released))
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    setInRange(true)

    expect(await screen.findByText('Loading…')).toBeInTheDocument()

    expect(gamesRegion()).toHaveAttribute('aria-busy', 'false')
  })

  it('dims the games while a new Game query loads', async () => {
    renderPagedResults({ isPending: true })

    await screen.findByText('Game')

    expect(gamesRegion()).toHaveAttribute('aria-busy', 'true')
  })

  it('shows a next-page error inline, keeps the games, and recovers on Retry', async () => {
    const gate = createGate()
    let page2Requests = 0
    mockPage2(async () => {
      page2Requests++
      if (page2Requests === 1) return new HttpResponse(null, { status: 500 })
      return until(gate.released)()
    })
    const user = userEvent.setup()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    setInRange(true)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t load more games.',
    )
    expect(gameItems()).toHaveLength(GAMES_PAGE_SIZE)

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    // isFetchNextPageError stays true until the retry settles: the error must hide meanwhile
    expect(await screen.findByText('Loading…')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    gate.release()

    expect(await screen.findByText(LAST_GAME)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('gives the reason and no Retry when retrying can’t help', async () => {
    mockPage2(() => Promise.resolve(new HttpResponse(null, { status: 404 })))
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    setInRange(true)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t load more games. We couldn’t find what you were looking for.',
    )
    expect(
      screen.queryByRole('button', { name: /retry/i }),
    ).not.toBeInTheDocument()
    expect(gameItems()).toHaveLength(GAMES_PAGE_SIZE)
  })

  it('loads the following pages while the footer stays in range, up to the last', async () => {
    const count = 2 * GAMES_PAGE_SIZE + 6
    const respondWithPage = paginatedPages(createGames(count))
    server.use(
      http.get(API_PATHS.games, async ({ request }) => {
        await networkDelay()
        return respondWithPage({ request })
      }),
    )
    const requests = trackGamesRequests()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    setInRange(true)

    expect(await screen.findByText(`Game ${String(count)}`)).toBeInTheDocument()
    await settle()
    expect(requestedPages(requests)).toEqual(['1', '2', '3'])
  })

  it('requests nothing after an error while the footer stays in range', async () => {
    mockPage2(async () => {
      await networkDelay()
      return new HttpResponse(null, { status: 500 })
    })
    const requests = trackGamesRequests()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    setInRange(true)
    await screen.findByRole('alert')
    await settle(150)

    expect(requestedPages(requests)).toEqual(['1', '2'])
  })

  it('requests nothing while a new Game query loads', async () => {
    server.use(
      http.get(API_PATHS.games, paginatedPages(createGames(GAMES_COUNT))),
    )
    const requests = trackGamesRequests()
    const { setInRange } = renderPagedResults({ isPending: true })
    await screen.findByText('Game 1')

    setInRange(true)
    await settle()

    expect(requestedPages(requests)).toEqual(['1'])
  })

  it('says the next page is waiting while offline, then loads it once back online', async () => {
    server.use(
      http.get(API_PATHS.games, paginatedPages(createGames(GAMES_COUNT))),
    )
    const requests = trackGamesRequests()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')

    setOnline(false)
    setInRange(true)

    expect(
      await screen.findByText(
        'You’re offline. More games will load when you’re back online.',
      ),
    ).toBeInTheDocument()
    expect(requestedPages(requests)).toEqual(['1'])

    setOnline(true)

    expect(await screen.findByText(LAST_GAME)).toBeInTheDocument()
    expect(requestedPages(requests)).toEqual(['1', '2'])
  })

  it('says the next page is waiting when retried offline, instead of the earlier error', async () => {
    let page2Requests = 0
    mockPage2(() => {
      page2Requests++
      return Promise.resolve(
        page2Requests === 1
          ? new HttpResponse(null, { status: 500 })
          : undefined,
      )
    })
    const user = userEvent.setup()
    const requests = trackGamesRequests()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')
    setInRange(true)
    const retryButton = await screen.findByRole('button', { name: 'Retry' })

    setOnline(false)
    await user.click(retryButton)

    // The error stays set until the retry settles: the offline message must win
    expect(
      await screen.findByText(
        'You’re offline. More games will load when you’re back online.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(requestedPages(requests)).toEqual(['1', '2'])

    setOnline(true)

    expect(await screen.findByText(LAST_GAME)).toBeInTheDocument()
    expect(requestedPages(requests)).toEqual(['1', '2', '2'])
  })

  it('moves focus to the count on Retry', async () => {
    const gate = createGate()
    let page2Requests = 0
    mockPage2(async () => {
      page2Requests++
      if (page2Requests === 1) return new HttpResponse(null, { status: 500 })
      return until(gate.released)()
    })
    const user = userEvent.setup()
    const { setInRange } = renderPagedResults()
    await screen.findByText('Game 1')
    setInRange(true)

    await user.click(await screen.findByRole('button', { name: 'Retry' }))

    // The button unmounts: without this, focus would fall back to <body>
    expect(await screen.findByText('Loading…')).toBeInTheDocument()
    expect(screen.getByText(/^Showing/)).toHaveFocus()
    gate.release()
    await screen.findByText(LAST_GAME)
  })
})
