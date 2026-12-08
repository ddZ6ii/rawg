import { MdOutlineWebAssetOff } from 'react-icons/md'

import { Button, cn, getCroppedImage, Skeleton } from '@/shared'

function GenreItemContainer({
  children,
  className,
}: React.PropsWithChildren<{ className?: string }>) {
  return (
    <li className={cn('flex items-center gap-2', className)}>{children}</li>
  )
}

function GenreItem({
  label,
  Icon = MdOutlineWebAssetOff,
  imageUrl,
  isSelected,
  onClick,
}: {
  label: string
  Icon?: React.ComponentType<{ 'aria-hidden'?: boolean; className?: string }>
  imageUrl?: string
  isSelected: boolean
  onClick: () => void
}) {
  return (
    <GenreItemContainer>
      <Button
        type="button"
        variant="ghost"
        aria-pressed={isSelected}
        className={cn(
          'text-muted-foreground hover:text-foreground dark:hover:bg-popover/40 w-full justify-start rounded-sm pl-0 text-sm',
          isSelected &&
            'bg-accent dark:bg-popover/40 text-foreground ring-brand dark:shadow-muted-foreground/25 ring-1 drop-shadow-sm dark:shadow-[0_4px_12px_-2px] dark:drop-shadow-none',
        )}
        onClick={onClick}
      >
        {imageUrl ? (
          <img
            src={getCroppedImage(imageUrl)}
            alt=""
            width={32}
            height={32}
            className="size-8 rounded-md object-cover"
          />
        ) : (
          <div className="bg-muted grid size-8 place-content-center rounded-md">
            <Icon aria-hidden className="size-4" />
          </div>
        )}
        <span>{label}</span>
      </Button>
    </GenreItemContainer>
  )
}

function GenreItemSkeleton() {
  return (
    <GenreItemContainer className="h-9">
      <Skeleton className="size-8 rounded-md" />
      <Skeleton className="h-3.5 w-1/3" />
    </GenreItemContainer>
  )
}

export { GenreItem, GenreItemSkeleton }
