import * as z from 'zod/mini'

import { type PaginatedResponse } from './paginated-response.schema.js'
import { PlatformSchema } from './platform.schema.js'

const GAMES_SORT_ORDERS = [
  'added',
  'metacritic',
  'name',
  'rating',
  'released',
] as const

const GAMES_SORT_ORDERS_WITH_DIRECTION = GAMES_SORT_ORDERS.flatMap(
  (value) => [value, `-${value}`] as const,
)

const PAGE_SIZE_RANGE = {
  min: 1,
  max: 40,
} as const

const GameSchema = z.object({
  id: z.number(),
  name: z.string(),
  // RAWG sometimes returns "" instead of null; accept both and normalize to null
  background_image: z.pipe(
    z.nullable(z.union([z.url(), z.literal('')])),
    z.transform((v) => (v === '' ? null : v)),
  ),
  metacritic: z.nullable(z.number()),
  // RAWG sometimes leaves this field out of a game
  parent_platforms: z.nullish(z.array(z.object({ platform: PlatformSchema }))),
  rating_top: z.nullish(z.number()),
})

const GamesSortOrderSchema = z.literal(GAMES_SORT_ORDERS_WITH_DIRECTION)

const GAMES_SEARCH_TERM_MAX_LENGTH = 100

const GamesSearchTermSchema = z
  .string()
  .check(
    z.maxLength(
      GAMES_SEARCH_TERM_MAX_LENGTH,
      `Search must be ${String(GAMES_SEARCH_TERM_MAX_LENGTH)} characters or fewer`,
    ),
  )

const GamesParamsSchema = z.object({
  genres: z.optional(z.string()),
  parent_platforms: z.optional(z.string()),
  search: z.optional(GamesSearchTermSchema),
  ordering: z.optional(GamesSortOrderSchema),
  page: z.optional(z.coerce.number().check(z.int(), z.positive())),
  page_size: z.optional(
    z.coerce
      .number()
      .check(z.int(), z.gte(PAGE_SIZE_RANGE.min), z.lte(PAGE_SIZE_RANGE.max)),
  ),
})

type Game = z.infer<typeof GameSchema>
type GamesSortOrder = z.infer<typeof GamesSortOrderSchema>
type GamesPaginatedResponse = PaginatedResponse<typeof GameSchema>
/**
 * The Game query as `/games` request params, in RAWG's own keys: Genre and
 * Platform as ids, unset values absent. The frontend builds it from its
 * `GameQuery` with `toGamesParams`.
 */
type GamesParams = z.infer<typeof GamesParamsSchema>

export {
  GAMES_SEARCH_TERM_MAX_LENGTH,
  GAMES_SORT_ORDERS,
  GamesSearchTermSchema,
  GamesSortOrderSchema,
  GamesParamsSchema,
  GameSchema,
  type Game,
  type GamesPaginatedResponse,
  type GamesParams,
  type GamesSortOrder,
}
