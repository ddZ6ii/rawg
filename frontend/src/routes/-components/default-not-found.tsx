import { Gamepad2 } from 'lucide-react'

import { ButtonLink } from '@/shared'

export function DefaultNotFoundComponent() {
  return (
    <main className="grid grow place-content-center justify-items-center gap-6 p-4 text-center">
      <Gamepad2
        aria-hidden
        className="text-muted-foreground size-24 lg:size-40"
      />
      <h1 className="text-6xl font-semibold lg:text-8xl">404</h1>
      <p className="text-muted-foreground max-w-prose">
        This page doesn&apos;t exist. It may have moved, or the link is broken.
      </p>

      {/* replace: browser Back shouldn't land on the 404 again */}
      <ButtonLink to="/" replace>
        Back to games
      </ButtonLink>
    </main>
  )
}
