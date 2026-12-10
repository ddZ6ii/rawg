import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import {
  renderWithRouter,
  setViewportWidth,
  settle,
  trackGamesRequests,
} from '@/tests/utilities'

import {
  findPlatformSelect,
  findSortSelect,
  genreButton,
  openMobilePlatformPicker,
  platformSelect,
  setupIndexRoute,
  sortSelect,
} from './-index.test-helpers'

describe('/', () => {
  setupIndexRoute()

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

      it('keeps the genre and sort order in the URL', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action&sort=name')

        await user.click(await findPlatformSelect())
        await user.click(await screen.findByRole('option', { name: 'PC' }))

        await waitFor(() => {
          expect(router.state.location.href).toBe(
            '/?genre=action&platform=pc&sort=name',
          )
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

      it('keeps the genre and platform in the URL', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action&platform=pc')

        await user.click(await findSortSelect())
        await user.click(
          await screen.findByRole('option', { name: 'Average rating' }),
        )

        await waitFor(() => {
          expect(router.state.location.href).toBe(
            '/?genre=action&platform=pc&sort=-rating',
          )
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
})
