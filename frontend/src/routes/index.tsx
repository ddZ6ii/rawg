import { createFileRoute } from '@tanstack/react-router'

import { GamesPage } from '@/routes/-pages/games-page'

export const Route = createFileRoute('/')({
  component: GamesPage,
})
