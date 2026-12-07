import { useState } from 'react'

import { useLastInput } from '@/shared/hooks'
import { cn } from '@/shared/lib'

import { Button, Tooltip, TooltipContent, TooltipTrigger } from './ui'

type CollapsibleLabelButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  | 'size'
  | 'aria-describedby'
  | 'onFocus'
  | 'onBlur'
  | 'onPointerEnter'
  | 'onPointerLeave'
> & {
  /** Icon shown at all times. */
  Icon: React.ComponentType<{ className?: string }>
  /** Visible text; collapses away when `showLabel` is false. */
  label: string
  /**
   * Accessible name and tooltip text. Must start with `label` so speech
   * input users can activate the button by its visible text. Defaults to
   * `label`.
   */
  name?: string
  /** Whether the label is visible. When hidden, a tooltip can show `name`. */
  showLabel: boolean
  /** Extra decoration rendered after the label, e.g. a count badge. */
  children?: React.ReactNode
}

/**
 * Button with an icon and a text label that can collapse to icon-only
 * (animated). While collapsed, a tooltip shows `name` on keyboard focus or
 * mouse hover; never on touch or pointer focus.
 */
export function CollapsibleLabelButton({
  Icon,
  label,
  name = label,
  showLabel,
  className,
  children,
  ...props
}: CollapsibleLabelButtonProps) {
  const isKeyboardInput = useLastInput()
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  return (
    <Tooltip open={!showLabel && (hasKeyboardFocus || isHovered)}>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={name}
          data-show-label={showLabel}
          className={cn('h-10 gap-0 px-2.5', className)}
          {...props}
          // The tooltip repeats the accessible name: drop Radix's description link
          aria-describedby={undefined}
          onFocus={() => {
            setHasKeyboardFocus(isKeyboardInput())
          }}
          onBlur={() => {
            setHasKeyboardFocus(false)
          }}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') setIsHovered(true)
          }}
          onPointerLeave={() => {
            setIsHovered(false)
          }}
        >
          <Icon aria-hidden />
          <span
            aria-hidden
            className={cn(
              'overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-out motion-reduce:transition-none',
              showLabel
                ? 'ml-1.5 max-w-24 opacity-100'
                : 'ml-0 max-w-0 opacity-0',
            )}
          >
            {label}
          </span>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{name}</TooltipContent>
    </Tooltip>
  )
}
