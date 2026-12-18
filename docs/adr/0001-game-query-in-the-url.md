# The Game query lives in the URL

The **Game query** (see `GLOSSARY.md`) is kept in the address (`/?genre=action&platform=playstation&search=zelda&sort=-rating`) so a view can be reloaded, shared, bookmarked and stepped through with Back and Forward. TanStack Router owns navigation and the URL; TanStack Query stays the only owner of cached data.

Rejected alternatives:

- **Keep the Game query in React state** (the previous design). Reloading loses it, it can't be shared or bookmarked, and Back leaves the app instead of undoing the last change.
- **Let the router cache the data** (route loaders returning the games, `useLoaderData` in the page). The app would have two caches with two sets of freshness rules, and the genre and platform queries, which aren't tied to a route, would stay in TanStack Query anyway. The router's own loader cache is turned off instead (`defaultPreloadStaleTime: 0`), and the loader only starts a TanStack Query fetch (see below).

## Genre and Platform are slugs in the address, ids for RAWG

The address names a Genre or Platform by its RAWG slug (`?genre=role-playing-games-rpg`), not its id (`?genre=5`), so a link can be read before it's opened. RAWG filters by id, so `toGameQuery` resolves each slug to the full object, and `toGamesParams` sends its id: query keys and API calls are the same as before the address held the Game query.

Resolving must be synchronous, or the first render of a deep link would wait on the network. The slugs are looked up in static snapshots of the genre and platform lists (`features/genres/data/`, `features/platforms/data/`), which also seed those queries as `initialData`. Rejected alternative: ids in the address. No lookup is needed, but links are opaque, and a reader can't tell what `?genre=5&platform=2` shows.

## Defaults are left out of the address

The default Game query (no Filters, no Search term, relevance order) is a bare `/`. `toGamesSearch` leaves out every unset value, and relevance is the unset Sort order (`sortOrder: null`), so it never appears as `sort=`. Choosing "All Genres", "All Platforms" or relevance removes that key, and a blank Search term is treated as no Search term. Every address is canonical: one Game query, one address, so two links to the same view are identical and comparing address strings is enough to tell whether a Game query changed (`useGameQuery` skips a navigation that wouldn't change the address).

Rejected alternative: the router's `stripSearchParams` middleware with default values. The canonical redirect below already removes defaults, through the same round trip that removes invalid values, so a middleware would be a second mechanism doing the same job.

## Scroll to the top comes from the router

A new Game query starts at the top of the page because every change is a navigation, and TanStack Router resets the window scroll on navigation (`resetScroll`, on by default, even with `scrollRestoration: false`). The app has no scroll logic of its own: the former `useScrollToTopOnChange` hook was dropped, as it duplicated the reset. Trade-off: the scroll now happens when the address changes, while the previous results are still on screen dimmed, rather than once the new results have rendered. Re-selecting the current value doesn't navigate, so it doesn't scroll.

## Typing a Search term adds one history entry per session

The search box commits the **Search term** after a debounce, so one typed word produces several commits. Pushing each would make Back walk through every pause (`zel`, `zelda`); replacing each would overwrite the view the user typed from, so Back would skip past it. Instead, the first commit of a typing session pushes a new history entry, and later commits replace that entry. The entries typing creates are marked in their history state (`HistoryState.typingSession`): `setSearch` replaces when the current entry carries the mark and pushes otherwise. Every other navigation leaves the mark off (the router stores an empty state when `navigate` gets none), so a Genre, Platform or Sort order change, "Clear filters" or the canonical redirect ends the session. Back and Forward restore each entry's own state: typing after going Back to an entry typing created continues that session and replaces it, while typing on any other entry pushes. "Clear search" is a deliberate action, not a pause in typing: it goes through its own `clearSearch` (the search box's `onClear`, separate from the typed commits of `onSearch`), always pushes and leaves the mark off, so the cleared term, even one typed seconds before, stays one Back away and the next keystroke starts a new session. Erasing the term with the keyboard is a typed commit and follows the session rule; inside a session it replaces the entry, which can leave two identical entries when the view typed from had no Search term either. Accepted: rare, and avoiding it would mean reading the previous history entry, which the router doesn't expose.

The search box keeps its own draft and resyncs from the URL only when the Search term changes from outside (Back, Forward, a deep link), never on the echo of its own commit, so the address catching up doesn't overwrite what the user is typing. A draft still waiting for the debounce when the user goes Back or Forward is dropped, so it never replaces the entry they moved to. `useGameQuery` counts history moves (`traversalKey`, from the history's `BACK`, `FORWARD` and `GO` actions) and `GamesToolbar` passes it as the search box's `key`: a move remounts the box, which resets the draft from the URL and cancels the pending commit on unmount, even when both entries hold the same Search term. A Genre click or any other push doesn't remount it, so a draft typed just before is kept. The box sits at one fixed place in `GamesToolbar` for both layouts, so a desktop/mobile switch doesn't remount it either.

## Search params are not JSON-parsed

The router JSON-parses search params by default, and JSON-quotes any string that would parse, so it round-trips. Every key of the Game query is a flat string, so `router.ts` turns the JSON layer off (`searchParamsOptions` in `shared/utilities/search-params.ts`). A Search term is kept as written in the address: typing `2048` gives `?search=2048`, not `?search=%222048%22`, and a hand-written `?search=1.50`, `?search=1e3` or `?search=null` keeps its wording instead of becoming `1.5`, `1000` or no term. The router's own decoding still turns a value that reads back identically into a number or boolean (`?search=2048` arrives as `2048`), so `GamesSearchSchema` accepts those and converts them back to the exact text. Every comparison with `location.searchStr` (the canonical redirect, `useGameQuery`) goes through `isCurrentSearchParams`, which serializes the same way as the router. Trade-off: an address saved before this change with a quoted Search term (`?search=%222048%22`) now searches for `"2048"`, quotes included; only number-, `true`/`false`- or `null`-named Search terms are affected. A future array or object param would need JSON parsing back.

## Invalid and unknown values are removed from the address

Before loading, the index route rebuilds the address from the Game query (`toGamesSearch(toGameQuery(search))`) and, when it differs, redirects to the clean address with replace. Malformed values, unknown slugs and unknown parameters (such as `utm_source`) are all removed this way; nothing in the app reads tracking parameters, so this is revisited if analytics is added. Slugs are checked against the static genre and platform snapshots, not the live lists: a genre or platform RAWG adds later is dropped from the address until the snapshot is refreshed.

Rejected alternatives:

- **Show an error or the 404 page for an invalid value.** One typo, or an old link to a removed genre, would break a shared view that still has usable parts; dropping only the bad value keeps the rest.
- **Keep invalid values in the address and ignore them.** One view would then have many addresses: shared links and bookmarks of the same view would differ, and `useGameQuery` could no longer compare address strings to skip a navigation that changes nothing.

## The loader starts the games fetch without waiting for it

The index route's loader depends on the Game query (`loaderDeps`) and, on every change, starts the games request through the same query options the page uses (`createGamesInfiniteQueryOptions`), without awaiting it. The fetch starts as soon as the address changes, instead of after the page has rendered with the new Game query, and navigation is never blocked: the address and the controls update at once, while the previous results stay on screen, dimmed, until the new ones arrive. TanStack Query stays the only cache. The loader returns nothing, the page reads the games with `useSuspenseInfiniteQuery`, and both share one query key, so a navigation sends exactly one request and going Back to a Game query already in the cache sends none (`defaultPreloadStaleTime: 0` leaves that decision to TanStack Query). A failed fetch is caught in the loader and reaches the page's error boundary at render time, so the router never shows its error page for it.

There is no route pending component. On a first load or a cold deep link the route renders at once and the results show their own skeleton while the request is in flight. Rejected alternative: awaiting the fetch in the loader. The router would then keep the previous view, or a route pending component, until the games arrive, which delays the address and the controls and duplicates the skeleton the page already has.

The route tests can't tell the loader's request from the page's during a navigation, as both fire almost together. They preload the route instead (`router.preloadRoute`), which runs the loader without rendering the page. This doesn't contradict [No preloading on intent](#no-preloading-on-intent): the test calls the preload directly only to observe the loader.

## No preloading on intent

The router never preloads a route on hover or focus. `defaultPreload: false` is the router's default; `router.ts` sets it explicitly so the choice is visible next to the other router options.

Rejected alternative: `defaultPreload: 'intent'`, which the router docs recommend alongside TanStack Query. The Genre, Platform and Sort order controls are toggle buttons that navigate on click, not links, so intent preloading would first need them turned into links; and preloading every option a pointer passes over would send games requests for views the user never opens. Revisited if the controls become links.

## Routes are files

Routes are declared as files in `frontend/src/routes/`, and the TanStack Router Vite plugin generates the route tree and splits each route into its own chunk. Adding a page, such as a game detail page, is adding a file, and links and search params are type-checked against the generated tree. Route files stay thin, so the logic stays in the feature folders. Rejected alternative: a code-based route tree. It works without the plugin, but splitting and type registration are then written by hand for every route.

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
| `GameQuery`   | `features/games/types`       | `useGameQuery` and the controls, heading and results | full object         | `genre` `platform` `search` `sortOrder`         | `null`     |
| `GamesParams` | `@rawg/shared` (game schema) | the backend request, mirrored to RAWG                | id, as a string     | `genres` `parent_platforms` `search` `ordering` | key absent |

Components never handle `GamesSearch` or `GamesParams`: they receive a `GameQuery`, and only `useGameQuery` reads and writes the URL.
