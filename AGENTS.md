# RAWG

pnpm monorepo: React 19 + Vite frontend, Express 5 backend proxy (holds `RAWG_API_KEY` server-side, LRU response cache), and `@rawg/shared` (types/schemas used by both apps).

## Commands (run from root)

| Task                                         | Command                                  |
| -------------------------------------------- | ---------------------------------------- |
| Dev: shared watch + FE :5173 + BE :3000      | `pnpm dev`                               |
| Full check (format, lint, typecheck, tests)  | `pnpm run check`                         |
| Format / lint                                | `pnpm format` · `pnpm lint`              |
| Typecheck                                    | `pnpm typecheck`                         |
| Tests: all / one package                     | `pnpm test` · `pnpm --filter <pkg> test` |
| Build shared (needed before tests/typecheck) | `pnpm --filter @rawg/shared run build`   |

Packages: `frontend`, `backend`, `@rawg/shared`.

## Structure

- `frontend/src/app/`: root app and layout
- `frontend/src/features/<name>/`: `games`, `genres`, `platforms`, `search`, `sorting`. Each has `components/ hooks/ services/ types/ utilities/` and an `index.ts` barrel
- `frontend/src/shared/`: cross-feature `components/` (shadcn in `components/ui/`), `hooks/`, `providers/`, `contexts/`, `schemas/`, `services/`, `utilities/`
- `frontend/src/tests/`: test setup and helpers (`render-with-provider`, fixtures)
- `frontend/src/tests/msw/`: MSW API mocks. `handlers.ts` holds the API paths (built from `shared/services/api-endpoints.ts`), a `paginated()` resolver and the default fixture-based handlers (no Vitest, Node or alias imports, so other runners can reuse them); `server.ts` is the Node server started in the test setup. Override a handler per test with `server.use(http.get(API_PATHS.games, paginated([...])))`; an unhandled request fails the test. After each test the setup resets overrides and removes every `server.events` listener, so register listeners per test, never once for a whole file
- `backend/src/`: `index.ts` (Express app), `routes/` (one file per RAWG resource), `middlewares/`, `lib/`, `utilities/`
- `packages/shared/src/`: shared code, built to `dist/`
- `docs/`: CI/CD, branching, audits, release. Read only when the task is about them. `docs/agents/`: config for agent skills (issue tracker, triage labels, domain docs)

## Conventions

- The frontend never calls RAWG directly: `/api/*` goes through the Vite proxy (nginx gateway in prod) to the backend.
- Frontend import alias `@/` maps to `frontend/src`. Import another feature through its `index.ts`; inside a feature, import its own folders through their barrels (`@/features/games/hooks`), not the feature's `index.ts`.
- Backend is ESM: relative imports end in `.js`.
- Add shadcn/ui components with the shadcn CLI; don't hand-write them.
- Tests sit next to the code as `*.test.ts(x)` (Vitest; jsdom for the frontend).
- Named exports; default exports only where a tool requires one (config files). A file with one export declares it inline (`export function Foo`, `export const Foo = memo(...)`); a file with several ends with a single `export { a, b }` list.
- Imports form four groups separated by blank lines, in this order: external packages, workspace packages (`@rawg/*`), alias (`@/`), relative (`./`, `../`). Within each group, sort by module path, and sort names inside braces, alphabetically.

## Dependencies

- pnpm only. Strict, non-hoisted `node_modules`; install scripts are disabled (`ignore-scripts`).
- `minimumReleaseAge` is 3 days: versions newer than that will not install. Don't work around it.
- The Vitest version comes from the workspace `catalog:` in `pnpm-workspace.yaml`.

## Git

- `dev` is staging, `main` is production. Branch off `dev` with a prefix: `feat/ fix/ chore/ ci/ docs/ refactor/ perf/ test/ style/ build/`.
- Conventional Commits (commitlint enforces them). PRs target `dev` and are squash-merged.
- Never push to `dev` or `main`. Never bypass git hooks (`--no-verify`).
- Never merge pull requests (`gh pr merge`, the merge API): open the PR and leave the merge to a human. A `PreToolUse` hook blocks it.
- Pre-commit (everyone) formats, lints and typechecks staged changes via `lint-staged.config.js`. Pre-push (agents only) runs the test suite. Fix failures; don't skip them.

## Docs

- Changes to workflows (CI, git hooks, scripts, agent/Claude config) or folder structure must update the related docs in the same change: `README.md`, `docs/*.md`, and the Structure section above.
- Never add Claude attribution: no `Co-Authored-By: Claude` trailer in commits, no "Generated with Claude Code" line in PR descriptions.

## Agent skills

### Issue tracker

GitHub Issues on `ddZ6ii/rawg` via `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.
