import { WifiOff } from 'lucide-react'

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared'

/**
 * The games results slot while offline with no games to show. No action: the
 * paused request resumes on its own once back online.
 */
function GamesOfflinePanel() {
  return (
    <Empty className="min-h-96 border">
      <EmptyMedia variant="icon">
        <WifiOff aria-hidden />
      </EmptyMedia>
      <EmptyHeader role="status">
        <EmptyTitle>
          <h2>You&rsquo;re offline</h2>
        </EmptyTitle>
        <EmptyDescription>
          Games will load automatically when you&rsquo;re back online.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** One line above games already loaded, while offline. */
function GamesOfflineNotice() {
  return (
    <Alert
      data-testid="offline-notice"
      variant="warning"
      role="status"
      className="mb-4"
    >
      <WifiOff aria-hidden />
      <AlertTitle>You&rsquo;re offline.</AlertTitle>
      <AlertDescription>
        Showing saved results. They&rsquo;ll refresh when you&rsquo;re back
        online.
      </AlertDescription>
    </Alert>
  )
}

export { GamesOfflineNotice, GamesOfflinePanel }
