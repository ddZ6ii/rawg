import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { http } from 'msw/http'
import { afterEach, beforeEach } from 'vitest'

import { API_PATHS, paginated } from '@/tests/msw/handlers'
import { server } from '@/tests/msw/server'
import {
  createGenre,
  createPlatform,
  setViewportWidth,
} from '@/tests/utilities'

// Shared by the `-index.*.test.tsx` files: fixtures, page queries and setup
// for the `/` route tests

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
  findPlatformSelect,
  findSortSelect,
  gamesRegion,
  genreButton,
  openMobilePlatformPicker,
  pageHeading,
  pc,
  platformSelect,
  playstation,
  rpg,
  setupIndexRoute,
  sortSelect,
}
