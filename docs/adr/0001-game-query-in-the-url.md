# The Game query lives in the URL

The **Game query** (see `GLOSSARY.md`) is kept in the address (`/?genre=action&platform=playstation&search=zelda&sort=-rating`) so a view can be reloaded, shared, bookmarked and stepped through with Back and Forward. TanStack Router owns navigation and the URL; TanStack Query stays the only owner of cached data.

<!-- To complete in the docs step of #74: slugs over ids, stripped defaults,
     dropping invalid values, no intent preload. -->

## Scroll to the top comes from the router

A new Game query starts at the top of the page because every change is a navigation, and TanStack Router resets the window scroll on navigation (`resetScroll`, on by default, even with `scrollRestoration: false`). The app has no scroll logic of its own: the former `useScrollToTopOnChange` hook was dropped, as it duplicated the reset. Trade-off: the scroll now happens when the address changes, while the previous results are still on screen dimmed, rather than once the new results have rendered. Re-selecting the current value doesn't navigate, so it doesn't scroll.

## Typing a Search term adds one history entry per session

The search box commits the **Search term** after a debounce, so one typed word produces several commits. Pushing each would make Back walk through every pause (`zel`, `zelda`); replacing each would overwrite the view the user typed from, so Back would skip past it. Instead, the first commit of a typing session pushes a new history entry, and later commits replace that entry. The entries typing creates are marked in their history state (`HistoryState.typingSession`): `setSearch` replaces when the current entry carries the mark and pushes otherwise. Every other navigation leaves the mark off (the router stores an empty state when `navigate` gets none), so a Genre, Platform or Sort order change, "Clear filters" or the canonical redirect ends the session. Back and Forward restore each entry's own state: typing after going Back to an entry typing created continues that session and replaces it, while typing on any other entry pushes. "Clear search" is a deliberate action, not a pause in typing: it goes through its own `clearSearch` (the search box's `onClear`, separate from the typed commits of `onSearch`), always pushes and leaves the mark off, so the cleared term, even one typed seconds before, stays one Back away and the next keystroke starts a new session. Erasing the term with the keyboard is a typed commit and follows the session rule; inside a session it replaces the entry, which can leave two identical entries when the view typed from had no Search term either. Accepted: rare, and avoiding it would mean reading the previous history entry, which the router doesn't expose.

The search box keeps its own draft and resyncs from the URL only when the Search term changes from outside (Back, Forward, a deep link), never on the echo of its own commit, so the address catching up doesn't overwrite what the user is typing. A draft still waiting for the debounce when the user goes Back or Forward is dropped, so it never replaces the entry they moved to. `useGameQuery` counts history moves (`traversalKey`, from the history's `BACK`, `FORWARD` and `GO` actions) and the page passes it as the search box's `key`: a move remounts the box, which resets the draft from the URL and cancels the pending commit on unmount, even when both entries hold the same Search term. A Genre click or any other push doesn't remount it, so a draft typed just before is kept.

Known limitation: the router's default search serialization goes through JSON. A number-like or `true`/`false`/`null` Search term round-trips exactly but shows quoted in the address (`2048` becomes `?search=%222048%22`), and a hand-written unquoted address loses its wording (`?search=1.50` becomes `1.5`, `?search=null` is dropped). Accepted for now: app-generated addresses are exact and RAWG always receives what the search box shows. Keeping search params as raw strings is tracked in #87.

## Invalid and unknown values are removed from the address

Before loading, the index route rebuilds the address from the Game query (`toGamesSearch(toGameQuery(search))`) and, when it differs, redirects to the clean address with replace. Malformed values, unknown slugs and unknown parameters (such as `utm_source`) are all removed this way; nothing in the app reads tracking parameters, so this is revisited if analytics is added. Slugs are checked against the static genre and platform snapshots, not the live lists: a genre or platform RAWG adds later is dropped from the address until the snapshot is refreshed.

## The loader starts the games fetch without waiting for it

The index route's loader depends on the Game query (`loaderDeps`) and, on every change, starts the games request through the same query options the page uses (`createGamesQueryOptions`), without awaiting it. The fetch starts as soon as the address changes, instead of after the page has rendered with the new Game query, and navigation is never blocked: the address and the controls update at once, while the previous results stay on screen, dimmed, until the new ones arrive. TanStack Query stays the only cache. The loader returns nothing, the page reads the games with `useSuspenseQuery`, and both share one query key, so a navigation sends exactly one request and going Back to a Game query already in the cache sends none (`defaultPreloadStaleTime: 0` leaves that decision to TanStack Query). A failed fetch is caught in the loader and reaches the page's error boundary at render time, so the router never shows its error page for it.

There is no route pending component. On a first load or a cold deep link the route renders at once and the results show their own skeleton while the request is in flight. Rejected alternative: awaiting the fetch in the loader. The router would then keep the previous view, or a route pending component, until the games arrive, which delays the address and the controls and duplicates the skeleton the page already has.

The route tests can't tell the loader's request from the page's during a navigation, as both fire almost together. They preload the route instead (`router.preloadRoute`), which runs the loader without rendering the page. This doesn't contradict "no intent preload": the app never preloads on hover or focus (`defaultPreload: false`), and the test calls the preload directly only to observe the loader.

## Three forms of the Game query in code

The same Game query takes three shapes, one per boundary. Each is converted to the next by a pure function in `frontend/src/features/games/utilities/`.

```
URL  ?genre=action
  │  GamesSearchSchema: validates, drops invalid values
  ▼
GamesSearch  { genre: 'action' }                            URL search params
  │  toGameQuery(search, lists)         ▲  toGamesSearch(gameQuery), on navigate
  ▼                                      │
GameQuery   { genre: { id: 4, … }, platform: null, … }     app state and props
  │  toGamesParams(gameQuery)
  ▼
GamesParams  { genres: '4' }                                request to /api/games, then RAWG
```

| Type          | Defined in                   | Used for                                             | Genre / Platform as | Keys                                            | Unset is   |
| ------------- | ---------------------------- | ---------------------------------------------------- | ------------------- | ----------------------------------------------- | ---------- |
| `GamesSearch` | `features/games/schemas`     | the index route's search params                      | slug                | `genre` `platform` `search` `sort`              | key absent |
| `GameQuery`   | `features/games/types`       | `useGameQuery` and the controls, heading and results | full object         | `genre` `platform` `search` `ordering`          | `null`     |
| `GamesParams` | `@rawg/shared` (game schema) | the backend request, mirrored to RAWG                | id, as a string     | `genres` `parent_platforms` `search` `ordering` | key absent |

Components never handle `GamesSearch` or `GamesParams`: they receive a `GameQuery`, and only `useGameQuery` reads and writes the URL.
