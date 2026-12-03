import type { Platform } from '@rawg/shared'

import { getPlatformIcon } from '@/features/platforms'
import { WithTooltip } from '@/shared'

export function PlatformIconList({ platforms }: { platforms: Platform[] }) {
  return (
    <ul className="text-muted-foreground flex flex-wrap items-center gap-2">
      {platforms.map((platform) => {
        const Icon = getPlatformIcon(platform.slug)
        if (!Icon) return null
        return (
          <li key={platform.id}>
            <WithTooltip tooltip={platform.name} className="block">
              <Icon className="size-5" />
            </WithTooltip>
          </li>
        )
      })}
    </ul>
  )
}
