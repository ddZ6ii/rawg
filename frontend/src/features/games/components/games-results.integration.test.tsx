import { render, screen } from '@testing-library/react'
import { http } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { EMPTY_GAME_QUERY } from '@/features/games/utilities'
import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import { createGame, RenderWithProvider } from '@/tests/utilities'

import { GameGrid } from './game-grid'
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
