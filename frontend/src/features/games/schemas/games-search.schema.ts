import { z } from 'zod/mini'

import { omitUndefinedKeys } from '@/features/games/utilities'

const GamesSearchSchema = z.pipe(
  z.object({
    genre: z.catch(
      z.optional(z.string().check(z.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/))),
      undefined,
    ),
  }),
  z.transform(omitUndefinedKeys),
)

/**
 * The Game query as URL search params: Genre as its slug, unset values
 * absent. Only `genre` lives in the URL so far. Resolved to a `GameQuery` by
 * `toGameQuery` (see docs/adr/0001-game-query-in-the-url.md).
 */
type GamesSearch = z.infer<typeof GamesSearchSchema>

export { type GamesSearch, GamesSearchSchema }
