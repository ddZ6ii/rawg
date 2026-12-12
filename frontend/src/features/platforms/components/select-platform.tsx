import { useSuspenseQuery } from '@tanstack/react-query'
import { memo, useId } from 'react'

import type { Platform } from '@rawg/shared'

import { paginatedPlatformsByName } from '@/features/platforms/data'
import { createPlatformsQueryOptions } from '@/features/platforms/services'
import { ALL_PLATFORMS_LABEL } from '@/features/platforms/utilities'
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
  Spinner,
} from '@/shared'

const NO_SELECTION = {
  name: ALL_PLATFORMS_LABEL,
  value: 'all',
} as const

const SelectPlatform = memo(function SelectPlatform({
  selectedPlatform,
  onSelectPlatform,
}: {
  selectedPlatform: Platform | null
  onSelectPlatform: (platform: Platform | null) => void
}) {
  const triggerId = useId()
  const { data: platforms } = useSuspenseQuery(
    createPlatformsQueryOptions({
      initialData: paginatedPlatformsByName,
      options: { ordering: 'name' },
    }),
  )

  if (platforms.length === 0) {
    return null
  }

  return (
    <Field className="w-fit gap-0.5">
      <FieldLabel
        htmlFor={triggerId}
        className="text-muted-foreground text-xs whitespace-nowrap"
      >
        Platform
      </FieldLabel>

      <Select
        value={
          selectedPlatform ? String(selectedPlatform.id) : NO_SELECTION.value
        }
        onValueChange={(nextValue) => {
          const nextPlatform =
            nextValue === NO_SELECTION.value
              ? null
              : platforms.find((platform) => nextValue === String(platform.id))
          if (nextPlatform === undefined) {
            throw new Error(`Platform with value ${nextValue} not found`)
          }
          onSelectPlatform(nextPlatform)
        }}
      >
        <SelectTrigger
          id={triggerId}
          className="min-w-48 justify-between px-2 capitalize data-[size=default]:h-10 md:w-fit md:px-3 [&>svg:last-of-type]:hidden md:[&>svg:last-of-type]:block"
        >
          <SelectValue className="hidden capitalize md:block">
            {selectedPlatform?.name ?? NO_SELECTION.name}
          </SelectValue>
        </SelectTrigger>

        <SelectContent position="popper" align="end" className="capitalize">
          <SelectGroup>
            <SelectLabel>Platforms</SelectLabel>
            <SelectItem value={NO_SELECTION.value} className="border-b">
              {NO_SELECTION.name}
            </SelectItem>
            {platforms.map((platform) => (
              <SelectItem key={platform.id} value={String(platform.id)}>
                {platform.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
})

function SelectPlatformSkeleton() {
  const triggerId = useId()

  return (
    <Field className="w-fit gap-0.5">
      <FieldLabel
        htmlFor={triggerId}
        className="text-muted-foreground text-xs whitespace-nowrap"
      >
        Platform
      </FieldLabel>
      <Select defaultValue="Loading platforms..." disabled>
        <SelectTrigger
          id={triggerId}
          className="min-w-48 justify-between px-2 data-[size=default]:h-10 md:w-fit md:px-3 [&>svg:last-of-type]:hidden md:[&>svg:last-of-type]:block"
        >
          <div className="flex items-center gap-2">
            <Spinner className="size-4" />
            <SelectValue className="hidden md:block">Loading...</SelectValue>
          </div>
        </SelectTrigger>
      </Select>
    </Field>
  )
}

export { SelectPlatform, SelectPlatformSkeleton }
