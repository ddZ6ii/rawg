import {
  CircleHelp,
  type LucideIcon,
  ServerCrash,
  TriangleAlert,
  WifiOff,
} from 'lucide-react'

import { type ErrorKind, getErrorKind } from '@/shared/utilities'

const ICONS: Record<ErrorKind, LucideIcon> = {
  network: WifiOff,
  server: ServerCrash,
  client: TriangleAlert,
  unknown: CircleHelp,
}

/** Decorative icon for what failed (see `ErrorKind`). Pair it with text. */
export function ErrorIcon({
  error,
  className,
}: {
  error: unknown
  className?: string
}) {
  const kind = getErrorKind(error)
  const Icon = ICONS[kind]

  return <Icon aria-hidden data-kind={kind} className={className} />
}
