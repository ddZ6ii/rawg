# Testing

Vitest in `frontend` and `backend` (`@rawg/shared` has no tests of its own: the backend tests cover its schemas); the frontend runs in jsdom, the backend in Node. Tests sit next to the code as `*.test.ts(x)`. Build `@rawg/shared` before running them (`pnpm --filter @rawg/shared run build`).

## Coverage

`pnpm run test:coverage` at the root builds `@rawg/shared`, then measures the backend and the frontend one at a time, so they don't compete for CPU. Each package prints a summary and writes a report to its `coverage/` folder (ignored by Git).

The scope is fixed by `test.coverage` in `frontend/vite.config.ts` and `backend/vitest.config.ts`, so results stay comparable over time:

|          | Included            | Excluded                                                                                                                |
| -------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Frontend | `src/**/*.{ts,tsx}` | tests, `src/tests/`, `src/routes/-tests/`, `src/shared/components/ui/` (shadcn), `src/routeTree.gen.ts`, `src/main.tsx` |
| Backend  | `src/**/*.ts`       | tests, `src/tests/`, `src/index.ts`                                                                                     |

- A source file that no test imports shows up at 0%. Without `include`, Vitest would leave it out of the report.
- `main.tsx` and `index.ts` only start the app.
- `@rawg/shared` is not measured: both apps import its compiled `dist/`.
- There is no threshold: coverage is reported, not a target. It is not part of `pnpm run check` or CI.

## Mutation testing

Coverage shows which lines ran; the mutation score shows whether a test notices when the code is wrong. [Stryker](https://stryker-mutator.io/docs/stryker-js/introduction/) injects small bugs (mutants) and counts how many the tests catch.

`pnpm run test:mutation` at the root builds `@rawg/shared`, then tests the backend and the frontend one at a time. It is slow, so run it on demand: it is not part of `pnpm run check` or CI, and there is no threshold.

| Command                                                          | Use                                      |
| ---------------------------------------------------------------- | ---------------------------------------- |
| `pnpm run test:mutation`                                         | both packages, only what changed         |
| `pnpm run test:mutation --force`                                 | both packages, every mutant              |
| `pnpm --filter backend run test:mutation`                        | one package (build `@rawg/shared` first) |
| `pnpm --filter backend run test:mutation --mutate src/config.ts` | one file                                 |

- **Scope:** `mutate` in each package's `stryker.config.js`, the same files as [coverage](#coverage). Change both together. Unlike Vitest, Stryker needs the test files excluded explicitly.
- **Incremental:** results are saved in `reports/stryker-incremental.json` and reused by the next run. Stryker only detects changes in mutated files and test files. Use `--force` after changing anything else (test helpers, dependencies, config), and for any score or duration you record.
- **Reports:** each package writes `reports/mutation/mutation.html` and `mutation.json` (ignored by Git).
- **Concurrency** is pinned to 4 workers, so results stay comparable. A timeout counts as a caught mutant, so an overloaded machine inflates the score: record scores on an idle one.
- An interrupted run can leave a `.stryker-tmp/` folder behind. Vitest, ESLint, Prettier and Git ignore it, and it is safe to delete when Stryker isn't running.

## Frontend

### Test helpers

`frontend/src/tests/setup.ts` is the Vitest setup file. After each test it also restores every `vi.spyOn` spy (`vi.restoreAllMocks()`), so a spy never leaks into the next test. Helpers live in `frontend/src/tests/utilities/` (import them from `@/tests/utilities`):

| Helper                       | Use                                                                        |
| ---------------------------- | -------------------------------------------------------------------------- |
| `advance-timers`             | `advanceTimers(ms)`/`advanceAsyncTimers(ms)`: move the fake clock in `act` |
| `create-errors`              | `createHttpError(status?, { retryAfter? })`/`createValidationError()`      |
| `create-gate`                | hold a mocked response until the test releases it                          |
| `create-test-query-client`   | production query defaults without retries, so failures fail fast           |
| `render-with-provider`       | wrapper that provides a test `QueryClient`                                 |
| `render-with-router`         | render the real route tree at a given URL                                  |
| `render-hook-with-router`    | render a hook inside a minimal `/` route                                   |
| `fixtures`                   | `createGame(s)`/`createGenre`/`createPlatform`, `toPaginatedResponse`      |
| `games-queries`              | `gameItems`, `gamesRegion` for the games grid                              |
| `track-games-requests`       | record every games request's params; `requestedPages`: their pages         |
| `set-viewport-width`         | make `max-width` media queries match a given width                         |
| `mock-resizable-viewport`    | a viewport that changes width mid-test                                     |
| `mock-intersection-observer` | `setInRange(bool)`: move observed elements in or out of range              |
| `settle`                     | give a navigation, scroll or commit that shouldn't happen the chance to    |
| `silence-console-errors`     | `silenceConsoleErrors()` hides React's logs for errors a boundary catches  |

### API mocks (MSW)

- `frontend/src/tests/msw/handlers.ts` holds the API paths (built from `shared/services/api-endpoints.ts`), the `paginated()` resolver (one page holding every result) and `paginatedPages()` (pages by the request's `page` and `page_size`, with `next` set while more remain), and the default fixture-based handlers. It imports no Vitest, Node or `@/` alias modules, so other runners can reuse it.
- `frontend/src/tests/msw/server.ts` is the Node server started in the test setup.
- Override a handler for one test: `server.use(http.get(API_PATHS.games, paginated([...])))`.
- An unhandled request fails the test.
- After each test the setup resets overrides and removes every `server.events` listener. Register listeners inside the test, never once for a whole file.

### Route tests

Route tests render the real route tree at a URL. They live flat in `frontend/src/routes/-tests/`, one file per behaviour (`search.test.tsx`, `not-found.test.tsx`…), with shared fixtures, queries and setup in `-tests/helpers.ts`. Once a second route has tests, group them into per-route folders.

## Backend

### Route tests

Route tests (`backend/src/routes/*.test.ts`) call the real Express app over HTTP with supertest (`supertest(createApp())`, `createApp` from `backend/src/app.ts`) and mock RAWG with MSW. Everything runs in one Node process, and nothing leaves the machine:

```
test ──supertest──► app on 127.0.0.1:<random port>   (MSW passes it through)
                      └──axios──► api.rawg.io        (MSW answers with a mock)
```

- `RAWG_API_KEY` is set in `backend/vitest.config.ts` (`test.env`), not in a test file: `rawgClient` reads it at import time, before a test file's code runs. Tests use it as `TEST_API_KEY`.
- To assert on what reached RAWG (key, `page`, `page_size`), capture `request.url` in a `server.use` handler. To count the requests that reached RAWG (none, or one when the cache should serve the rest), call `countRequests(RAWG_API_URLS.games)` (`backend/src/tests/utilities/count-requests.ts`) inside the test and read the count with the getter it returns. It registers a `request:start` listener, which the setup removes after each test.
- `createRawgGamesResponse(overrides?)`, `createRawgGenresResponse(overrides?)` and `createRawgPlatformsResponse(overrides?)` (`backend/src/tests/utilities/fixtures.ts`) build a `/games`, `/genres` or `/platforms` response as RAWG sends it, with the API key in `next` (and an empty image URL, `''`, for games and genres).

### Proxy handler tests

Behaviour every proxied route gets from `createProxyHandler` (API key, response cache, RAWG call deadline) is tested once, in `backend/src/lib/proxy-handler.test.ts`, over HTTP through `/games`, the same way as route tests. Route tests cover only what each route passes in: its path, params, upstream and result schema.

### App tests

Behaviour set up in `createApp` for every route, such as the per-IP rate limit, `trust proxy`, the daily RAWG call limits and error handling, is tested in `backend/src/app.test.ts`, the same way as route tests. Pass limits and settings as `createApp` options (`createApp({ perIpPerMin: 1, trustProxyHops: 2 })`), never through `process.env`. Each app has its own limiter store and daily quota, so tests don't share a bucket or a cap. To control the clock of the daily limits, pass `now` (`let t = Date.UTC(…)`, `createApp({ dailyCallCap: 1, now: () => t })`) and move `t` to cross UTC midnight. supertest connects from `127.0.0.1`, which stands in for the nearest proxy: set `X-Forwarded-For` to the header that proxy would forward.

### API mocks (MSW)

- `backend/src/tests/msw/handlers.ts` holds the default handlers. The first passes loopback (`127.0.0.1`) requests through: MSW intercepts every Node HTTP request, including supertest's own request to the app. The others answer RAWG requests, using the URLs from `RAWG_API_URLS` (`backend/src/lib/rawg-client.ts`).
- `backend/src/tests/msw/server.ts` is the Node server started in `backend/src/tests/setup.ts`.
- An unhandled request fails the test. Without this, the app would turn the failed RAWG request into a 5xx and a test expecting an error status would still pass.
- After each test the setup resets overrides, removes every `server.events` listener and clears the response cache (module-level LRU), so a cached response never serves the next test.
