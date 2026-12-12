import { GAMES_SEARCH_TERM_MAX_LENGTH } from '@rawg/shared'

import { normalizeSearch } from './normalize-search'

const REMAINING_CHARS_THRESHOLD = 20

function getCharCounter(value: string) {
  const length = normalizeSearch(value).length
  const remaining = GAMES_SEARCH_TERM_MAX_LENGTH - length

  return {
    length,
    remaining,
    visible: remaining >= 0 && remaining <= REMAINING_CHARS_THRESHOLD,
  }
}

export { getCharCounter, REMAINING_CHARS_THRESHOLD }
