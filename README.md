# RAWG

A React 19 + TypeScript frontend, scaffolded with Vite and shadcn/ui, backed by an Express proxy that holds the RAWG API key server-side (never shipped to the browser) and caches responses. Deployed as a frontend + backend pair behind an nginx gateway.

## Stack

| Tool                                                  | Version | Purpose                            |
| ----------------------------------------------------- | ------- | ---------------------------------- |
| [Vite](https://vite.dev)                              | 8       | Build tool & dev server            |
| [React](https://react.dev)                            | 19      | UI framework                       |
| [TypeScript](https://www.typescriptlang.org)          | 5.9     | Type safety                        |
| [Tailwind CSS](https://tailwindcss.com)               | 4       | Utility-first styling              |
| [shadcn/ui](https://ui.shadcn.com) / Radix UI         | —       | Component library primitives       |
| [Express](https://expressjs.com)                      | 5       | Backend RAWG API proxy             |
| [tsx](https://tsx.is)                                 | 4       | TypeScript execution (backend dev) |
| [lru-cache](https://github.com/isaacs/node-lru-cache) | 11      | Backend response caching           |
| [TanStack Router](https://tanstack.com/router)        | 1       | File-based client-side routing     |
| [TanStack Query](https://tanstack.com/query)          | 5       | Server-state fetching & caching    |
| [Vitest](https://vitest.dev)                          | 4       | Unit testing                       |
| [Stryker](https://stryker-mutator.io)                 | 10      | Mutation testing                   |
| [MSW](https://mswjs.io)                               | 3       | API mocking in tests               |

**Tooling:** ESLint (strict TypeScript + React rules, import order, named exports only), Prettier (with Tailwind class sorting), lint-staged (pre-commit checks on staged files), pnpm (workspace: `frontend`, `backend`, `packages/shared`).

## Prerequisites

- Node.js 24+ (CI runs 24; see `.github/actions/setup-environment/action.yml`)
- [pnpm](https://pnpm.io) — `npm install -g pnpm` (version pinned via `packageManager` in `package.json`)

## Getting Started

```bash
pnpm install
cp backend/.env.sample backend/.env   # fill in RAWG_API_KEY
pnpm dev
```

Runs three processes natively — `@rawg/shared` in watch mode (`tsc -b --watch`, recompiles on save), frontend on `http://localhost:5173` (proxying `/api` to the backend), backend on `http://localhost:3000`. Edits to `packages/shared/src` are picked up live by both apps with no manual rebuild or restart: the backend's `tsx watch` reacts to the recompiled output automatically, and the frontend's Vite dev server is configured (`optimizeDeps.exclude` + `server.watch`) to always serve `@rawg/shared` fresh from disk instead of a stale pre-bundled cache. See [Docker](#docker-local-smoke-test) below for validating the full gateway → frontend/backend topology used in staging/production.

## Backend environment

The backend reads these from `backend/.env` (`pnpm dev` and the local Docker smoke test) or from the server's environment (staging/production). A missing `RAWG_API_KEY`, or an invalid or blank value, stops the backend at startup with an error naming the variable.

| Variable                     | Default    | Meaning                                                                                                                                                  |
| ---------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RAWG_API_KEY`               | (required) | RAWG API key, kept server-side                                                                                                                           |
| `PORT`                       | `3000`     | Port the backend listens on                                                                                                                              |
| `RATE_LIMIT_PER_IP_PER_MIN`  | `60`       | Requests per client IP per minute; past it, `429` + `Retry-After`                                                                                        |
| `RAWG_DAILY_CALL_CAP`        | `600`      | RAWG calls (cache misses) per UTC day, across all routes; past it, uncached queries get `503` + `Retry-After` until midnight                             |
| `RAWG_DAILY_CALL_CAP_PER_IP` | `100`      | RAWG calls (cache misses) per client IP per UTC day, across all routes; past it, that client's uncached queries get `429` + `Retry-After` until midnight |
| `TRUST_PROXY_HOPS`           | `0`        | Number of proxies in front of the backend, used to find the real client IP for the per-IP limits                                                         |

`RAWG_DAILY_CALL_CAP=600` keeps a 31-day month (18,600 calls) under the RAWG free tier's 20,000 requests per month. The counters live in memory, so a restart resets them.

`TRUST_PROXY_HOPS` must match the setup. Too low and every client shares one bucket, so the whole site gets a single client's limits; too high and a client can pick its own IP with a forged `X-Forwarded-For`:

| Setup              | Path to the backend                | Value                            |
| ------------------ | ---------------------------------- | -------------------------------- |
| `pnpm dev`         | Vite proxy (sends no XFF)          | `0`                              |
| Local Docker       | nginx gateway                      | `1`, set in `docker-compose.yml` |
| Staging/production | Cloudflare → Caddy → nginx gateway | `3`                              |

The staging/production value is set on the VPS, outside this repo. It only works if Caddy lists Cloudflare's IP ranges in `trusted_proxies`: by default Caddy drops the `X-Forwarded-For` it receives, and the backend then sees Cloudflare's address instead of the visitor's, whatever the hop count.

## Routing and URL state

Routes are files in `frontend/src/routes/` (TanStack Router, file-based, one code-split chunk per route); `/` is the games list and any other path shows a 404 page inside the app layout. The Game query (Genre, Platform, Search term, Sort order) lives in the address, so a view can be reloaded, shared, bookmarked and stepped through with Back and Forward:

```
/?genre=action&platform=playstation&search=zelda&sort=-rating
```

- Genres and Platforms appear as slugs; the app sends RAWG their ids.
- The default view is a bare `/`: unset values and the default relevance order are left out.
- Invalid or unknown values (`sort=banana`, `genre=unknown`, tracking parameters) are dropped, and the address is replaced with the cleaned one.

## Contributing

- **Branches:** `dev` is staging, `main` is production (fast-forward only, no merge commits). Create short-lived branches off `dev` using `feat/`, `fix/`, `ci/`, `docs/`, `refactor/`, `perf/`, `test/`, `style/`, or `chore/` prefixes.
- **Workflow:** rebase your branch onto `dev`, open a PR, squash-merge. `dev` → `main` is promoted locally via `git merge --ff-only` — never through a GitHub PR merge.
- **Commits:** Must follow [Conventional Commits](https://www.conventionalcommits.org/) — run `pnpm commit` for an interactive wizard. Allowed types: `feat`, `fix`, `chore`, `ci`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `revert`. Git hooks (`commit-msg` and `pre-push`) enforce locally; `pre-push` re-validates to catch `--no-verify` bypasses.
- **Pre-commit checks:** the `pre-commit` hook formats (auto-fix), lints and typechecks the staged changes only, via [lint-staged](lint-staged.config.js). CI still runs the whole-repo checks.
- **AI agents:** project instructions live in [AGENTS.md](AGENTS.md) (`CLAUDE.md` is a symlink to it). When the hooks run under Claude Code, `pre-push` also blocks pushes to `dev`/`main` and runs the test suite, and Claude Code hooks stop agents from skipping git hooks or merging pull requests, and format and lint-fix each file they edit.
- **Tests:** Vitest; frontend and backend test helpers, MSW mocks and route tests are described in [Testing](docs/testing.md). Run `pnpm run test:coverage` to measure coverage, and `pnpm run test:mutation` for the [mutation score](docs/testing.md#mutation-testing) (slow; not part of `pnpm run check` or CI).
- Details: [Branching Strategy](docs/github-branching-strategy.md) · [Linear History Workflow](docs/github-linear-history-workflow.md)

## CI/CD

### Workflows

```mermaid
flowchart TD
    FEAT["Push to any branch<br/>except dev"]
    PR["Pull request<br/>(base: dev)"]
    DEVPUSH["Push to dev"]
    MAINPUSH["Push to main<br/>(local ff-only merge)"]

    FEAT --> CI
    PR --> CI

    subgraph CI["ci.yml"]
        direction TB
        CQ["code-quality<br/>format:check + shared build + lint"] --> T["test"]
        AA["audit-actions<br/>zizmor"] --> T
        CL["check-licences<br/>license-checker-rseidelsohn"] --> T
        AD["audit-deps<br/>audit-ci"] --> T
        CQ --> B["build<br/>shared → backend → frontend"]
    end

    DEVPUSH --> STAGING

    subgraph STAGING["staging.yml"]
        direction TB
        SSHA["get-short-sha"]
        SCQ["code-quality<br/>(calls ci.yml)"]
        SSHA --> SSTEP["build-and-deploy"]
        SCQ --> SSTEP
        SSTEP --> SSCAN["scan<br/>Trivy (×2 images)"]
        SSCAN --> SPUSH["push rawg:frontend-dev-&lt;sha&gt;<br/>rawg:api-dev-&lt;sha&gt;"]
        SPUSH --> SHOOK["HMAC-signed curl<br/>→ deploy-rawg-staging webhook"]
    end
    SCQ -.-> CI
    SHOOK --> STAGEVPS[("VPS staging containers<br/>pull + up")]

    MAINPUSH --> RELEASE

    subgraph RELEASE["release.yml"]
        direction TB
        RCQ["code-quality<br/>(calls ci.yml)"] --> RREL["release<br/>semantic-release + tag-at-HEAD detection"]
        RREL --> RSTEP["build-and-push<br/>(conditional: released, ×2 images)"]
        RREL --> RSYNC["sync-dev<br/>(conditional: released)"]
        RSTEP --> RSCAN["scan<br/>Trivy (×2 images)"]
        RSCAN --> RPUSH["push rawg:frontend-vX.Y.Z + frontend-latest<br/>rawg:api-vX.Y.Z + api-latest"]
    end
    RCQ -.-> CI
    RSYNC -.-> DEVPUSH
    RPUSH --> MANUAL[["scripts/deploy-prod.sh<br/>(run manually)"]]
    MANUAL --> PRODVPS[("VPS production containers<br/>pull :latest + up")]
```

### Checking audit findings locally

`audit-actions` statically analyzes your workflow files for misconfigurations like script injection or excessive permissions, and blocks `test` on violations — since `staging.yml` and `release.yml` both call `ci.yml`, this also blocks staging deploys and release builds, not just PR merges. Preview zizmor's findings before pushing (requires [`uv`](https://docs.astral.sh/uv/) and the [GitHub CLI](https://cli.github.com/), authenticated via `gh auth login`):

```bash
GH_TOKEN=$(gh auth token) uvx zizmor --config zizmor.yml .
```

Passing a token enables the same "online audit" checks CI runs with; without one, those checks are silently skipped and a local pass could still fail in CI.

`check-licences` validates dependencies against the license allowlist and blocks `test` on violations — since `staging.yml` and `release.yml` both call `ci.yml`, this also blocks staging deploys and release builds. Check locally with:

```bash
./scripts/check-licences.sh
```

See [`docs/check-licences.md`](docs/check-licences.md) for the full license policy, the current exceptions list, and how to add a new one.

`audit-deps` runs [`audit-ci`](https://github.com/IBM/audit-ci) twice and blocks `test` on: high/critical severity vulnerabilities (CVSS ≥ 7.0) in production dependencies, and critical ones anywhere, dev dependencies included — since `staging.yml` and `release.yml` both call `ci.yml`, this also blocks staging deploys and release builds. Check locally with:

```bash
pnpm dlx audit-ci@7.1.0 --config .audit-ci.json
pnpm dlx audit-ci@7.1.0 --config .audit-ci.dev.json
```

See [`docs/audit-deps.md`](docs/audit-deps.md) for the severity gate rationale, the allowlist workflow for known false positives, and how to fix a flagged vulnerability.

The `scan` step in `staging.yml`/`release.yml` runs [Trivy](https://github.com/aquasecurity/trivy) against the built frontend and backend Docker images and blocks the push to Docker Hub on high/critical severity vulnerabilities (CVSS ≥ 7.0). Check a locally-built image with:

```bash
docker build -t rawg-frontend:scan-test -f frontend/Dockerfile --target prod .
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image \
  --db-repository="ghcr.io/aquasecurity/trivy-db:2" \
  --severity HIGH,CRITICAL --scanners vuln rawg-frontend:scan-test

docker build -t rawg-backend:scan-test -f backend/Dockerfile --target prod .
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image \
  --db-repository="ghcr.io/aquasecurity/trivy-db:2" \
  --severity HIGH,CRITICAL --scanners vuln rawg-backend:scan-test
```

See [`docs/audit-docker-images.md`](docs/audit-docker-images.md) for the full allowlist and fix workflow.

### Dependabot

[`.github/dependabot.yml`](.github/dependabot.yml) configures weekly Dependabot scans across `npm`/pnpm, Docker, and GitHub Actions dependencies. `npm`/`docker` are scoped to security-only via `open-pull-requests-limit: 0` + a `security-updates` group (`groups.<name>.applies-to: security-updates` — there is no `security-updates-only` key, it doesn't exist in Dependabot's schema); `github-actions` keeps routine weekly bumps in addition to security grouping. See [`docs/audit-deps.md`](docs/audit-deps.md#dependabot) and [`docs/audit-github-actions.md`](docs/audit-github-actions.md#dependabot) for the full mechanism.

### Deploying to staging (automated)

Push to `dev`:

```bash
git push origin dev
```

`staging.yml` picks it up, runs the `ci.yml` checks, builds + scans + pushes `rawg:frontend-dev-<short-sha>` and `rawg:api-dev-<short-sha>` to Docker Hub, then sends an HMAC-signed request to the `deploy-rawg-staging` webhook — no manual step needed.

> ⚠️ **Outstanding manual step:** the `deploy-rawg-staging` hook, its HMAC secret (`WEBHOOK_SECRET_RAWG_STAGING`), and the `VPS_HOOKS_BASE_URL` repository variable need to be set up — see [`docs/semantic-release-install-guide.md`](docs/semantic-release-install-guide.md#manual-github-configuration-checklist).

### Deploying to production (manual)

1. Promote `dev` → `main` locally via `git merge --ff-only` and push — see [Linear History Workflow](docs/github-linear-history-workflow.md#2-dev--main-local-fast-forward-only) for the exact commands.

   The push to `main` triggers `release.yml`. Its `release` job runs semantic-release, which determines the next version from commits since the last tag and — if warranted — bumps `package.json`, updates `CHANGELOG.md`, tags, and creates a GitHub Release. No manual tag needed. If a release was published, `build-and-push` then pushes `rawg:frontend-vX.Y.Z` + `rawg:frontend-latest` and `rawg:api-vX.Y.Z` + `rawg:api-latest` to Docker Hub, and `sync-dev` rebases `dev` onto `main` — none of this deploys anything.

2. Trigger the actual deploy yourself, from `scripts/`:

   ```bash
   scripts/deploy-prod.sh rawg v1.2.3
   ```

   Requires `WEBHOOK_SECRET_RAWG_PROD` set in `scripts/.env` (gitignored — copy `scripts/.env.sample` and fill it in). The script HMAC-signs the request and pulls both new images on the VPS.

## Docker (local smoke test)

`docker-compose.yml` spins up the same three-container topology used in staging/production — `gateway` (nginx, routes `/` → `frontend`, `/api/*` → `backend`), `frontend` (nginx serving the built SPA), `backend` (compiled Express proxy + cache) — so you can validate the full request path locally before touching the VPS infra. Paths that aren't `/api/*` or an asset file (`.js`, `.css`, images, fonts) fall back to the SPA's `index.html`, so deep links and unknown paths load the app and the router takes over:

```bash
docker compose up --build -d

curl http://localhost:8000/                 # → SPA, 200
curl 'http://localhost:8000/?genre=action'  # → SPA, 200 (deep link)
curl http://localhost:8000/nope             # → SPA, 200 (the app shows its 404 page)
curl http://localhost:8000/api/games        # → JSON, via gateway → backend → RAWG

docker compose down
```

The gateway's host port defaults to `8000`; override with `GATEWAY_PORT`:

```bash
GATEWAY_PORT=9000 docker compose up --build -d
```

The backend reads `backend/.env`, except `TRUST_PROXY_HOPS`: `docker-compose.yml` sets it to `1` (the gateway), so rate-limit buckets are per client as in production (see [Backend environment](#backend-environment)).

Only `gateway` is published to the host — `frontend` and `backend` stay reachable exclusively through it, mirroring how only `gateway` is exposed to the outside on the real VPS deployment (see details about [VPS setup](https://github.com/ddZ6ii/vps-infra/blob/main/docs/vps-setup.md)). See [`docs/audit-docker-images.md`](docs/audit-docker-images.md) for details on both images and their vulnerability scanning.
