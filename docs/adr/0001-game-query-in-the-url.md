# The Game query lives in the URL

The **Game query** (see `GLOSSARY.md`) is kept in the address (`/?genre=action&platform=playstation&search=zelda&sort=-rating`) so a view can be reloaded, shared, bookmarked and stepped through with Back and Forward. TanStack Router owns navigation and the URL; TanStack Query stays the only owner of cached data.

<!-- To complete in the docs step of #74: slugs over ids, stripped defaults,
     dropping invalid values, the non-blocking loader prefetch, no intent preload. -->

## Scroll to the top comes from the router

A new Game query starts at the top of the page because every change is a navigation, and TanStack Router resets the window scroll on navigation (`resetScroll`, on by default, even with `scrollRestoration: false`). The app has no scroll logic of its own: the former `useScrollToTopOnChange` hook was dropped, as it duplicated the reset. Trade-off: the scroll now happens when the address changes, while the previous results are still on screen dimmed, rather than once the new results have rendered. Re-selecting the current value doesn't navigate, so it doesn't scroll.

## Invalid and unknown values are removed from the address

Before loading, the index route rebuilds the address from the Game query (`toGamesSearch(toGameQuery(search))`) and, when it differs, redirects to the clean address with replace. Malformed values, unknown slugs and unknown parameters (such as `utm_source`) are all removed this way; nothing in the app reads tracking parameters, so this is revisited if analytics is added. Slugs are checked against the static genre snapshot (and the platform one once Platform moves to the address), not the live lists: a genre RAWG adds later is dropped from the address until the snapshot is refreshed.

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
