# Load more pagination, outside the URL

RAWG returns the games for a **Game query** one **Page** at a time. The games grid shows the first Page, and a Load more button under it appends the next one. The loaded Pages are a single TanStack Query infinite query (`createGamesInfiniteQueryOptions`), keyed by the Game query only. The results count in the heading is RAWG's `count` for the whole Game query, read from the first Page of that same query, so it needs no second request and doesn't change when more Pages load. Auto-loading on scroll and virtualization are out of scope.

## The Page is not in the URL

The address holds the Game query (see [0001](0001-game-query-in-the-url.md)) and nothing else: Load more doesn't navigate. A reload or a shared link opens the same Game query at the first Page. Back to a Game query whose Pages are still cached restores every Page loaded, since cached games never go stale (`staleTime: Infinity`). The cache drops a Game query nobody has shown for five minutes (TanStack Query's default `gcTime`); going Back to it after that starts again at the first Page.

Rejected alternatives:

- **`?page=3` in the address.** Opening that link would either fetch Pages 1 to 3 before showing anything, or show Page 3 alone with no way to reach Pages 1 and 2. Each click would also add a history entry, so Back would remove Pages one at a time instead of undoing the last change to the Game query. A shared link would also land partway down the list instead of on the view the sender meant.
- **Numbered pagination** (Previous, 1 2 3, Next). The page number would belong in the address, which brings back the problems above, and browsing a catalogue reads better as one growing list.

## The page size is constant

Every request asks for 24 games (`GAMES_PAGE_SIZE`, sent as `page_size`). RAWG finds a Page by offset, `(page − 1) × page_size`, so a page size that changes between requests would skip or repeat games. 24 fills complete rows at 1, 2, 3 and 4 columns, and the grid skeleton shows the same number of cards. The page size is part of the query key through `toGamesParams`: changing the constant gives new cache entries, never a mix of sizes in one list.

## A next-Page error is shown inline

A failed request for the next Page is the one exception to [0002](0002-single-error-location-on-the-games-page.md), which reports every failed request in the games results slot. The games already loaded are still valid, so replacing them with an error panel would lose them for nothing. The message is shown where the Load more button was: "Couldn’t load more games.", with Retry when retrying can help, or followed by the reason (`getErrorMessage`) when it can't, since nothing else on the page explains the failure (`InfiniteScrollFooter`, in a live region). The Pages already loaded stay on screen.

This needs no special handling: a suspense query only throws to its error boundary when it has no data (see 0002), and an infinite query keeps its loaded Pages when fetching the next one fails. The grid shows the error when `isFetchNextPageError` is true, not whenever `error` is set, so a failure from a different fetch of the same query can't show up as a Load more error.
