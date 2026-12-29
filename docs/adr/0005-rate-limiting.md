# Rate limiting in the backend

Every request the cache can't answer is a RAWG call made with our API key, and RAWG's free tier allows 20,000 a month. Nothing stopped one client from sending enough distinct queries to use that up. The backend now has three limits: a **per-IP limit** on incoming requests, which slows down one abusive client; a **daily per-IP limit** on outgoing RAWG calls, which stops one client from using up everyone's share; and a **daily cap** on all outgoing RAWG calls, which protects the quota whatever the traffic. All live in Express and keep their counters in memory. The variables, their defaults and the proxy hop counts are in the [README](../../README.md#backend-environment). What the browser does with these errors is decided in [0004](0004-retry-rules-for-failed-requests.md).

```
request ─► per-IP limit ─► validate ─► cache ─► daily per-IP limit ─► daily cap ─► RAWG (10 s max)
               │              │          │              │                 │            │
              429            400        200            429               503          504
```

## All limits in Express

The daily limits have to sit after the cache lookup, since a cached response costs nothing, and only the backend knows whether the cache has the answer. The per-minute limit could run in nginx, but it stays next to the others: one place to read, configured by env vars, and tested with the rest of the app. The nginx config in this repo is only a reference copy of the one deployed from another repo, so a limit there couldn't be tested here.

The per-IP limits need the real client address, which Express reads from `X-Forwarded-For` by trusting exactly `TRUST_PROXY_HOPS` proxies. A wrong count breaks the limit without any error: too low and all clients share one bucket, too high and a client can forge its address. The count alone isn't enough: every proxy in the chain must also pass on the addresses it received. In production that means Caddy has to trust Cloudflare (`trusted_proxies`), or it replaces the visitor's address with Cloudflare's.

## 429 for the client, 503 for the cap

- **429** when one client sends too much, in a minute or in a day: the client caused it.
- **503** when the daily cap is spent: the client did nothing wrong, the service has run out of calls for the day. Cached queries are still served.

All send `Retry-After` in seconds. A 503 passed through from RAWG has none, which is how the frontend tells the two apart.

## The cap counts attempts, per UTC day

A call is counted right before it is sent and never given back, even if it fails or times out: RAWG may have counted it too, so the cap can stop early but never late. Checking and counting happen in one synchronous step, so two concurrent requests can't both take the last call.

600 calls a day is at most 18,600 in a 31-day month, which leaves 1,400 spare.

## The daily per-IP limit

Without it, one client at the per-minute limit could spend the whole daily cap in 10 minutes. At 100 calls a day, spending the 600 takes at least 6 addresses. It can't be much lower: each uncached filter change, Page loaded by scrolling or pause while typing costs a call, and people behind one public address share the limit. Scrolling spends calls faster than clicking a button would, so the next Page is requested only shortly before the end of the list (see [0003](0003-infinite-scroll-pagination.md)).

- It is checked before the cap, in the same synchronous step (`createDailyQuota`). A refused call counts against neither limit.
- Both per-IP limits identify a client the same way (`ipKeyGenerator` from `express-rate-limit`): by address in IPv4, by /56 subnet in IPv6, where one client can own many addresses.
- Only allowed calls are recorded, and the counts are cleared at UTC midnight, so there are never more entries than the daily cap.

## Counters are in memory

There is one backend instance, so a shared store would add a service to run for no gain. The cost is that a restart resets all counters. After a restart, the same day can spend up to another 600 calls, so the 1,400 spare calls cover two full resets a month. Deploys are rare and few days reach the cap, so this is accepted.

## A RAWG call is given up after 10 s

The backend then answers 504. The 10 s cover the whole call, up to the end of the body (`AbortSignal.timeout`): axios's own `timeout` restarts on every byte, so a response that trickles in could outlast it. The limit stays under the frontend's 15 s timeout, so the browser receives an error that says what happened instead of giving up first and reporting a network error.

## Consequences

- A client that switches between 6 or more addresses can still spend the whole daily cap, and uncached queries then fail for everyone until UTC midnight. The cap protects the quota, not availability.
- Clients behind the same public address share both per-IP limits.
- A second backend instance would double every limit. Move the counters to a shared store before scaling out.

## Considered Options

- **nginx `limit_req` for the per-IP limit:** it would stop requests before they reach Node, but it splits the limits across two places and two repos.
- **Only per-IP limits:** many clients, each under the limit, could still use up the quota.
- **429 for the daily cap too:** it would blame a client that did nothing wrong.
- **503 for the daily per-IP limit:** the frontend would need no change, but the client did cause this one.
- **Redis or a file for the counters:** they would survive a restart, but the spare calls already cover the rare ones.
- **A monthly cap matching RAWG's quota:** a busy day could spend the whole month, and the app would stay down until the next one. A daily cap limits the damage to one day.
