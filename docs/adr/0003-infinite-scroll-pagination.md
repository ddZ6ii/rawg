# Infinite scroll pagination, outside the URL

RAWG returns the games for a **Game query** one **Page** at a time. The games grid shows the first Page, and appends the next one when the user scrolls near its end. The loaded Pages are a single TanStack Query infinite query (`createGamesInfiniteQueryOptions`), keyed by the Game query only. The results count in the heading is RAWG's `count` for the whole Game query, read from the first Page of that same query, so it needs no second request and doesn't change when more Pages load. Virtualization and restoring the scroll position on Back are out of scope.

## The next Page loads near the end of the list

`InfiniteScrollFooter`, under the grid, shows "Showing X of Y results" and is also what triggers the next Page: `useOnIntersect` watches it with an `IntersectionObserver` and requests the next Page once it is within 600px of the bottom of the viewport, about 1.5 rows before the end. A full viewport of margin could request Page 2 on load on very tall screens, doubling the RAWG calls of each Filter change (each client has a daily limit, see [0005](0005-rate-limiting.md)).

The footer is observed only while a request is allowed. An observer always reports once when it starts observing, so a new one each time a request is allowed again also covers a footer that is still in range. Each condition prevents a specific problem:

| Condition               | Without it                                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------------- |
| `!isFetchNextPageError` | endless requests: the footer is still in range after a failure, so each failure triggers the next request |
| `!isFetching`           | loading stalls: with no new observer after a fetch, a footer still in range never reports again           |
| `!isPending`            | the previous Game query, still on screen while the new one loads, requests its next Page                  |
| `hasNextPage`           | the footer is still observed after the last Page, for nothing                                             |

Rejected alternatives:

- **A Load more button** (the previous design). It spends fewer RAWG calls, but browsing a catalogue means a click every 24 games.
- **`react-intersection-observer`.** A dependency for about 20 lines, and the conditions above would still be ours to write.
- **A ref on the last card.** It ties the grid to paging, and needs the same conditions.

## The Page is not in the URL

The address holds the Game query (see [0001](0001-game-query-in-the-url.md)) and nothing else: loading a Page doesn't navigate. A reload or a shared link opens the same Game query at the first Page. Back to a Game query whose Pages are still cached restores every Page loaded, since cached games never go stale (`staleTime: Infinity`). The cache drops a Game query nobody has shown for five minutes (TanStack Query's default `gcTime`); going Back to it after that starts again at the first Page.

Rejected alternatives:

- **`?page=3` in the address.** Opening that link would either fetch Pages 1 to 3 before showing anything, or show Page 3 alone with no way to reach Pages 1 and 2. Each Page loaded would also add a history entry, so Back would remove Pages one at a time instead of undoing the last change to the Game query. A shared link would also land partway down the list instead of on the view the sender meant.
- **Numbered pagination** (Previous, 1 2 3, Next). The page number would belong in the address, which brings back the problems above, and browsing a catalogue reads better as one growing list.

## The page size is constant

Every request asks for 24 games (`GAMES_PAGE_SIZE`, sent as `page_size`). RAWG finds a Page by offset, `(page − 1) × page_size`, so a page size that changes between requests would skip or repeat games. 24 fills complete rows at 1, 2, 3 and 4 columns, and the grid skeleton shows the same number of cards. The page size is part of the query key through `toGamesParams`: changing the constant gives new cache entries, never a mix of sizes in one list.

## A next-Page error is shown inline

A failed request for the next Page is the one exception to [0002](0002-single-error-location-on-the-games-page.md), which reports every failed request in the games results slot. The games already loaded are still valid, so replacing them with an error panel would lose them for nothing. The message is shown under the count: "Couldn’t load more games.", with Retry when retrying can help, or followed by the reason (`getErrorMessage`) when it can't, since nothing else on the page explains the failure (`InfiniteScrollFooter`, in a live region). The Pages already loaded stay on screen.

This needs no special handling: a suspense query only throws to its error boundary when it has no data (see 0002), and an infinite query keeps its loaded Pages when fetching the next one fails. The grid shows the error when `isFetchNextPageError` is true, not whenever `error` is set, so a failure from a different fetch of the same query can't show up as a next-Page error.

After an error, only Retry requests the Page again, never scrolling. Retry moves focus to the count: the button disappears while the Page loads, and focus would otherwise be lost. Offline is not an error: the request is paused, and the footer says that more games will load once back online.
