import { act, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { DEBOUNCE_DELAY_MS } from '@/features/search'
import {
  mockResizableViewport,
  renderWithRouter,
  settle,
  setViewportWidth,
  trackGamesRequests,
} from '@/tests/utilities'

import {
  clearFiltersFromDrawer,
  findGenreButton,
  findPageHeading,
  findPlatformSelect,
  findSearchBox,
  findSortSelect,
  genreButton,
  goBack,
  goForward,
  searchBox,
  setupIndexRoute,
} from './helpers'

describe('/', () => {
  setupIndexRoute()

  describe('search term in the URL', () => {
    describe('deep link', () => {
      it.each([
        ['desktop', 1024],
        ['mobile', 390],
      ])(
        'fills the search box on %s and sends RAWG the term',
        async (_, width) => {
          setViewportWidth(width)
          const requests = trackGamesRequests()
          renderWithRouter('/?search=zelda')

          expect(await findSearchBox()).toHaveValue('zelda')
          expect(
            await findPageHeading('All Games matching "zelda"'),
          ).toBeInTheDocument()
          expect(requests.at(-1)?.get('search')).toBe('zelda')
        },
      )
    })

    describe('typing', () => {
      // The first commit of a typing session pushes, later ones replace it
      it('commits the typed term to the URL in one new history entry', async () => {
        const requests = trackGamesRequests()
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.type(await findSearchBox(), 'zel')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zel' })
        })
        await user.type(searchBox(), 'da')

        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        expect(router.history.length).toBe(2)
        expect(
          await findPageHeading('All Games matching "zelda"'),
        ).toBeInTheDocument()
        expect(requests.at(-1)?.get('search')).toBe('zelda')
      })

      // The URL holds the normalized term; the box keeps what was typed
      it('keeps the typed draft when the committed term is normalized', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.type(await findSearchBox(), 'zelda   mario')

        await waitFor(() => {
          expect(router.state.location.search).toEqual({
            search: 'zelda mario',
          })
        })
        expect(searchBox()).toHaveValue('zelda   mario')
      })

      // Another key changes while a typed term is still waiting for the
      // debounce: the URL's (unchanged) term must not overwrite the draft
      it('never overwrites the draft when another key changes the URL', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?search=zelda')

        const box = await findSearchBox()
        await findGenreButton('Action')
        await user.type(box, ' mario')
        await user.click(genreButton('Action'))

        expect(searchBox()).toHaveValue('zelda mario')

        await waitFor(() => {
          expect(router.state.location.search).toEqual({
            genre: 'action',
            search: 'zelda mario',
          })
        })
        expect(searchBox()).toHaveValue('zelda mario')
      })

      it('keeps the search term when the URL keys change', async () => {
        const requests = trackGamesRequests()
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?platform=pc&sort=name')

        await user.type(await findSearchBox(), 'zelda')
        await findPageHeading('All Games for PC matching "zelda"')

        await user.click(genreButton('Action'))

        expect(
          await findPageHeading('Action for PC matching "zelda"'),
        ).toBeInTheDocument()

        expect(router.state.location.search).toEqual({
          genre: 'action',
          platform: 'pc',
          search: 'zelda',
          sort: 'name',
        })

        const lastRequest = requests.at(-1)
        expect(lastRequest?.get('genres')).toBe('4')
        expect(lastRequest?.get('parent_platforms')).toBe('1')
        expect(lastRequest?.get('ordering')).toBe('name')
        expect(lastRequest?.get('search')).toBe('zelda')
      })

      it('removes the term from the URL on "Clear search", undoable with Back', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action&search=zelda')

        await findSearchBox()
        await user.click(screen.getByRole('button', { name: 'Clear search' }))

        await waitFor(() => {
          expect(router.state.location.search).toEqual({ genre: 'action' })
        })
        expect(router.history.length).toBe(2)
        expect(searchBox()).toHaveValue('')

        goBack(router)
        await waitFor(() => {
          expect(searchBox()).toHaveValue('zelda')
        })
        expect(router.state.location.search).toEqual({
          genre: 'action',
          search: 'zelda',
        })
      })

      // "Clear search" always pushes, even right after typing: the typed term
      // stays one Back away, and typing again starts a new session
      it('keeps a just-typed term one Back away after "Clear search"', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.type(await findSearchBox(), 'zelda')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        await user.click(screen.getByRole('button', { name: 'Clear search' }))
        await waitFor(() => {
          expect(router.state.location.searchStr).toBe('')
        })
        expect(router.history.length).toBe(3)

        await user.type(searchBox(), 'mario')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'mario' })
        })
        expect(router.history.length).toBe(4)

        goBack(router)
        await waitFor(() => {
          expect(searchBox()).toHaveValue('')
        })
        expect(router.state.location.searchStr).toBe('')

        goBack(router)
        await waitFor(() => {
          expect(searchBox()).toHaveValue('zelda')
        })
        expect(router.state.location.search).toEqual({ search: 'zelda' })
      })

      it('does nothing on "Clear search" before the draft is committed', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?genre=action')

        await user.type(await findSearchBox(), 'zel')
        await user.click(screen.getByRole('button', { name: 'Clear search' }))
        await settle(DEBOUNCE_DELAY_MS * 2)

        expect(router.state.location.href).toBe('/?genre=action')
        expect(router.history.length).toBe(1)
        expect(searchBox()).toHaveValue('')
      })
    })

    describe('history', () => {
      // One entry per typing session: Back returns to the view before typing
      it('returns to the view before typing on Back, and to the typed term on Forward', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?search=mario')

        await user.click(await findGenreButton('Action'))
        await waitFor(() => {
          expect(router.history.length).toBe(2)
        })
        await user.clear(searchBox())
        await user.type(searchBox(), 'zelda')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({
            genre: 'action',
            search: 'zelda',
          })
        })
        expect(router.history.length).toBe(3)

        goBack(router)
        await waitFor(() => {
          expect(searchBox()).toHaveValue('mario')
        })
        expect(router.state.location.search).toEqual({
          genre: 'action',
          search: 'mario',
        })

        goBack(router)
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'mario' })
        })
        expect(searchBox()).toHaveValue('mario')

        goForward(router)
        goForward(router)
        await waitFor(() => {
          expect(searchBox()).toHaveValue('zelda')
        })
        expect(router.state.location.search).toEqual({
          genre: 'action',
          search: 'zelda',
        })
      })

      it.each<
        [
          string,
          {
            url: string
            width?: number
            navigate: (ctx: {
              router: ReturnType<typeof renderWithRouter>['router']
              user: UserEvent
            }) => Promise<void>
            expected: Record<string, string>
          },
        ]
      >([
        [
          'a Genre change',
          {
            url: '/',
            navigate: ({ user }) => user.click(genreButton('Action')),
            expected: { genre: 'action', search: 'zelda 2' },
          },
        ],
        [
          'a Platform change',
          {
            url: '/',
            navigate: async ({ user }) => {
              await user.click(await findPlatformSelect())
              await user.click(
                await screen.findByRole('option', { name: 'PC' }),
              )
            },
            expected: { platform: 'pc', search: 'zelda 2' },
          },
        ],
        [
          'a Sort order change',
          {
            url: '/',
            navigate: async ({ user }) => {
              await user.click(await findSortSelect())
              await user.click(
                await screen.findByRole('option', { name: 'Name' }),
              )
            },
            expected: { sort: 'name', search: 'zelda 2' },
          },
        ],
        [
          'Clear filters',
          {
            url: '/?genre=action',
            width: 390,
            navigate: ({ user }) => clearFiltersFromDrawer(user),
            expected: { search: 'zelda 2' },
          },
        ],
        [
          'the canonical redirect',
          {
            url: '/',
            // A typed commit is always canonical: only an outside push (a
            // link, an edited address) reaches the redirect
            navigate: async ({ router }) => {
              act(() => {
                router.history.push('/?search=zelda&genre=Not_A_Slug')
              })
              await waitFor(() => {
                expect(router.state.location.href).toBe('/?search=zelda')
              })
            },
            expected: { search: 'zelda 2' },
          },
        ],
      ])(
        'starts a new typing session after %s',
        async (_, { url, width, navigate, expected }) => {
          if (width !== undefined) setViewportWidth(width)
          const user = userEvent.setup()
          const { router } = renderWithRouter(url)

          await user.type(await findSearchBox(), 'zelda')
          await waitFor(() => {
            expect(router.state.location.search).toMatchObject({
              search: 'zelda',
            })
          })
          const typedLength = router.history.length

          await navigate({ router, user })
          await waitFor(() => {
            expect(router.history.length).toBe(typedLength + 1)
          })
          await user.type(searchBox(), ' 2')

          await waitFor(() => {
            expect(router.state.location.search).toEqual(expected)
          })
          // Pushed, not replaced
          expect(router.history.length).toBe(typedLength + 2)
        },
      )

      it('erases the term in a new history entry when typing starts on a deep link', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?search=zelda')

        await user.clear(await findSearchBox())

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        // Pushed: a new typing session
        expect(router.history.length).toBe(2)

        goBack(router)
        await waitFor(() => {
          expect(searchBox()).toHaveValue('zelda')
        })
      })

      it('erases the term in place within a typing session', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.type(await findSearchBox(), 'zelda')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        await user.clear(searchBox())

        await waitFor(() => {
          expect(router.state.location.href).toBe('/')
        })
        // Replaced, leaving two identical `/` entries: the trade-off ADR 0001
        // accepts
        expect(router.history.length).toBe(2)
      })

      // Back to an entry typing created, then typing again, continues that
      // session: the entry is replaced and the Forward entry is kept
      it('continues the typing session after Back to a typed entry', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.type(await findSearchBox(), 'zelda')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        await user.click(genreButton('Action'))
        await waitFor(() => {
          expect(router.history.length).toBe(3)
        })

        goBack(router)
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        await user.type(searchBox(), ' 2')

        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda 2' })
        })
        expect(router.history.length).toBe(3)

        // The Forward entry survived: replaced, not pushed (a push would cut
        // it off and leave the same length)
        goForward(router)
        await waitFor(() => {
          expect(router.state.location.search).toEqual({
            genre: 'action',
            search: 'zelda',
          })
        })
      })

      // A draft still waiting for the debounce belongs to the entry it was
      // typed on: committing it after Back would replace the entry Back
      // restored
      it('drops the pending draft on Back', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/?search=zelda')

        await user.click(await findGenreButton('Action'))
        await waitFor(() => {
          expect(router.history.length).toBe(2)
        })
        await user.clear(searchBox())
        await user.type(searchBox(), 'mario')
        // Back before the debounce commits 'mario'
        goBack(router)
        await waitFor(() => {
          expect(searchBox()).toHaveValue('zelda')
        })

        await settle(DEBOUNCE_DELAY_MS * 2)

        expect(router.state.location.search).toEqual({ search: 'zelda' })
        expect(searchBox()).toHaveValue('zelda')

        // The entry the draft was typed on is untouched too
        goForward(router)
        await waitFor(() => {
          expect(router.state.location.search).toEqual({
            genre: 'action',
            search: 'zelda',
          })
        })
        expect(searchBox()).toHaveValue('zelda')
      })

      it('drops the pending draft on Forward', async () => {
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.type(await findSearchBox(), 'zelda')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        await user.click(genreButton('Action'))
        await waitFor(() => {
          expect(router.history.length).toBe(3)
        })
        goBack(router)
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        await user.type(searchBox(), ' 2')
        // Forward before the debounce commits 'zelda 2'
        goForward(router)

        await settle(DEBOUNCE_DELAY_MS * 2)

        expect(router.state.location.search).toEqual({
          genre: 'action',
          search: 'zelda',
        })
        expect(searchBox()).toHaveValue('zelda')

        // The entry the draft was typed on is untouched too
        goBack(router)
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })
        expect(router.history.length).toBe(3)
      })
    })

    describe('canonical URL', () => {
      it.each([
        ['trims a padded term', '%20%20zelda%20%20', 'zelda'],
        ['collapses inner whitespace', 'zelda%20%20%20mario', 'zelda mario'],
        // The router parses `2048` as a number and `true` as a boolean
        ['keeps a numeric term', '2048', '2048'],
        ['keeps a boolean-looking term', 'true', 'true'],
      ])('%s, replacing the history entry', async (_, raw, expected) => {
        const requests = trackGamesRequests()
        const { router } = renderWithRouter(`/?search=${raw}`)

        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: expected })
        })
        expect(router.history.length).toBe(1)
        expect(await findSearchBox()).toHaveValue(expected)
        await findPageHeading(`All Games matching "${expected}"`)
        expect(requests.at(-1)?.get('search')).toBe(expected)
      })

      it.each([
        ['a blank term', ''],
        ['a whitespace-only term', '%20%20%20'],
        ['a term over 100 characters', 'a'.repeat(101)],
      ])('drops %s, replacing the history entry', async (_, raw) => {
        const requests = trackGamesRequests()
        const { router } = renderWithRouter(`/?genre=action&search=${raw}`)

        await waitFor(() => {
          expect(router.state.location.href).toBe('/?genre=action')
        })
        expect(router.history.length).toBe(1)
        expect(await findSearchBox()).toHaveValue('')
        await findPageHeading('Action')
        expect(requests.some((params) => params.has('search'))).toBe(false)
      })
    })

    describe('layout switch', () => {
      it.each([
        ['desktop to mobile', 1024, 390],
        ['mobile to desktop', 390, 1024],
      ])('keeps the committed term from %s', async (_, fromWidth, toWidth) => {
        const resize = mockResizableViewport(fromWidth)
        const requests = trackGamesRequests()
        const user = userEvent.setup()
        const { router } = renderWithRouter('/')

        await user.type(await findSearchBox(), 'zelda')
        await waitFor(() => {
          expect(router.state.location.search).toEqual({ search: 'zelda' })
        })

        resize(toWidth)

        expect(await findSearchBox()).toHaveValue('zelda')
        expect(router.state.location.search).toEqual({ search: 'zelda' })
        expect(requests.at(-1)?.get('search')).toBe('zelda')
      })

      // The draft lives only in the search box: it survives because the box
      // stays mounted across layouts, and its pending commit still lands
      it.each([
        ['desktop to mobile', 1024, 390],
        ['mobile to desktop', 390, 1024],
      ])(
        'keeps the uncommitted draft from %s',
        async (_, fromWidth, toWidth) => {
          const resize = mockResizableViewport(fromWidth)
          const requests = trackGamesRequests()
          const user = userEvent.setup()
          const { router } = renderWithRouter('/')

          await user.type(await findSearchBox(), 'zelda')
          expect(router.state.location.searchStr).toBe('')

          resize(toWidth)

          expect(searchBox()).toHaveValue('zelda')
          expect(searchBox()).toHaveFocus()
          await waitFor(() => {
            expect(router.state.location.search).toEqual({ search: 'zelda' })
          })
          expect(requests.at(-1)?.get('search')).toBe('zelda')
        },
      )
    })
  })
})
