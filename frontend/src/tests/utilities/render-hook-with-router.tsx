import {
  type AnyValidator,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, waitFor } from '@testing-library/react'
import { useEffect } from 'react'

import { searchParamsOptions } from '@/shared/utilities'

/**
 * Renders `hook` inside the `/` route of a minimal router, so hooks that use
 * `getRouteApi('/')` read and write real search params. Pass the app route's
 * `validateSearch` so the search params match the app's; search params are
 * parsed and stringified as in the app router.
 *
 * `result.current` holds the hook's latest return value, like `renderHook`.
 */
export async function renderHookWithRouter<T>(
  hook: () => T,
  {
    url = '/',
    validateSearch,
  }: { url?: string; validateSearch?: AnyValidator } = {},
) {
  const result: { current: T | undefined } = { current: undefined }

  function HookProbe() {
    const value = hook()
    useEffect(() => {
      result.current = value
    })
    return null
  }

  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    validateSearch,
    component: HookProbe,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: [url] }),
    ...searchParamsOptions,
  })

  render(<RouterProvider router={router} />)
  await waitFor(() => {
    if (result.current === undefined) throw new Error('hook not rendered yet')
  })

  return { result: result as { current: T }, router }
}
