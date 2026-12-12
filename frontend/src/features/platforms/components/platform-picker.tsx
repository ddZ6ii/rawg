import { useSuspenseQuery } from '@tanstack/react-query'
import { Gamepad2, Layers } from 'lucide-react'

import type { Platform } from '@rawg/shared'

import { paginatedPlatformsByName } from '@/features/platforms/data'
import { createPlatformsQueryOptions } from '@/features/platforms/services'
import {
  ALL_PLATFORMS_LABEL,
  getPlatformIcon,
} from '@/features/platforms/utilities'
import { PickerGrid, PickerTile } from '@/shared'

export function PlatformPicker({
  selectedPlatform,
  onSelectPlatform,
}: {
  selectedPlatform: Platform | null
  onSelectPlatform: (nextPlatform: Platform | null) => void
}) {
  const { data: platforms } = useSuspenseQuery(
    createPlatformsQueryOptions({
      initialData: paginatedPlatformsByName,
      options: { ordering: 'name' },
    }),
  )

  if (platforms.length === 0) {
    return <p className="text-muted-foreground">No platforms found.</p>
  }

  return (
    <PickerGrid label="Platforms">
      <li>
        <PickerTile
          label={ALL_PLATFORMS_LABEL}
          Icon={Layers}
          isSelected={selectedPlatform === null}
          onClick={() => {
            onSelectPlatform(null)
          }}
        />
      </li>

      {platforms.map((platform) => {
        const isSelected = selectedPlatform?.id === platform.id
        return (
          <li key={platform.id}>
            <PickerTile
              label={platform.name}
              Icon={getPlatformIcon(platform.slug) ?? Gamepad2}
              isSelected={isSelected}
              onClick={() => {
                onSelectPlatform(platform)
              }}
            />
          </li>
        )
      })}
    </PickerGrid>
  )
}
