import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { GAMES_PAGE_SIZE } from '@/features/games/utilities'
import { API_PATHS, paginatedPages } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import {
  createGames,
  gameItems,
  mockIntersectionObserver,
  renderWithRouter,
  settle,
  trackGamesRequests,
} from '@/tests/utilities'

import { genreButton, goBack, setupIndexRoute } from './helpers'

const GAMES_COUNT = GAMES_PAGE_SIZE + 6
const LAST_CELESTE = `Celeste ${String(GAMES_COUNT)}`

/**
 * Answers the games requests one page at a time: "Doom 1", "Doom 2"… for the
 * Action genre (id 4), "Celeste 1", "Celeste 2"… otherwise.
 */
function mockPagedGamesByGenre() {
  const respondWithDoom = paginatedPages(createGames(GAMES_COUNT, 'Doom'))
  const respondWithCeleste = paginatedPages(createGames(GAMES_COUNT, 'Celeste'))
  server.use(
    http.get(API_PATHS.games, ({ request }) =>
      new URL(request.url).searchParams.get('genres') === '4'
        ? respondWithDoom({ request })
        : respondWithCeleste({ request }),
    ),
  )
}

describe('/', () => {
  setupIndexRoute()

  describe('infinite scroll', () => {
    it('requests the next page on scroll, without changing the address', async () => {
      mockPagedGamesByGenre()
      const { setInRange } = mockIntersectionObserver()
      const requests = trackGamesRequests()
      const { router } = renderWithRouter('/')
      await screen.findByRole('heading', { name: 'Celeste 1' })

      setInRange(true)
      await screen.findByRole('heading', { name: LAST_CELESTE })
      await settle()

      expect(requests.map((params) => params.get('page'))).toEqual(['1', '2'])
      expect(router.state.location.href).toBe('/')
    })

    it('starts again at the first page when the Game query changes', async () => {
      mockPagedGamesByGenre()
      const user = userEvent.setup()
      const { setInRange } = mockIntersectionObserver()
      renderWithRouter('/')
      await screen.findByRole('heading', { name: 'Celeste 1' })

      setInRange(true)
      setInRange(false)
      await screen.findByRole('heading', { name: LAST_CELESTE })
      const requests = trackGamesRequests()

      await user.click(genreButton('Action'))
      await screen.findByRole('heading', { name: 'Doom 1' })
      await settle()

      expect(gameItems()).toHaveLength(GAMES_PAGE_SIZE)
      expect(
        requests.map((params) => [params.get('genres'), params.get('page')]),
      ).toEqual([['4', '1']])
    })

    it('restores every loaded page from the cache on Back', async () => {
      mockPagedGamesByGenre()
      const user = userEvent.setup()
      const { setInRange } = mockIntersectionObserver()
      const { router } = renderWithRouter('/')

      await screen.findByRole('heading', { name: 'Celeste 1' })
      setInRange(true)
      setInRange(false)
      await screen.findByRole('heading', { name: LAST_CELESTE })
      await user.click(genreButton('Action'))
      await screen.findByRole('heading', { name: 'Doom 1' })
      const requests = trackGamesRequests()

      goBack(router)

      await waitFor(() => {
        expect(router.state.location.href).toBe('/')
      })
      expect(
        await screen.findByRole('heading', { name: LAST_CELESTE }),
      ).toBeInTheDocument()
      expect(gameItems()).toHaveLength(GAMES_COUNT)
      await settle()
      expect(requests).toEqual([])
    })
  })
})
