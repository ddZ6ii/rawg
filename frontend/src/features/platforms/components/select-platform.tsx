import { useSuspenseQuery } from '@tanstack/react-query'
import { RefreshCcw, TriangleAlertIcon } from 'lucide-react'
import { memo, useId } from 'react'

import type { Platform } from '@rawg/shared'

import { paginatedPlatformsByName } from '@/features/platforms/data'
import { createPlatformsQueryOptions } from '@/features/platforms/services'
import { ALL_PLATFORMS_LABEL } from '@/features/platforms/utilities'
import {
  Button,
  ErrorIcon,
  Field,
  FieldLabel,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  Spinner,
  useTryAgain,
} from '@/shared'

const NO_SELECTION = {
  name: ALL_PLATFORMS_LABEL,
  value: 'all',
} as const

function PlatformField({
  children,
  htmlFor,
}: React.PropsWithChildren<{ htmlFor: string }>) {
  return (
    <Field className="w-fit gap-0.5">
      <FieldLabel
        htmlFor={htmlFor}
        className="text-muted-foreground text-xs whitespace-nowrap"
      >
        Platform
      </FieldLabel>
      {children}
    </Field>
  )
}

const SelectPlatform = memo(function SelectPlatform({
  selectedPlatform,
  onSelectPlatform,
}: {
  selectedPlatform: Platform | null
  onSelectPlatform: (platform: Platform | null) => void
}) {
  const triggerId = useId()
  const { data: platforms } = useSuspenseQuery(
    createPlatformsQueryOptions({
      initialData: paginatedPlatformsByName,
      options: { ordering: 'name' },
    }),
  )

  if (platforms.length === 0) {
    return null
  }

  return (
    <PlatformField htmlFor={triggerId}>
      <Select
        value={
          selectedPlatform ? String(selectedPlatform.id) : NO_SELECTION.value
        }
        onValueChange={(nextValue) => {
          const nextPlatform =
            nextValue === NO_SELECTION.value
              ? null
              : platforms.find((platform) => nextValue === String(platform.id))
          if (nextPlatform === undefined) {
            throw new Error(`Platform with value ${nextValue} not found`)
          }
          onSelectPlatform(nextPlatform)
        }}
      >
        <SelectTrigger
          id={triggerId}
          className="min-w-48 justify-between px-2 capitalize data-[size=default]:h-10 md:w-fit md:px-3 [&>svg:last-of-type]:hidden md:[&>svg:last-of-type]:block"
        >
          <SelectValue className="hidden capitalize md:block">
            {selectedPlatform?.name ?? NO_SELECTION.name}
          </SelectValue>
        </SelectTrigger>

        <SelectContent position="popper" align="end" className="capitalize">
          <SelectGroup>
            <SelectLabel>Platforms</SelectLabel>
            <SelectItem value={NO_SELECTION.value} className="border-b">
              {NO_SELECTION.name}
            </SelectItem>
            {platforms.map((platform) => (
              <SelectItem key={platform.id} value={String(platform.id)}>
                {platform.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </PlatformField>
  )
})

function SelectPlatformSkeleton() {
  const triggerId = useId()

  return (
    <PlatformField htmlFor={triggerId}>
      <Select defaultValue="Loading platforms..." disabled>
        <SelectTrigger
          id={triggerId}
          className="min-w-48 justify-between px-2 data-[size=default]:h-10 md:w-fit md:px-3 [&>svg:last-of-type]:hidden md:[&>svg:last-of-type]:block"
        >
          <div className="flex items-center gap-2">
            <Spinner className="size-4" />
            <SelectValue className="hidden md:block">Loading...</SelectValue>
          </div>
        </SelectTrigger>
      </Select>
    </PlatformField>
  )
}

/**
 * Stands in for `SelectPlatform` when it fails, with the same label and size
 * so the toolbar doesn't shift. Its one button retries when retrying can help,
 * and is otherwise a disabled "Unavailable" placeholder.
 */
function SelectPlatformError({
  error,
  onRetry,
}: {
  error: unknown
  onRetry: () => void
}) {
  const triggerId = useId()
  const reasonId = useId()
  const { isShown: canRetry, secondsLeft } = useTryAgain(error)

  const hasToWait = secondsLeft > 0
  const countdown = hasToWait ? ` (${secondsLeft.toString()}s)` : ''

  return (
    <PlatformField htmlFor={triggerId}>
      <span id={reasonId} role="alert" className="sr-only">
        Couldn’t load platforms.
      </span>

      <Button
        type="button"
        id={triggerId}
        disabled={!canRetry}
        aria-disabled={hasToWait}
        aria-describedby={reasonId}
        aria-label={
          canRetry
            ? `Retry loading platforms${countdown}`
            : 'Platform unavailable'
        }
        variant="outline"
        className="h-10 min-w-48 justify-start aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        onClick={canRetry && !hasToWait ? onRetry : undefined}
      >
        {canRetry ? <RefreshCcw aria-hidden /> : <ErrorIcon error={error} />}
        {canRetry ? (
          <span className="tabular-nums">Retry loading{countdown}</span>
        ) : (
          'Unavailable'
        )}
        {canRetry && (
          <TriangleAlertIcon aria-hidden className="text-destructive ml-auto" />
        )}
      </Button>
    </PlatformField>
  )
}

export { SelectPlatform, SelectPlatformError, SelectPlatformSkeleton }
