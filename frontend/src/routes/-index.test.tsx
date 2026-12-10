import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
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
const platformSelect = () => screen.getByRole('combobox', { name: 'Platform' })
const findPlatformSelect = () =>
  screen.findByRole('combobox', { name: 'Platform' })
const sortSelect = () => screen.getByRole('combobox', { name: 'Order By' })
const findSortSelect = () => screen.findByRole('combobox', { name: 'Order By' })
const gamesRegion = () =>
  screen.getByRole('list', { name: 'Games' }).closest('[aria-busy]')

/** Opens the mobile filters drawer, then its platform picker. */
async function openMobilePlatformPicker(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: /^filters/i }))
  const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
  await user.click(within(drawer).getByRole('button', { name: /^platform/i }))
  return screen.findByRole('dialog', { name: 'Platform' })
}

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

  describe('platform and sort order in the URL', () => {
    describe('deep link', () => {
      it('selects the platform and sort order in the desktop controls and the heading', async () => {
        const { router } = renderWithRouter(
          '/?platform=playstation&sort=-rating',
        )

        await waitFor(() => {
          expect(platformSelect()).toHaveTextContent('PlayStation')
        })
        expect(sortSelect()).toHaveTextContent('Average rating')
        expect(
          await screen.findByRole('heading', {
            level: 1,
            name: 'All Games for PlayStation',
          }),
        ).toBeInTheDocument()
        // A valid URL is already canonical: no redirect reorders its keys
        expect(router.state.location.href).toBe(
          '/?platform=playstation&sort=-rating',
        )
        expect(router.history.length).toBe(1)
      })

      it('sends RAWG the platform id and the ordering, never an unfiltered request', async () => {
        const requests = trackGamesRequests()
        renderWithRouter('/?platform=playstation&sort=-rating')

        await screen.findByRole('heading', { name: 'Game' })

        expect(
          requests.map((params) => [
            params.get('parent_platforms'),
            params.get('ordering'),
          ]),
        ).toEqual([['2', '-rating']])
      })

      it('shows the platform in the mobile drawer and picker, and the sort order in the sort menu', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        renderWithRouter('/?platform=playstation&sort=-rating')

        expect(
          await screen.findByRole('button', {
            name: 'Order By: Average rating',
          }),
        ).toBeInTheDocument()

        const filtersButton = screen.getByRole('button', { name: /^filters/i })
        expect(filtersButton).toHaveAccessibleName('Filters, 1 active')

        await user.click(filtersButton)
        const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
        const platformRow = within(drawer).getByRole('button', {
          name: /^platform/i,
        })
        expect(platformRow).toHaveTextContent('PlayStation')

        await user.click(platformRow)
        const picker = await screen.findByRole('dialog', { name: 'Platform' })
        expect(
          within(picker).getByRole('button', { name: 'PlayStation' }),
        ).toHaveAttribute('aria-pressed', 'true')
      })

      it('restores genre, platform and sort order together', async () => {
        const requests = trackGamesRequests()
        renderWithRouter('/?genre=action&platform=pc&sort=name')

        expect(
          await screen.findByRole('heading', {
            level: 1,
            name: 'Action for PC',
          }),
        ).toBeInTheDocument()
        await screen.findByRole('heading', { name: 'Game' })
        const lastRequest = requests.at(-1)
        expect(lastRequest?.get('genres')).toBe('4')
        expect(lastRequest?.get('parent_platforms')).toBe('1')
        expect(lastRequest?.get('ordering')).toBe('name')
      })

      it('rewrites a reordered deep link in the canonical key order, replacing the history entry', async () => {
        const { router } = renderWithRouter(
          '/?sort=name&platform=pc&genre=action',
        )

        expect(
          await screen.findByRole('heading', {
            level: 1,
            name: 'Action for PC',
          }),
        ).toBeInTheDocument()
        expect(router.state.location.searchStr).toBe(
          '?genre=action&platform=pc&sort=name',
        )
        expect(router.history.length).toBe(1)
      })
    })

    describe('selecting a platform', () => {
      it('writes the platform slug to the URL in a new history entry', async () => {
        const requests = trackGamesRequests()
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.click(await findPlatformSelect())
        await user.click(await screen.findByRole('option', { name: 'PC' }))

        await waitFor(() => {
          expect(router.state.location.href).toBe('/?platform=pc')
        })
        expect(router.history.length).toBe(2)
        expect(
          await screen.findByRole('heading', {
            level: 1,
            name: 'All Games for PC',
          }),
        ).toBeInTheDocument()
        expect(requests.at(-1)?.get('parent_platforms')).toBe('1')
      })

      it('writes the platform picked in the mobile drawer to the URL', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        const picker = await openMobilePlatformPicker(user)
        await user.click(
          within(picker).getByRole('button', { name: 'PlayStation' }),
        )

        await waitFor(() => {
          expect(router.state.location.href).toBe('/?platform=playstation')
        })
        expect(router.history.length).toBe(2)
      })

      it('keeps the genre and sort order in the URL, order does not matter', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action&sort=name')

        await user.click(await findPlatformSelect())
        await user.click(await screen.findByRole('option', { name: 'PC' }))

        await waitFor(() => {
          expect(router.state.location.search).toEqual({
            genre: 'action',
            platform: 'pc',
            sort: 'name',
          })
        })
      })

      it('restores the previous platform on Back and redoes it on Forward', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?platform=pc')

        await user.click(await findPlatformSelect())
        await user.click(
          await screen.findByRole('option', { name: 'PlayStation' }),
        )
        await waitFor(() => {
          expect(router.state.location.href).toBe('/?platform=playstation')
        })

        act(() => {
          router.history.back()
        })
        await waitFor(() => {
          expect(platformSelect()).toHaveTextContent('PC')
        })
        expect(router.state.location.href).toBe('/?platform=pc')
        expect(
          await screen.findByRole('heading', {
            level: 1,
            name: 'All Games for PC',
          }),
        ).toBeInTheDocument()

        act(() => {
          router.history.forward()
        })
        await waitFor(() => {
          expect(platformSelect()).toHaveTextContent('PlayStation')
        })
        expect(router.state.location.href).toBe('/?platform=playstation')
      })

      it('leaves a bare "/" for "All Platforms"', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?platform=pc')

        await user.click(await findPlatformSelect())
        await user.click(
          await screen.findByRole('option', { name: 'All Platforms' }),
        )

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        expect(router.history.length).toBe(2)
        expect(
          await screen.findByRole('heading', { level: 1, name: 'All Games' }),
        ).toBeInTheDocument()
      })

      // The desktop select doesn't report re-picking its current value, so
      // this goes through the mobile picker, which always reports the click
      it('does nothing when the current platform is selected again', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?platform=pc')

        const picker = await openMobilePlatformPicker(user)
        await waitFor(() => {
          expect(
            within(picker).getByRole('button', { name: 'PC' }),
          ).toHaveAttribute('aria-pressed', 'true')
        })
        const location = router.history.location

        await user.click(within(picker).getByRole('button', { name: 'PC' }))
        await settle()

        expect(router.history.location).toBe(location)
        expect(router.history.length).toBe(1)
      })
    })

    describe('selecting a sort order', () => {
      it('writes the sort order to the URL in a new history entry', async () => {
        const requests = trackGamesRequests()
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.click(await findSortSelect())
        await user.click(await screen.findByRole('option', { name: 'Name' }))

        await waitFor(() => {
          expect(router.state.location.href).toBe('/?sort=name')
        })
        expect(router.history.length).toBe(2)
        await waitFor(() => {
          expect(requests.at(-1)?.get('ordering')).toBe('name')
        })
      })

      it('writes the sort order picked in the mobile sort menu to the URL', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.click(
          await screen.findByRole('button', { name: 'Order By: Relevance' }),
        )
        await user.click(
          await screen.findByRole('menuitemradio', { name: 'Release date' }),
        )

        await waitFor(() => {
          expect(router.state.location.href).toBe('/?sort=-released')
        })
        expect(router.history.length).toBe(2)
      })

      it('keeps the genre and platform in the UR , order does not matter', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action&platform=pc')

        await user.click(await findSortSelect())
        await user.click(
          await screen.findByRole('option', { name: 'Average rating' }),
        )

        await waitFor(() => {
          expect(router.state.location.search).toEqual({
            genre: 'action',
            platform: 'pc',
            sort: '-rating',
          })
        })
      })

      it('restores the previous sort order on Back and redoes it on Forward', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?sort=name')

        await user.click(await findSortSelect())
        await user.click(
          await screen.findByRole('option', { name: 'Average rating' }),
        )
        await waitFor(() => {
          expect(router.state.location.href).toBe('/?sort=-rating')
        })

        act(() => {
          router.history.back()
        })
        await waitFor(() => {
          expect(sortSelect()).toHaveTextContent('Name')
        })
        expect(router.state.location.href).toBe('/?sort=name')

        act(() => {
          router.history.forward()
        })
        await waitFor(() => {
          expect(sortSelect()).toHaveTextContent('Average rating')
        })
        expect(router.state.location.href).toBe('/?sort=-rating')
      })

      it('leaves a bare "/" for "Relevance"', async () => {
        const requests = trackGamesRequests()
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?sort=name')

        await user.click(await findSortSelect())
        await user.click(
          await screen.findByRole('option', { name: 'Relevance' }),
        )

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        expect(router.history.length).toBe(2)
        await waitFor(() => {
          expect(requests.at(-1)?.has('ordering')).toBe(false)
        })
      })

      // The desktop select doesn't report re-picking its current value, so
      // this goes through the mobile sort menu, which always reports it
      it('does nothing when the current sort order is selected again', async () => {
        setViewportWidth(390)
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?sort=name')

        await user.click(
          await screen.findByRole('button', { name: 'Order By: Name' }),
        )
        const location = router.history.location

        await user.click(
          await screen.findByRole('menuitemradio', { name: 'Name' }),
        )
        await settle()

        expect(router.history.location).toBe(location)
        expect(router.history.length).toBe(1)
      })
    })

    describe('invalid values', () => {
      it.each([
        ['an unknown sort order', '/?sort=banana', '/'],
        ['a malformed platform', '/?platform=Bad!', '/'],
        ['an unknown platform slug', '/?platform=unknown', '/'],
        [
          'an unknown sort order, keeping the other keys',
          '/?genre=action&platform=pc&sort=banana',
          '/?genre=action&platform=pc',
        ],
        [
          'a malformed platform, keeping the other keys',
          '/?genre=action&platform=Bad!&sort=name',
          '/?genre=action&sort=name',
        ],
        [
          'an unknown platform slug, keeping the other keys',
          '/?genre=action&platform=unknown&sort=name',
          '/?genre=action&sort=name',
        ],
        [
          'an invalid genre, keeping the platform',
          '/?genre=Bad!&platform=pc',
          '/?platform=pc',
        ],
      ])('drops %s, replacing the history entry', async (_, url, expected) => {
        const { router } = renderWithRouter(url)

        await waitFor(() => {
          expect(router.state.location.href).toBe(expected)
        })
        expect(router.history.length).toBe(1)
      })

      it('never sends RAWG a dropped value', async () => {
        const requests = trackGamesRequests()
        const { router } = renderWithRouter('/?platform=unknown&sort=banana')

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        await screen.findByRole('heading', { name: 'Game' })

        expect(
          requests.some(
            (params) =>
              params.has('parent_platforms') || params.has('ordering'),
          ),
        ).toBe(false)
        expect(platformSelect()).toHaveTextContent('All Platforms')
        expect(sortSelect()).toHaveTextContent('Relevance')
      })

      it('keeps a valid platform selected when the genre is dropped', async () => {
        renderWithRouter('/?genre=Bad!&platform=pc')

        await waitFor(() => {
          expect(platformSelect()).toHaveTextContent('PC')
        })
        expect(genreButton('All Genres')).toHaveAttribute(
          'aria-pressed',
          'true',
        )
      })
    })
  })

  describe('clear filters', () => {
    async function clearFiltersFromDrawer(user: UserEvent) {
      await user.click(await screen.findByRole('button', { name: /^filters/i }))
      const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
      await user.click(
        within(drawer).getByRole('button', { name: 'Clear filters' }),
      )
      await user.click(within(drawer).getByRole('button', { name: 'Done' }))
    }

    it('removes genre and platform from the URL and keeps the sort order, in one history entry', async () => {
      setViewportWidth(390)
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      const { router } = renderWithRouter(
        '/?genre=action&platform=pc&sort=name',
      )
      await screen.findByRole('heading', {
        level: 1,
        name: 'Action for PC',
      })

      await clearFiltersFromDrawer(user)

      await waitFor(() => {
        expect(router.state.location.href).toBe('/?sort=name')
      })
      expect(router.history.length).toBe(2)
      expect(
        await screen.findByRole('heading', { level: 1, name: 'All Games' }),
      ).toBeInTheDocument()
      await waitFor(() => {
        const lastRequest = requests.at(-1)
        expect(lastRequest?.has('genres')).toBe(false)
        expect(lastRequest?.has('parent_platforms')).toBe(false)
        expect(lastRequest?.get('ordering')).toBe('name')
      })
    })

    it('keeps the search term', async () => {
      setViewportWidth(390)
      const user = userEvent.setup()
      renderWithRouter('/?genre=action&platform=pc')

      await user.type(
        await screen.findByRole('searchbox', { name: 'Search' }),
        'zelda',
      )
      await screen.findByRole('heading', {
        level: 1,
        name: 'Action for PC matching "zelda"',
      })

      await clearFiltersFromDrawer(user)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'All Games matching "zelda"',
        }),
      ).toBeInTheDocument()
    })

    it('can be undone with Back, restoring genre and platform', async () => {
      setViewportWidth(390)
      const user = userEvent.setup()
      const { router } = renderWithRouter(
        '/?genre=action&platform=pc&sort=name',
      )

      await clearFiltersFromDrawer(user)
      await waitFor(() => {
        expect(router.state.location.href).toBe('/?sort=name')
      })

      act(() => {
        router.history.back()
      })

      await waitFor(() => {
        expect(router.state.location.href).toBe(
          '/?genre=action&platform=pc&sort=name',
        )
      })
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Action for PC',
        }),
      ).toBeInTheDocument()
    })
  })

  // The Search term stays in memory until #79. These cover what the
  // router-backed useGameQuery must keep doing.
  describe('search term kept in memory', () => {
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

    it('keeps the search term when the URL keys change', async () => {
      const requests = trackGamesRequests()
      const user = userEvent.setup()
      const { router } = renderWithRouter('/?platform=pc&sort=name')

      await user.type(
        await screen.findByRole('searchbox', { name: 'Search' }),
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

      expect(router.state.location.search).toEqual({
        genre: 'action',
        platform: 'pc',
        sort: 'name',
      })

      const lastRequest = requests.at(-1)
      expect(lastRequest?.get('genres')).toBe('4')
      expect(lastRequest?.get('parent_platforms')).toBe('1')
      expect(lastRequest?.get('ordering')).toBe('name')
      expect(lastRequest?.get('search')).toBe('zelda')
    })
  })
})
