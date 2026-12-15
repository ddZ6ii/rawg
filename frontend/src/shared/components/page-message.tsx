import type { LucideIcon } from 'lucide-react'

import { cn } from '@/shared/lib'

type PageMessageProps = {
  icon: LucideIcon
  /** Large display text above the heading, e.g. "404". */
  title: string
  heading: string
  description: React.ReactNode
  /** Buttons or links, laid out in one wrapping row. */
  actions: React.ReactNode
  /** Extra content between the description and the actions. */
  children?: React.ReactNode
  className?: string
}

/**
 * Full-page message (error, not found…): icon, title, heading, description
 * and actions, centred. Renders the page's `<main>` landmark, so render it
 * only where no other `<main>` is mounted.
 */
export function PageMessage({
  icon: Icon,
  title,
  heading,
  description,
  actions,
  children,
  className,
}: PageMessageProps) {
  return (
    <main
      className={cn(
        'grid place-content-center justify-items-center gap-6 p-4 text-center',
        className,
      )}
    >
      <Icon aria-hidden className="text-muted-foreground size-24 lg:size-40" />
      <span className="font-heading text-6xl font-semibold lg:text-8xl">
        {title}
      </span>
      <h1 className="text-xl font-semibold lg:text-2xl">{heading}</h1>
      <p className="text-muted-foreground max-w-prose">{description}</p>

      {children}

      <div className="flex flex-wrap justify-center gap-2">{actions}</div>
    </main>
  )
}
