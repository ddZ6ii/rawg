import { Check } from 'lucide-react'

import { cn } from '@/shared/lib'

import { Button } from './ui'

/**
 * Selectable toggle tile for picker grids: a background image (or icon
 * fallback) with a label. Exposes its state via `aria-pressed`.
 */
export function PickerTile({
  Icon,
  imageUrl,
  isSelected,
  label,
  onClick,
}: {
  /** Fallback icon when there is no `imageUrl`. */
  Icon: React.ComponentType<{ className?: string }>
  /** Background image covering the tile.*/
  imageUrl?: string
  isSelected: boolean
  label: string
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={isSelected}
      onClick={onClick}
      size={null} // cva skips size classes
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-lg ring-2 ring-transparent',
        isSelected && 'ring-primary',
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <Icon
          aria-hidden
          className="text-muted-foreground absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2"
        />
      )}

      <span className="absolute inset-0 bg-linear-to-t from-black/80 to-black/10" />

      <span className="absolute inset-x-0 bottom-1 block truncate px-2 text-center text-sm font-semibold text-white">
        {label}
      </span>

      {isSelected && (
        <Check
          aria-hidden
          className="bg-primary text-primary-foreground absolute top-2 right-2 size-5 rounded-full p-0.5"
        />
      )}
    </Button>
  )
}
