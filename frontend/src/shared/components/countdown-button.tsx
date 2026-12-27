import { cn } from '@/shared/lib'

import { Button } from './ui'

/**
 * A `Button` that can't be used yet: until `secondsLeft` reaches 0 (see
 * `useTryAgain`), it looks disabled, ignores clicks and shows "(30s)" after its
 * children. It stays focusable, so the countdown can be read. Pass
 * `aria-disabled` to block it for another reason, without a countdown.
 */
export function CountdownButton({
  secondsLeft,
  onClick,
  className,
  children,
  'aria-disabled': ariaDisabled,
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'aria-disabled' | 'asChild'> & {
  secondsLeft: number
  'aria-disabled'?: boolean
}) {
  const hasToWait = secondsLeft > 0
  const isInert = hasToWait || ariaDisabled === true

  return (
    <Button
      type="button"
      {...props}
      aria-disabled={isInert}
      onClick={isInert ? undefined : onClick}
      className={cn(
        'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
        className,
      )}
    >
      {children}
      {hasToWait && (
        <>
          {/* Outside the span, or the accessible name reads "Retry(30s)" */}{' '}
          <span className="tabular-nums">({secondsLeft.toString()}s)</span>
        </>
      )}
    </Button>
  )
}
