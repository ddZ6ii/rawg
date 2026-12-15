import { z } from 'zod/mini'

import { GamesSearchTermSchema, GamesSortOrderSchema } from '@rawg/shared'

import { normalizeSearch } from '@/features/search'

/** A RAWG slug: lowercase letters and digits, words joined by single dashes. */
const SlugSchema = z.string().check(z.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/))

/**
 * `?search=` as a Search term. Also accepts numbers and booleans: the router's
 * decoding turns `?search=123` into a number and `?search=true` into a
 * boolean (see `searchParamsOptions`), and `String(value)` gives back the
 * exact text.
 */
const SearchParamSchema = z.pipe(
  z.pipe(
    z.union([z.string(), z.number(), z.boolean()]),
    z.transform((value) => normalizeSearch(String(value))),
  ),
  GamesSearchTermSchema.check(z.minLength(1)),
)

/**
 * The Game query as URL search params: Genre and Platform as their slugs,
 * the Sort order as `sort`, the Search term as `search`. An invalid value
 * becomes `undefined` instead of failing the parse, and stays as an
 * `undefined` key (no `omitUndefinedKeys`): the router merges the raw params
 * under the validated ones (`{ ...raw, ...validated }`), so the key must exist
 * to override the raw value. Resolved to a `GameQuery` by `toGameQuery`
 * (see docs/adr/0001-game-query-in-the-url.md).
 */
const GamesSearchSchema = z.object({
  genre: z.catch(z.optional(SlugSchema), undefined),
  platform: z.catch(z.optional(SlugSchema), undefined),
  sort: z.catch(z.optional(GamesSortOrderSchema), undefined),
  search: z.catch(z.optional(SearchParamSchema), undefined),
})

/** The validated URL search params of the games list (see `GamesSearchSchema`). */
type GamesSearch = z.infer<typeof GamesSearchSchema>

export { type GamesSearch, GamesSearchSchema }
