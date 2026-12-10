import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import {
  createGame,
  createGenre,
  createPlatform,
  renderWithRouter,
  toPaginatedResponse,
} from '@/tests/utilities'

// Same ids and slugs as the static snapshots, so the background refetch that
// replaces the snapshot doesn't change which genre a slug resolves to
const action = createGenre({ id: 4, name: 'Action', slug: 'action' })
const rpg = createGenre({ id: 5, name: 'RPG', slug: 'role-playing-games-rpg' })
const pc = createPlatform({ id: 1, name: 'PC', slug: 'pc' })
const playstation = createPlatform({
  id: 2,
  name: 'PlayStation',
  slug: 'playstation',
})

/** Records the query params of every games request, in order. */
function trackGamesRequests() {
  const requests: URLSearchParams[] = []
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url)
    if (url.pathname === API_PATHS.games) requests.push(url.searchParams)
  })
  return requests
}

/** Makes `max-width` media queries match as if the viewport were `width`. */
function setViewportWidth(width: number) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    const maxWidth = /max-width:\s*(\d+)px/.exec(query)?.[1]
    return {
      matches: maxWidth !== undefined && width <= Number(maxWidth),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }
  })
}

/** Lets a navigation or a scroll that shouldn't happen get the chance to. */
async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
}

const pageHeading = () => screen.getByRole('heading', { level: 1 })
const genreButton = (name: string) => screen.getByRole('button', { name })
const findGenreButton = (name: string) => screen.findByRole('button', { name })
const gamesRegion = () =>
  screen.getByRole('list', { name: 'Games' }).closest('[aria-busy]')

describe('/', () => {
  beforeEach(() => {
    server.use(
      http.get(API_PATHS.genres, paginated([action, rpg])),
      http.get(API_PATHS.platforms, paginated([pc, playstation])),
    )
  })

  afterEach(() => {
    setViewportWidth(1024)
  })

  describe('UI elements are displayed', () => {
    it('shows the navbar', async () => {
      renderWithRouter('/')
      expect(
        await screen.findByRole('navigation', { name: /main/i }),
      ).toBeInTheDocument()
    })

    it('shows the games heading', async () => {
      renderWithRouter('/')
      expect(
        await screen.findByRole('heading', { name: /all games/i }),
      ).toBeInTheDocument()
    })

    it('shows the games results', async () => {
      server.use(
        http.get(API_PATHS.games, paginated([createGame({ name: 'Celeste' })])),
      )
      renderWithRouter('/')

      // The loading skeleton is a "Games" list too: wait for the game first
      const game = await screen.findByRole('heading', { name: 'Celeste' })
      expect(screen.getByRole('list', { name: /games/i })).toContainElement(
        game,
      )
    })
  })

  describe('genre in the URL', () => {
    describe('deep link', () => {
      it('selects the genre in the genre list and the page heading', async () => {
        renderWithRouter('/?genre=action')

        await waitFor(() => {
          expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
        })
        expect(genreButton('All Genres')).toHaveAttribute(
          'aria-pressed',
          'false',
        )
        expect(pageHeading()).toHaveTextContent('Action')
      })

      it('sends RAWG the genre id, never an unfiltered request', async () => {
        const requests = trackGamesRequests()
        renderWithRouter('/?genre=action')

        await screen.findByRole('heading', { name: 'Game' })

        // Grid and count share one request through the query cache
        expect(requests.map((params) => params.get('genres'))).toEqual(['4'])
      })

      it('shows the genre in the mobile drawer summary and picker', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        renderWithRouter('/?genre=action')

        const filtersButton = await screen.findByRole('button', {
          name: /^filters/i,
        })
        expect(filtersButton).toHaveAccessibleName('Filters, 1 active')

        await user.click(filtersButton)
        const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
        const genreRow = within(drawer).getByRole('button', { name: /^genre/i })
        expect(genreRow).toHaveTextContent('Action')

        await user.click(genreRow)
        const picker = await screen.findByRole('dialog', { name: 'Genre' })
        expect(
          within(picker).getByRole('button', { name: 'Action' }),
        ).toHaveAttribute('aria-pressed', 'true')
      })

      it('drops unknown search params and keeps the genre', async () => {
        const { router } = renderWithRouter(
          '/?genre=action&utm_source=newsletter',
        )

        await waitFor(() => {
          expect(router.state.location.searchStr).toBe('?genre=action')
        })
        expect(router.history.length).toBe(1)
        await waitFor(() => {
          expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
        })
      })
    })

    describe('selecting a genre', () => {
      it('writes the genre slug to the URL in a new history entry', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.click(await findGenreButton('Action'))

        await waitFor(() => {
          expect(router.state.location.href).toBe('/?genre=action')
        })
        expect(router.history.length).toBe(2)
        expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
      })

      it('writes the genre picked in the mobile drawer to the URL', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.click(
          await screen.findByRole('button', { name: /^filters/i }),
        )
        const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
        await user.click(
          within(drawer).getByRole('button', { name: /^genre/i }),
        )
        const picker = await screen.findByRole('dialog', { name: 'Genre' })
        await user.click(within(picker).getByRole('button', { name: 'RPG' }))

        await waitFor(() => {
          expect(router.state.location.href).toBe(
            '/?genre=role-playing-games-rpg',
          )
        })
      })

      it('restores the previous genre on Back and redoes it on Forward', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action')

        await user.click(await findGenreButton('RPG'))
        await waitFor(() => {
          expect(genreButton('RPG')).toHaveAttribute('aria-pressed', 'true')
        })

        act(() => {
          router.history.back()
        })
        await waitFor(() => {
          expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
        })
        expect(router.state.location.href).toBe('/?genre=action')
        expect(
          await screen.findByRole('heading', { level: 1, name: 'Action' }),
        ).toBeInTheDocument()

        act(() => {
          router.history.forward()
        })
        await waitFor(() => {
          expect(genreButton('RPG')).toHaveAttribute('aria-pressed', 'true')
        })
        expect(router.state.location.href).toBe(
          '/?genre=role-playing-games-rpg',
        )
      })

      it('leaves a bare "/" for "All Genres"', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action')

        await waitFor(() => {
          expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
        })
        await user.click(genreButton('All Genres'))

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        expect(router.history.length).toBe(2)
        expect(
          await screen.findByRole('heading', { level: 1, name: 'All Games' }),
        ).toBeInTheDocument()
      })

      it('does nothing when the current genre is selected again', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action')

        await waitFor(() => {
          expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
        })
        await screen.findByRole('heading', { name: 'Game' })
        // Same object while nothing navigates, even with replace
        const location = router.history.location
        const scrollTo = vi.spyOn(window, 'scrollTo')
        scrollTo.mockClear()

        await user.click(genreButton('Action'))
        await settle()

        expect(router.history.location).toBe(location)
        expect(router.history.length).toBe(1)
        expect(scrollTo).not.toHaveBeenCalled()
      })

      it('scrolls to the top on change, Back and Forward', async () => {
        // window.scrollTo is stubbed in the test setup. The router resets the
        // scroll on each navigation with `{ top: 0, left: 0, behavior }`
        const scrollTo = vi.spyOn(window, 'scrollTo')
        const expectScrolledToTop = () =>
          waitFor(() => {
            expect(scrollTo).toHaveBeenCalledWith(
              expect.objectContaining({ top: 0 }),
            )
          })
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')
        await findGenreButton('Action')
        scrollTo.mockClear()

        await user.click(genreButton('Action'))
        await waitFor(() => {
          expect(router.state.location.href).toBe('/?genre=action')
        })
        await expectScrolledToTop()

        scrollTo.mockClear()
        act(() => {
          router.history.back()
        })
        await waitFor(() => {
          expect(genreButton('All Genres')).toHaveAttribute(
            'aria-pressed',
            'true',
          )
        })
        await expectScrolledToTop()

        scrollTo.mockClear()
        act(() => {
          router.history.forward()
        })
        await waitFor(() => {
          expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
        })
        await expectScrolledToTop()
      })

      it('updates the URL and controls at once, keeping previous results dimmed until new ones load', async () => {
        let release: () => void = () => undefined
        const actionGamesGate = new Promise<void>((resolve) => {
          release = resolve
        })
        server.use(
          http.get(API_PATHS.games, async ({ request }) => {
            if (new URL(request.url).searchParams.get('genres') === '4') {
              await actionGamesGate
              return HttpResponse.json(
                toPaginatedResponse([createGame({ id: 2, name: 'Doom' })]),
              )
            }
            return HttpResponse.json(
              toPaginatedResponse([createGame({ id: 1, name: 'Celeste' })]),
            )
          }),
        )
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')
        await screen.findByRole('heading', { name: 'Celeste' })

        await user.click(genreButton('Action'))

        // Before the response: address and controls already updated...
        await waitFor(() => {
          expect(router.state.location.href).toBe('/?genre=action')
        })
        expect(genreButton('Action')).toHaveAttribute('aria-pressed', 'true')
        // ...while the previous results and title stay, dimmed
        expect(
          screen.getByRole('heading', { name: 'Celeste' }),
        ).toBeInTheDocument()
        expect(pageHeading()).toHaveTextContent('All Games')
        expect(gamesRegion()).toHaveAttribute('aria-busy', 'true')

        release()

        expect(
          await screen.findByRole('heading', { name: 'Doom' }),
        ).toBeInTheDocument()
        expect(pageHeading()).toHaveTextContent('Action')
        expect(gamesRegion()).toHaveAttribute('aria-busy', 'false')
      })
    })

    describe('invalid values', () => {
      it.each([
        ['a malformed value', 'Bad!'],
        ['an unknown slug', 'unknown'],
      ])('drops %s, replacing the history entry', async (_, genre) => {
        const requests = trackGamesRequests()
        const { router } = renderWithRouter(`/?genre=${genre}`)

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        expect(router.history.length).toBe(1)
        expect(
          await screen.findByRole('heading', { level: 1, name: 'All Games' }),
        ).toBeInTheDocument()
        expect(genreButton('All Genres')).toHaveAttribute(
          'aria-pressed',
          'true',
        )

        await screen.findByRole('heading', { name: 'Game' })
        expect(requests.some((params) => params.has('genres'))).toBe(false)
      })
    })
  })

  // Platform, Search term and Sort order stay in memory until their own
  // tickets. These cover what the router-backed useGameQuery must keep doing.
  describe('game query kept in memory', () => {
    it('filters by the selected platform', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      renderWithRouter('/')

      await user.click(
        await screen.findByRole('combobox', { name: 'Platform' }),
      )
      await user.click(await screen.findByRole('option', { name: 'PC' }))

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'All Games for PC',
        }),
      ).toBeInTheDocument()
      expect(requests.at(-1)?.get('parent_platforms')).toBe('1')
    })

    it('sorts by the selected sort order', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      renderWithRouter('/')

      await user.click(
        await screen.findByRole('combobox', { name: 'Order By' }),
      )
      await user.click(await screen.findByRole('option', { name: 'Name' }))

      await waitFor(() => {
        expect(requests.at(-1)?.get('ordering')).toBe('name')
      })
    })

    it('searches for the typed term', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      renderWithRouter('/')

      await user.type(
        await screen.findByRole('searchbox', { name: 'Search' }),
        'zelda',
      )

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'All Games matching "zelda"',
        }),
      ).toBeInTheDocument()
      expect(requests.at(-1)?.get('search')).toBe('zelda')
    })

    it('keeps the platform, search term and sort order when the genre changes', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      renderWithRouter('/')

      await user.click(
        await screen.findByRole('combobox', { name: 'Platform' }),
      )
      await user.click(await screen.findByRole('option', { name: 'PC' }))
      await user.click(screen.getByRole('combobox', { name: 'Order By' }))
      await user.click(await screen.findByRole('option', { name: 'Name' }))
      await user.type(
        screen.getByRole('searchbox', { name: 'Search' }),
        'zelda',
      )
      await screen.findByRole('heading', {
        level: 1,
        name: 'All Games for PC matching "zelda"',
      })

      await user.click(genreButton('Action'))

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Action for PC matching "zelda"',
        }),
      ).toBeInTheDocument()
      const lastRequest = requests.at(-1)
      expect(lastRequest?.get('genres')).toBe('4')
      expect(lastRequest?.get('parent_platforms')).toBe('1')
      expect(lastRequest?.get('ordering')).toBe('name')
      expect(lastRequest?.get('search')).toBe('zelda')
    })

    describe('clear filters', () => {
      it('clears the genre and platform but keeps the search term', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action')

        await user.type(
          await screen.findByRole('searchbox', { name: 'Search' }),
          'zelda',
        )
        await screen.findByRole('heading', {
          level: 1,
          name: 'Action matching "zelda"',
        })

        await user.click(screen.getByRole('button', { name: /^filters/i }))
        const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
        await user.click(
          within(drawer).getByRole('button', { name: /^platform/i }),
        )
        const picker = await screen.findByRole('dialog', { name: 'Platform' })
        await user.click(within(picker).getByRole('button', { name: 'PC' }))

        expect(
          await within(drawer).findByRole('button', {
            name: /^platform\s*pc/i,
          }),
        ).toBeInTheDocument()

        await user.click(
          within(drawer).getByRole('button', { name: 'Clear filters' }),
        )
        await user.click(within(drawer).getByRole('button', { name: 'Done' }))

        expect(
          await screen.findByRole('heading', {
            level: 1,
            name: 'All Games matching "zelda"',
          }),
        ).toBeInTheDocument()
        expect(router.state.location.href).toBe('/')
      })

      it('can be undone with Back', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action')

        await user.click(
          await screen.findByRole('button', { name: /^filters/i }),
        )
        const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
        await user.click(
          within(drawer).getByRole('button', { name: 'Clear filters' }),
        )
        await user.click(within(drawer).getByRole('button', { name: 'Done' }))

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        expect(router.history.length).toBe(2)

        act(() => {
          router.history.back()
        })

        await waitFor(() => {
          expect(router.state.location.href).toBe('/?genre=action')
        })
        expect(
          await screen.findByRole('heading', { level: 1, name: 'Action' }),
        ).toBeInTheDocument()
      })
    })
  })
})
