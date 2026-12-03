import type { Platform } from '@rawg/shared'

import { ICON_MAP } from './platform-icons'
import { WithTooltip } from '@/shared'

export function PlatformIconList({ platforms }: { platforms: Platform[] }) {
  return (
    <ul className="text-muted-foreground flex flex-wrap items-center gap-2">
      {platforms.map((platform) => {
        const Icon = ICON_MAP[platform.slug]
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
