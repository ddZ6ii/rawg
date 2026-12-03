import { ArrowUpDown } from 'lucide-react'
import { memo } from 'react'

import type { GamesSortOrders } from '@rawg/shared'

import {
  DEFAULT_SELECTION,
  getOption,
  ORDER_OPTIONS,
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

/**
 * Compact "Order by" button opening a single-choice menu of sort orders.
 * Used in the mobile toolbar; `SortSelector` is the desktop equivalent.
 */
const SortMenu = memo(function SortMenu({
  sortOrder,
  onSelectSortOrder,
  showLabel,
}: {
  sortOrder: GamesSortOrders | null
  onSelectSortOrder: (nextSortOrder: GamesSortOrders | null) => void
  showLabel: boolean
}) {
  const current = getOption(sortOrder)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <CollapsibleLabelButton
          icon={<ArrowUpDown />}
          label="Order by"
          name={`Order by: ${current.label}`}
          showLabel={showLabel}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Order by</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={current.value}
          onValueChange={(nextValue) => {
            onSelectSortOrder(
              nextValue === DEFAULT_SELECTION.value
                ? null
                : (nextValue as GamesSortOrders),
            )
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

export { SortMenu }
