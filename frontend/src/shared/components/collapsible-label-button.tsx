import { useLayoutEffect, useRef, useState } from 'react'

import { cn } from '@/shared/lib'

import { Button, Tooltip, TooltipContent, TooltipTrigger } from './ui'

// Focus returns to a menu/dialog trigger right after the popup closes:
// tooltip requests within this window are that focus return, not the user
const RETURN_FOCUS_WINDOW_MS = 500

type CollapsibleLabelButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  'size'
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
  /** Whether the label is visible. When hidden, a tooltip shows `name`. */
  showLabel: boolean
  /** Extra decoration rendered after the label, e.g. a count badge. */
  children?: React.ReactNode
}

/**
 * Button with an icon and a text label that can collapse to icon-only
 * (animated). While collapsed, a tooltip shows on hover and focus, except
 * when focus is only returning from a menu or dialog this button opened.
 *
 * Can be the child of a Radix `*Trigger asChild`: it reads `aria-expanded`
 * to know when its popup closes.
 */
function CollapsibleLabelButton({
  Icon,
  label,
  name = label,
  showLabel,
  className,
  children,
  ...props
}: CollapsibleLabelButtonProps) {
  const [isTooltipOpen, setIsTooltipOpen] = useState(false)
  const closedAtRef = useRef(0)
  const isExpanded = props['aria-expanded'] === true

  // Record when the popup closes. A layout effect runs before Radix moves
  // focus back to the trigger, so the tooltip request that follows is caught.
  const wasExpandedRef = useRef(isExpanded)
  useLayoutEffect(() => {
    if (wasExpandedRef.current && !isExpanded) closedAtRef.current = Date.now()
    wasExpandedRef.current = isExpanded
  }, [isExpanded])

  const handleTooltipOpenChange = (open: boolean) => {
    if (open && Date.now() - closedAtRef.current < RETURN_FOCUS_WINDOW_MS) {
      return
    }
    setIsTooltipOpen(open)
  }

  return (
    <Tooltip
      open={!showLabel && !isExpanded && isTooltipOpen}
      onOpenChange={handleTooltipOpenChange}
      delayDuration={300}
    >
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={name}
          data-show-label={showLabel}
          className={cn('gap-0 px-2.5', className)}
          {...props}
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

export { CollapsibleLabelButton }
