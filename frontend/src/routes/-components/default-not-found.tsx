import { Gamepad2 } from 'lucide-react'

import { ButtonLink, PageMessage } from '@/shared'

export function DefaultNotFoundComponent() {
  return (
    <PageMessage
      icon={Gamepad2}
      title="404"
      heading="Page not found"
      description="This page doesn't exist. It may have moved, or the link is broken."
      className="grow"
      actions={
        // replace: browser Back shouldn't land on the 404 again
        <ButtonLink to="/" replace>
          Back to games
        </ButtonLink>
      }
    />
  )
}
