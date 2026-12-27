# Rate limiting in the backend

Every request the cache can't answer is a RAWG call made with our API key, and RAWG's free tier allows 20,000 a month. Nothing stopped one client from sending enough distinct queries to use that up. The backend now has two limits: a **per-IP limit** on incoming requests, which slows down one abusive client, and a **daily cap** on outgoing RAWG calls, which protects the quota whatever the traffic. Both live in Express and keep their counters in memory. The variables, their defaults and the proxy hop counts are in the [README](../../README.md#backend-environment). What the browser does with these errors is decided in [0004](0004-retry-rules-for-failed-requests.md).

```
request ─► per-IP limit ─► validate ─► cache ─► daily cap ─► RAWG (10 s max)
               │              │          │          │            │
              429            400        200        503          504
```

## Two limits, both in Express

The daily cap has to sit after the cache lookup, since a cached response costs nothing, and only the backend knows whether the cache has the answer. The per-IP limit could run in nginx, but it stays next to the cap: one place to read, configured by env vars, and tested with the rest of the app. The nginx config in this repo is only a reference copy of the one deployed from another repo, so a limit there couldn't be tested here.

The per-IP limit needs the real client address, which Express reads from `X-Forwarded-For` by trusting exactly `TRUST_PROXY_HOPS` proxies. A wrong count breaks the limit without any error: too low and all clients share one bucket, too high and a client can forge its address. The count alone isn't enough: every proxy in the chain must also pass on the addresses it received. In production that means Caddy has to trust Cloudflare (`trusted_proxies`), or it replaces the visitor's address with Cloudflare's.

## 429 for the client, 503 for the cap

- **429** when one client sends too much: that client can fix it by slowing down.
- **503** when the daily cap is spent: the client did nothing wrong, the service has run out of calls for the day. Cached queries are still served.

Both send `Retry-After` in seconds. A 503 passed through from RAWG has none, which is how the frontend tells the two apart.

## The cap counts attempts, per UTC day

A call is counted right before it is sent and never given back, even if it fails or times out: RAWG may have counted it too, so the cap can stop early but never late. Checking and counting happen in one synchronous step, so two concurrent requests can't both take the last call.

600 calls a day is at most 18,600 in a 31-day month, which leaves 1,400 spare.

## Counters are in memory

There is one backend instance, so a shared store would add a service to run for no gain. The cost is that a restart resets both counters. After a restart, the same day can spend up to another 600 calls, so the 1,400 spare calls cover two full resets a month. Deploys are rare and few days reach the cap, so this is accepted.

## A RAWG call is given up after 10 s

The backend then answers 504. The 10 s cover the whole call, up to the end of the body (`AbortSignal.timeout`): axios's own `timeout` restarts on every byte, so a response that trickles in could outlast it. The limit stays under the frontend's 15 s timeout, so the browser receives an error that says what happened instead of giving up first and reporting a network error.

## Consequences

- One client at the per-IP limit (60 a minute) can spend the whole daily cap in 10 minutes, and uncached queries then fail for everyone until UTC midnight. The cap protects the quota, not availability.
- Clients behind the same public address share one per-IP bucket.
- A second backend instance would double both limits. Move the counters to a shared store before scaling out.

## Considered Options

- **nginx `limit_req` for the per-IP limit:** it would stop requests before they reach Node, but it splits the limits across two places and two repos.
- **Only a per-IP limit:** many clients, each under the limit, could still use up the quota.
- **429 for both limits:** it would blame a client that did nothing wrong, and the frontend couldn't tell a wait of seconds from one of hours by status.
- **Redis or a file for the counters:** they would survive a restart, but the spare calls already cover the rare ones.
- **A monthly cap matching RAWG's quota:** a busy day could spend the whole month, and the app would stay down until the next one. A daily cap limits the damage to one day.
