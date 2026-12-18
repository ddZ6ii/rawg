import type { Game, Genre, Platform } from '@rawg/shared'

// Factories build valid entities with neutral defaults. Pass the fields a test
// asserts on as overrides so they stay visible in the test.

function createGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 1,
    name: 'Game',
    background_image: null,
    metacritic: null,
    parent_platforms: null,
    rating_top: null,
    ...overrides,
  }
}

/** `count` games with ids 1 to `count`, named "{name} 1", "{name} 2"… */
function createGames(count: number, name = 'Game'): Game[] {
  return Array.from({ length: count }, (_, index) =>
    createGame({ id: index + 1, name: `${name} ${String(index + 1)}` }),
  )
}

function createGenre(overrides: Partial<Genre> = {}): Genre {
  return {
    id: 1,
    name: 'Genre',
    image_background: null,
    slug: 'genre',
    ...overrides,
  }
}

function createPlatform(overrides: Partial<Platform> = {}): Platform {
  return {
    id: 1,
    name: 'Platform',
    slug: 'platform',
    ...overrides,
  }
}

/** Wraps `results` in the API's paginated response shape. */
function toPaginatedResponse<T>(results: T[], count = results.length) {
  return { count, next: null, previous: null, results }
}

export {
  createGame,
  createGames,
  createGenre,
  createPlatform,
  toPaginatedResponse,
}
