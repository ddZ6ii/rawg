import { ArrowUpDown } from 'lucide-react'
import { memo } from 'react'

import type { GamesSortOrder } from '@rawg/shared'

import {
  getOption,
  ORDER_OPTIONS,
  toSortOrder,
} from '@/features/sorting/utilities'
import {
  CollapsibleLabelButton,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared'

export const SortMenu = memo(function SortMenu({
  sortOrder,
  onSelectSortOrder,
  showLabel,
}: {
  sortOrder: GamesSortOrder | null
  onSelectSortOrder: (nextSortOrder: GamesSortOrder | null) => void
  showLabel: boolean
}) {
  const current = getOption(sortOrder)
  const label = 'Sort By'
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <CollapsibleLabelButton
          Icon={ArrowUpDown}
          label={label}
          name={`${label}: ${current.label}`}
          showLabel={showLabel}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Sort By</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={current.value}
          onValueChange={(nextValue) => {
            onSelectSortOrder(toSortOrder(nextValue))
          }}
        >
          {ORDER_OPTIONS.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
})
