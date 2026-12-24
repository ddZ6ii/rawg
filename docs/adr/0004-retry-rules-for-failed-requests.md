# Retry rules for failed requests

A failed request raises two questions. Should TanStack Query send it again on its own (auto-retry: up to 3 more attempts, with its backoff)? Can the user send it again from the retry button (Try again on the games error panel, Retry on Load more, the inline errors and the platform select), and from when? One rule used to answer both (`isRetryableError`). The backend's rate limits made the answers differ: some errors mean "not before this time", and some cost a RAWG call on every attempt. `shouldAutoRetry` and `getTryAgain` (`shared/utilities/error.ts`) answer them separately, following the table below. Where the error is shown is decided in [0002](0002-single-error-location-on-the-games-page.md).

## Errors and what happens

| Error                                    | When it happens                                                                                                                                    | Auto-retry | Retry button                       | Message                                                                                  |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| No response (network)                    | Offline, DNS failure, connection refused, or no answer within 15 s (`API_TIMEOUT_MS`)                                                              | Yes        | Now                                | Can’t reach the server. Check your connection.                                           |
| `ValidationError`                        | A 2xx whose body doesn't match the shared schema                                                                                                   | No         | None                               | Something went wrong on our end. Please try again later.                                 |
| 400                                      | The backend rejects the query parameters (`InvalidInputError`), or RAWG's own 400 passed through                                                   | No         | None                               | Something went wrong with that request.                                                  |
| 404                                      | RAWG's 404 passed through                                                                                                                          | No         | None                               | We couldn’t find what you were looking for.                                              |
| 429 with `Retry-After`                   | The per-IP limit (`RATE_LIMIT_PER_IP_PER_MIN`, 60 by default) is reached. `Retry-After` is the seconds left in the one-minute window               | No         | Disabled, counts down to `retryAt` | Too many requests. Please wait a moment and try again.                                   |
| Other 4xx                                | RAWG's own 4xx passed through (401 for a bad API key, for example), or a 429 with no `Retry-After`                                                 | No         | None                               | Something went wrong with that request.                                                  |
| 500                                      | An unexpected backend error                                                                                                                        | Yes        | Now                                | The server is having issues. Please try again shortly.                                   |
| 502                                      | RAWG can't be reached, or its response fails the backend's schema                                                                                  | Yes        | Now                                | The server is having issues. Please try again shortly.                                   |
| 503 without `Retry-After`, any other 5xx | RAWG's own 5xx, passed through                                                                                                                     | Yes        | Now                                | The server is having issues. Please try again shortly.                                   |
| 503 with `Retry-After` (daily cap)       | The backend's daily cap on RAWG calls (`RAWG_DAILY_CALL_CAP`, 600 by default) is reached. `Retry-After` is the seconds until the next UTC midnight | No         | Hidden                             | Daily limit reached. New searches will be available after HH:MM. (`retryAt`, local time) |
| 504                                      | RAWG doesn't answer within 10 s (`RAWG_TIMEOUT_MS`)                                                                                                | No         | Now                                | The server is having issues. Please try again shortly.                                   |
| Anything else                            | Not a request error (a render bug, for example)                                                                                                    | No         | None                               | An unexpected error occurred.                                                            |

Load more shows its own message ("Couldn’t load more games.", see [0003](0003-load-more-pagination.md#a-next-page-error-is-shown-inline)) but follows the same retry rules.

## Why

- **`Retry-After` wins over the status.** A response with `Retry-After` in seconds gets a `retryAt`, and is never auto-retried: an attempt before then gets the same error back. An HTTP-date or an invalid value counts as no header: the backend only sends seconds.
- **`retryAt` is a time, not a delay** (epoch ms, set when the response arrives). The error stays in the query cache and can be rendered much later; a delay would restart on every render.
- **429: the button waits.** The window ends within a minute. The button stays on screen, disabled and counting down to `retryAt`, so the user knows when it will work. An enabled button would fail again if pressed early.
- **Daily-cap 503: no button.** The cap lasts until UTC midnight, hours away, so a button would be useless all that time. The message gives the reset in the user's local time, since UTC midnight is rarely local midnight. Game queries already cached still load: only a request that needs RAWG fails.
- **Two 503s, told apart by `Retry-After` only.** The backend passes RAWG's status through but not its headers, so a RAWG 503 never has one.
- **504: no auto-retry, but a button.** The backend already waited 10 s. Three auto-retries would keep the skeleton up for 40 s or more and spend up to 4 RAWG calls against the daily cap. The user decides whether to wait again.
- **Network and 5xx: auto-retry, then the button.** These are usually transient. Offline is not an error: TanStack Query pauses the request (see 0002).
- **`ValidationError` and 4xx: neither.** The same request gets the same answer.

## Considered Options

- **One rule for both questions** (`isRetryableError`, the previous design): it auto-retried the daily-cap 503 and offered a button that couldn't work until midnight.
- **On a 429, an enabled button at once, or a message only:** the first fails again if pressed early; the second leaves nothing to press once the window ends.
- **Rules by status alone:** a RAWG 503 and the daily-cap 503 share a status but need opposite handling.
- **A list of retryable 5xx** (500, 502, 503): RAWG's status is passed through, so the set can't be known, and a 5xx outside the list would leave no way to retry.
- **Waiting out `Retry-After` in TanStack's `retryDelay`:** the skeleton would stay up for the whole wait (hours for the daily cap) with no message.
