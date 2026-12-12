import type { GamesSortOrder } from '@rawg/shared'

const DEFAULT_SELECTION = {
  value: 'default',
  label: 'Relevance',
} as const

const ORDER_OPTIONS = [
  { ...DEFAULT_SELECTION },
  { value: '-added', label: 'Date added' },
  { value: '-metacritic', label: 'Popularity' },
  { value: 'name', label: 'Name' },
  { value: '-rating', label: 'Average rating' },
  { value: '-released', label: 'Release date' },
] as const satisfies readonly {
  value: GamesSortOrder | typeof DEFAULT_SELECTION.value
  label: string
}[]

function getOption(sortOrder: GamesSortOrder | null) {
  return (
    ORDER_OPTIONS.find((option) => option.value === sortOrder) ??
    DEFAULT_SELECTION
  )
}

/** Sort order for a picked option value; the default option means none. */
function toSortOrder(value: string): GamesSortOrder | null {
  return value === DEFAULT_SELECTION.value ? null : (value as GamesSortOrder)
}

export { getOption, ORDER_OPTIONS, toSortOrder }
