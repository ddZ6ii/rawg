import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it, vi } from 'vitest'

import { API_PATHS } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import {
  createGate,
  renderWithRouter,
  settle,
  trackGamesRequests,
} from '@/tests/utilities'

import {
  findPageHeading,
  findSearchBox,
  genreButton,
  goBack,
  mockGamesByGenre,
  queryGamesSkeleton,
  searchBox,
  setupIndexRoute,
} from './helpers'

describe('/', () => {
  setupIndexRoute()

  describe('games prefetch', () => {
    it('fetches the games of a preloaded game query without navigating', async () => {
      const { router } = renderWithRouter('/')
      await screen.findByRole('heading', { name: 'Game' })
      const requests = trackGamesRequests()

      // A preload runs the loader without rendering the page, so only the
      // loader can send this request
      await router.preloadRoute({ to: '/', search: { genre: 'action' } })

      await waitFor(() => {
        expect(requests.map((params) => params.get('genres'))).toEqual(['4'])
      })
      expect(router.state.location.href).toBe('/')
    })

    it('sends one games request per game query when selecting a genre', async () => {
      mockGamesByGenre()
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      renderWithRouter('/')
      await screen.findByRole('heading', { name: 'Celeste' })

      await user.click(genreButton('Action'))
      await screen.findByRole('heading', { name: 'Doom' })
      // Give a duplicate fetch (loader and component not sharing a query) the
      // chance to go out
      await settle()

      expect(requests.map((params) => params.get('genres'))).toEqual([
        null,
        '4',
      ])
    })

    it('sends one games request per game query when typing a search term', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      const { router } = renderWithRouter('/')

      await user.type(await findSearchBox(), 'zel')
      await waitFor(() => {
        expect(router.state.location.search).toEqual({ search: 'zel' })
      })
      await user.type(searchBox(), 'da')
      await findPageHeading('All Games matching "zelda"')
      await screen.findByRole('heading', { name: 'Game' })
      await settle()

      expect(requests.map((params) => params.get('search'))).toEqual([
        null,
        'zel',
        'zelda',
      ])
    })

    it('sends no request and shows results at once when going Back to a cached game query', async () => {
      mockGamesByGenre()
      const user = userEvent.setup()
      const { router } = renderWithRouter('/')
      await screen.findByRole('heading', { name: 'Celeste' })
      await user.click(genreButton('Action'))
      await screen.findByRole('heading', { name: 'Doom' })
      const requests = trackGamesRequests()

      goBack(router)

      await waitFor(() => {
        expect(router.state.location.href).toBe('/')
      })
      expect(
        await screen.findByRole('heading', { name: 'Celeste' }),
      ).toBeInTheDocument()
      expect(queryGamesSkeleton()).toBeNull()
      await settle()
      // No request means the results came from the cache: without a fetch the
      // grid has nothing to suspend on, so it can't show a loading state
      expect(requests).toEqual([])
    })

    it('shows the grid skeleton on a cold deep link until the games arrive', async () => {
      const gate = createGate()
      mockGamesByGenre({ held: gate.released })

      renderWithRouter('/?genre=action')

      // The route renders without waiting for the games: no route pending
      // component, the page's own skeleton instead
      await waitFor(() => {
        expect(queryGamesSkeleton()).not.toBeNull()
      })
      expect(screen.queryByRole('heading', { name: 'Doom' })).toBeNull()

      gate.release()

      expect(
        await screen.findByRole('heading', { name: 'Doom' }),
      ).toBeInTheDocument()
      expect(queryGamesSkeleton()).toBeNull()
    })

    it('shows the games error in the page after a failed prefetch, with one request', async () => {
      // React logs errors caught by the error boundary; keep test output clean
      vi.spyOn(console, 'error').mockImplementation(vi.fn())
      server.use(
        http.get(
          API_PATHS.games,
          () => new HttpResponse(null, { status: 500 }),
        ),
      )
      const requests = trackGamesRequests()
      renderWithRouter('/')

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Couldn’t load games',
      )
      // The rest of the page still renders: the error stays in the results
      expect(await findPageHeading('All Games')).toBeInTheDocument()
      await settle()
      expect(requests).toHaveLength(1)
    })
  })
})
