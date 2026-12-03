import type { GamesSortOrders } from '@rawg/shared'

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
  value: GamesSortOrders | typeof DEFAULT_SELECTION.value
  label: string
}[]

function getOption(sortOrder: GamesSortOrders | null) {
  return (
    ORDER_OPTIONS.find((option) => option.value === sortOrder) ??
    DEFAULT_SELECTION
  )
}

export { DEFAULT_SELECTION, getOption, ORDER_OPTIONS }
