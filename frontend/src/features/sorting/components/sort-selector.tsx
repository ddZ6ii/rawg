import { memo, useId } from 'react'

import type { GamesSortOrders } from '@rawg/shared'

import {
  getOption,
  ORDER_OPTIONS,
  toSortOrder,
} from '@/features/sorting/utilities'
import {
  Field,
  FieldLabel,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/shared'

export const SortSelector = memo(function SortSelector({
  sortOrder,
  onSelectSortOrder,
}: {
  sortOrder: GamesSortOrders | null
  onSelectSortOrder: (nextSortBy: GamesSortOrders | null) => void
}) {
  const triggerId = useId()

  return (
    <Field className="w-fit gap-0.5">
      <FieldLabel
        htmlFor={triggerId}
        className="text-muted-foreground text-xs whitespace-nowrap"
      >
        Order By
      </FieldLabel>

      <Select
        value={getOption(sortOrder).value}
        onValueChange={(nextValue) => {
          onSelectSortOrder(toSortOrder(nextValue))
        }}
      >
        <SelectTrigger
          id={triggerId}
          className="min-w-36 justify-between px-2 capitalize data-[size=default]:h-10 [&>svg:last-of-type]:hidden md:[&>svg:last-of-type]:block"
        >
          <SelectValue className="hidden capitalize md:block">
            {getOption(sortOrder).label}
          </SelectValue>
        </SelectTrigger>

        <SelectContent position="popper" align="end" className="capitalize">
          <SelectGroup>
            <SelectLabel>Ordering options</SelectLabel>
            {ORDER_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
})
