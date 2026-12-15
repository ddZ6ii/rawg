import {
  type ParsedLocation,
  parseSearchWith,
  stringifySearchWith,
} from '@tanstack/react-router'

/** Decodes URL search params without the router's default JSON parsing. */
const parseSearch = parseSearchWith((value) => value)

/** Writes search params back, strings as is: the counterpart of `parseSearch`. */
const stringifySearch = stringifySearchWith(JSON.stringify)

/**
 * Router options that keep search params unparsed: no JSON layer, so a value
 * stays as written (`?search=1.50` is `'1.50'`). Spread into `createRouter`.
 * The router still decodes a value that reads back identically into a number
 * or boolean (`?search=2048` is `2048`): validators must accept those. An
 * array or object param would need JSON parsing back (see ADR 0001).
 */
const searchParamsOptions = { parseSearch, stringifySearch }

/**
 * Whether `search` serializes to the search params of `location`, the way the
 * router built them. Use it, not a string comparison, to tell whether a search
 * object would change the URL.
 */
function isCurrentSearchParams(
  search: Record<string, unknown>,
  location: Pick<ParsedLocation, 'searchStr'>,
) {
  return stringifySearch(search) === location.searchStr
}

export { isCurrentSearchParams, searchParamsOptions }
