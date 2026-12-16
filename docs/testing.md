# Testing

Vitest in `frontend` and `backend` (`@rawg/shared` has no tests yet); the frontend runs in jsdom. Tests sit next to the code as `*.test.ts(x)`. Build `@rawg/shared` before running them (`pnpm --filter @rawg/shared run build`).

## Frontend test helpers

`frontend/src/tests/setup.ts` is the Vitest setup file. After each test it also restores every `vi.spyOn` spy (`vi.restoreAllMocks()`), so a spy never leaks into the next test. Helpers live in `frontend/src/tests/utilities/` (import them from `@/tests/utilities`):

| Helper                     | Use                                                                       |
| -------------------------- | ------------------------------------------------------------------------- |
| `create-errors`            | `createHttpError(status?)`/`createValidationError()` for error handling   |
| `create-gate`              | hold a mocked response until the test releases it                         |
| `create-test-query-client` | production query defaults without retries, so failures fail fast          |
| `render-with-provider`     | wrapper that provides a test `QueryClient`                                |
| `render-with-router`       | render the real route tree at a given URL                                 |
| `render-hook-with-router`  | render a hook inside a minimal `/` route                                  |
| `fixtures`                 | `createGame`/`createGenre`/`createPlatform`, `toPaginatedResponse`        |
| `track-games-requests`     | record the query params of every games request, in order                  |
| `set-viewport-width`       | make `max-width` media queries match a given width                        |
| `mock-resizable-viewport`  | a viewport that changes width mid-test                                    |
| `settle`                   | give a navigation, scroll or commit that shouldn't happen the chance to   |
| `silence-console-errors`   | `silenceConsoleErrors()` hides React's logs for errors a boundary catches |

## API mocks (MSW)

- `frontend/src/tests/msw/handlers.ts` holds the API paths (built from `shared/services/api-endpoints.ts`), a `paginated()` resolver and the default fixture-based handlers. It imports no Vitest, Node or `@/` alias modules, so other runners can reuse it.
- `frontend/src/tests/msw/server.ts` is the Node server started in the test setup.
- Override a handler for one test: `server.use(http.get(API_PATHS.games, paginated([...])))`.
- An unhandled request fails the test.
- After each test the setup resets overrides and removes every `server.events` listener. Register listeners inside the test, never once for a whole file.

## Route tests

Route tests render the real route tree at a URL. They live flat in `frontend/src/routes/-tests/`, one file per behaviour (`search.test.tsx`, `not-found.test.tsx`…), with shared fixtures, queries and setup in `-tests/helpers.ts`. Once a second route has tests, group them into per-route folders.
