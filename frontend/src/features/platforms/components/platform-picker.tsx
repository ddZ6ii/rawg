import { useSuspenseQuery } from '@tanstack/react-query'
import { Check, Gamepad2, Layers } from 'lucide-react'

import type { Platform } from '@rawg/shared'

import { createPlatformsQueryOptions } from '@/features/platforms/services'
import { getPlatformIcon } from '@/features/platforms/utilities'
import { cn } from '@/shared'

const ALL_PLATFORMS = 'All platforms'

/**
 * List of platforms with their icons, for touch screens. The first row
 * clears the selection. Platforms without a dedicated icon get a gamepad.
 */
function PlatformPicker({
  selectedPlatform,
  onSelectPlatform,
}: {
  selectedPlatform: Platform | null
  onSelectPlatform: (platform: Platform | null) => void
}) {
  const { data: platforms } = useSuspenseQuery(
    createPlatformsQueryOptions({ options: { ordering: 'name' } }),
  )

  if (platforms.length === 0) {
    return <p className="text-muted-foreground">No platforms found.</p>
  }

  const rows = [
    { key: 'all', platform: null, name: ALL_PLATFORMS, Icon: Layers },
    ...platforms.map((platform) => ({
      key: String(platform.id),
      platform,
      name: platform.name,
      Icon: getPlatformIcon(platform.slug) ?? Gamepad2,
    })),
  ]

  return (
    <ul aria-label="Platforms" className="space-y-1">
      {rows.map(({ key, platform, name, Icon }) => {
        const isSelected =
          (selectedPlatform?.id ?? null) === (platform?.id ?? null)
        return (
          <li key={key}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                onSelectPlatform(platform)
              }}
              className={cn(
                'hover:bg-accent focus-visible:ring-ring/50 flex w-full items-center gap-3 rounded-lg p-2 text-left outline-none focus-visible:ring-[3px]',
                isSelected && 'bg-accent',
              )}
            >
              <span className="bg-muted grid size-10 shrink-0 place-content-center rounded-md">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex-1">{name}</span>
              {isSelected && (
                <Check aria-hidden className="text-primary size-4" />
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export { PlatformPicker }
