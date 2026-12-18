import { act, screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach } from 'vitest'

import type { createAppRouter } from '@/router'
import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import {
  createGame,
  createGenre,
  createPlatform,
  setViewportWidth,
  toPaginatedResponse,
} from '@/tests/utilities'

// Shared by the `/` route tests in this folder: fixtures, page queries and
// setup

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

/**
 * Registers the `/` route test setup: genre and platform lists from the
 * fixtures above, and the desktop viewport restored after each test.
 * Call it at the top of the file's `describe`.
 */
function setupIndexRoute() {
  beforeEach(() => {
    server.use(
      http.get(API_PATHS.genres, paginated([action, rpg])),
      http.get(API_PATHS.platforms, paginated([pc, playstation])),
    )
  })

  afterEach(() => {
    setViewportWidth(1024)
  })
}

/**
 * Answers the games requests with "Doom" for the Action genre (id 4) and
 * "Celeste" otherwise. Pass `held` to hold the Action response until it
 * resolves (see `createGate`).
 */
function mockGamesByGenre({ held }: { held?: Promise<void> } = {}) {
  server.use(
    http.get(API_PATHS.games, async ({ request }) => {
      if (new URL(request.url).searchParams.get('genres') === '4') {
        await held
        return HttpResponse.json(
          toPaginatedResponse([createGame({ id: 2, name: 'Doom' })]),
        )
      }
      return HttpResponse.json(
        toPaginatedResponse([createGame({ id: 1, name: 'Celeste' })]),
      )
    }),
  )
}

const pageHeading = () => screen.getByRole('heading', { level: 1 })
const findPageHeading = (name: string) =>
  screen.findByRole('heading', { level: 1, name })
const genreButton = (name: string) => screen.getByRole('button', { name })
const findGenreButton = (name: string) => screen.findByRole('button', { name })
const platformSelect = () => screen.getByRole('combobox', { name: 'Platform' })
const findPlatformSelect = () =>
  screen.findByRole('combobox', { name: 'Platform' })
const sortSelect = () => screen.getByRole('combobox', { name: 'Sort By' })
const findSortSelect = () => screen.findByRole('combobox', { name: 'Sort By' })
const searchBox = () => screen.getByRole('searchbox', { name: 'Search' })
const findSearchBox = () => screen.findByRole('searchbox', { name: 'Search' })
const gamesRegion = () =>
  screen.getByRole('list', { name: 'Games' }).closest('[aria-busy]')
const queryGamesSkeleton = () =>
  screen
    .queryByRole('list', { name: 'Games' })
    ?.querySelector('[data-slot="skeleton"]') ?? null

/** Goes one history entry back, as the browser's Back button does. */
function goBack(router: ReturnType<typeof createAppRouter>) {
  act(() => {
    router.history.back()
  })
}

/** Goes one history entry forward, as the browser's Forward button does. */
function goForward(router: ReturnType<typeof createAppRouter>) {
  act(() => {
    router.history.forward()
  })
}

/** Opens the mobile filters drawer, then its platform picker. */
async function openMobilePlatformPicker(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: /^filters/i }))
  const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
  await user.click(within(drawer).getByRole('button', { name: /^platform/i }))
  return screen.findByRole('dialog', { name: 'Platform' })
}

/** Opens the mobile filters drawer, clears the filters and closes it. */
async function clearFiltersFromDrawer(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: /^filters/i }))
  const drawer = await screen.findByRole('dialog', { name: 'Filter By' })
  await user.click(
    within(drawer).getByRole('button', { name: 'Clear filters' }),
  )
  await user.click(within(drawer).getByRole('button', { name: 'Done' }))
}

export {
  action,
  clearFiltersFromDrawer,
  findGenreButton,
  findPageHeading,
  findPlatformSelect,
  findSearchBox,
  findSortSelect,
  gamesRegion,
  genreButton,
  goBack,
  goForward,
  mockGamesByGenre,
  openMobilePlatformPicker,
  pageHeading,
  pc,
  platformSelect,
  playstation,
  queryGamesSkeleton,
  rpg,
  searchBox,
  setupIndexRoute,
  sortSelect,
}
