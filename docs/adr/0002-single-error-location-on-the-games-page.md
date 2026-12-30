# One error location on the games page

Every request of the games page takes the same path (browser → nginx or the Vite proxy → backend → RAWG), so a network, backend or RAWG failure hits the games, the platforms and the genres together. Showing it in every widget would repeat one problem four times. The games results slot is the one place the page reports a failed request (`GamesResults`): an error panel with the reason, "Retry" when retrying can help (see [0004](0004-retry-rules-for-failed-requests.md)), and "Clear search and filters" when a Filter or Search term is active. One exception: a failed request for the next Page is shown inline under the loaded games, with Retry only (see [0003](0003-infinite-scroll-pagination.md#a-next-page-error-is-shown-inline)), so the games already loaded stay on screen. The genres sidebar, the mobile picker drawers and the desktop platform select only get a one-line fallback (`InlineError`, `SelectPlatformError`).

The side widgets can't show a failed fetch anyway: the genre and platform queries are seeded with bundled `initialData` (see [0001](0001-game-query-in-the-url.md#genre-and-platform-are-slugs-in-the-address-ids-for-rawg)), and a suspense query only throws when it has no data, so a failed refetch leaves the static list usable. Only a render bug reaches their boundaries. The games request is the only one that can fail on its own: a 4xx for a bad Filter combination, an unexpected response shape, a timeout.

Offline is reported in the same slot. TanStack Query pauses a request while the browser is offline instead of failing it, which would leave the skeleton spinning forever: the slot shows an offline panel instead of the skeleton, and a one-line notice above results already loaded. Coming back online resumes the request, or retries after a network error (`isOnline` is a reset key of the results boundary). A connection with no internet still reads as online and surfaces as a network error once the request fails or times out (15 s).

## Considered Options

- **One message per widget** (the previous `WidgetErrorFallback`): repeated the same failure in four places and used a debug look; the side widgets' messages could only ever show for a render bug.
- **A global offline banner** across the page: a second message location for a state only the games slot can be stuck in.
