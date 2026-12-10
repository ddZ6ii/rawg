import { z } from 'zod/mini'

import { GamesSortOrdersSchema } from '@rawg/shared'

/** A RAWG slug: lowercase letters and digits, words joined by single dashes. */
const SlugSchema = z.string().check(z.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/))

// No `omitUndefinedKeys` here: the router merges the raw URL params back
// under the validated ones (`{ ...raw, ...validated }`), so a rejected key
// must stay as `undefined` to override its raw value
const GamesSearchSchema = z.object({
  genre: z.catch(z.optional(SlugSchema), undefined),
  platform: z.catch(z.optional(SlugSchema), undefined),
  sort: z.catch(z.optional(GamesSortOrdersSchema), undefined),
})

/**
 * The Game query as URL search params: Genre and Platform as their slugs,
 * the Sort order as `sort`. An invalid value becomes `undefined` instead of
 * failing the parse, and overrides the raw URL value the router merges back
 * in. The Search term is not in the URL yet (#79). Resolved to a
 * `GameQuery` by `toGameQuery` (see docs/adr/0001-game-query-in-the-url.md).
 */
type GamesSearch = z.infer<typeof GamesSearchSchema>

export { type GamesSearch, GamesSearchSchema }
