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
  const hasImage = Boolean(imageUrl)

  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={isSelected}
      onClick={onClick}
      size={null} // cva skips size classes
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-lg ring-2 ring-transparent',
        // Solid, offset focus ring: stands out from the selected ring (WCAG 1.4.11)
        'focus-visible:ring-brand focus-visible:ring-offset-background focus-visible:ring-offset-2',
        !hasImage && 'bg-muted hover:bg-border/70',
        isSelected && 'ring-brand',
      )}
    >
      {hasImage ? (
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

      <span
        className={cn(
          'absolute inset-0',
          hasImage
            ? 'bg-linear-to-t from-black/80 to-black/10'
            : 'dark:bg-linear-to-t dark:from-black/80 dark:to-black/10',
        )}
      />

      <span
        className={cn(
          'absolute inset-x-0 bottom-1 block truncate px-2 text-center text-sm font-semibold',
          hasImage ? 'text-white' : 'text-foreground dark:text-white',
        )}
      >
        {label}
      </span>

      {isSelected && (
        <Check
          aria-hidden
          className="bg-brand text-brand-foreground absolute top-2 right-2 size-5 rounded-full p-0.5"
        />
      )}
    </Button>
  )
}
