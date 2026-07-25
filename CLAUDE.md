# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Gestion des Horaires (Collège La Cité) — a scheduling app for academic courses with automatic room/professor conflict detection and RBAC. Monorepo with two independently-run apps:

- **Frontend**: React 18 + TypeScript at the repo root (`src/`), created with `react-scripts` (CRA).
- **Backend**: Node.js + Express + TypeScript in `server/`, using ESM (`"type": "module"`), `pg` for PostgreSQL, JWT auth, and Zod validation.

They run as two separate processes in development (frontend on :3000, backend on :4000) and communicate over `REACT_APP_API_URL` (see `src/config.ts`).

## Commands

### Backend (`server/`)

```bash
cd server
npm run dev              # dev server with --watch (ts-node/esm loader)
npm run build            # tsc build to dist/
npm run migrate          # run SQL migrations (src/migrate.ts) against DATABASE_URL
npm test                 # builds first (pretest), then runs jest --runInBand
npm test -- simplified   # run only the "simplified" test suite (what CI runs)
npm run test:coverage    # jest with coverage (gate is only 5%, see jest.config.cjs — passing this is not a meaningful quality signal)
```

Run a single backend test file directly (skipping the `pretest` build step) with:
```bash
node --experimental-vm-modules ./node_modules/jest/bin/jest.js -c ./jest.config.cjs --runInBand src/routes/__tests__/auth.test.ts
```
Backend tests live under `src/**/__tests__/*.test.ts` and `src/__tests__/integration/*.test.ts`; the latter are full HTTP integration tests (supertest) that hit a real PostgreSQL database — they need `DATABASE_URL`/`.env.test` configured and migrations applied first.

### Frontend (repo root)

```bash
npm start                          # react-scripts dev server on :3000
npm test                           # react-scripts test (watch mode)
npm test -- --watchAll=false       # single run, e.g. for CI
npm run build                      # production build
```

### Full local setup

`install.bat` / `install.ps1` / `install.sh` at the repo root automate: creating the `gestion_horaires` Postgres DB, writing `server/.env` (with a generated `JWT_SECRET`) and the frontend `.env`, `npm install` in both apps, and running migrations + seed users. Default seeded accounts: `admin@collegecite.ca` / `password` (admin) and `prof@collegecite.ca` / `password` (ra).

### CI

`.github/workflows/ci.yml` runs, per push/PR to `main`/`dev`: lint → backend tests against a real `postgres:14` service container (`npm test -- simplified --passWithNoTests`, with migrations run first) → frontend tests → build check for both apps. Treat `npm test -- simplified` in `server/` as the authoritative "does this pass CI" check for backend changes.

**The lint job is a no-op.** Neither `package.json` (root) nor `server/package.json` defines a `lint` or `format` script, so the CI step's `npm run lint --if-present || echo "No lint script found"` always falls through silently. `CONTRIBUTING.md` describes Prettier/ESLint conventions, but no `.prettierrc` or lint config actually exists in the repo — treat those as documented intent, not enforced tooling.

## Architecture

### Backend request flow

`server/src/index.ts` → `main.ts` → `app.ts`. `index.ts` installs process-level `uncaughtException`/`unhandledRejection` handlers and dynamically imports `main.ts` so import-time errors (e.g. invalid env) are caught. `main.ts` pings the DB (`dbPing` in `db.ts`) before calling `app.listen`; the app refuses to boot if PostgreSQL isn't reachable. `env.ts` validates all env vars with Zod at import time and calls `process.exit(1)` on failure — check there first when debugging startup crashes.

Routes are mounted in `app.ts` under `/api/...` (`health`, `auth`, `users`, `courses`, `rooms`, `professors`, `assignments`, `plannings`). Every protected route uses `requireAuth` (JWT bearer, `middleware/auth.ts`) then `requireRole([...])` (`middleware/rbac.ts`). Roles are `admin` and `ra` (Responsable Administratif) — **admin manages users; RA cannot manage users but manages courses/rooms/professors/plannings/assignments**. Role checks happen server-side on every route; never rely on frontend route guards alone.

Business logic that used to live inline in routes has been extracted into `server/src/services/`:
- `conflictService.ts` — overlap detection for professor schedules and room bookings, plus professor-availability checks. The core rule everywhere is interval overlap: `(startA < endB) AND (startB < endA)`.
- `assignmentCompatibilityService.ts` — tokenizes a professor's `specialty` and matches it against a course's code/name/program context; professors/courses with no specialty/context are treated as universally compatible.

When adding new conflict/compatibility logic, extend these services rather than inlining SQL/logic in route handlers — routes should stay thin.

**Known gaps/traps in the current backend code:**
- `env.CORS_ORIGIN` is validated by Zod but never read — `app.ts` hardcodes its own allowed-origins array (localhost:3000/3001/3002/3003/5173) instead. Changing `.env`'s `CORS_ORIGIN` does nothing; edit the array in `app.ts` directly.
- Swagger is wired in code (`swagger.ts`, `SWAGGER_SETUP.md`) but **not mounted** — `app.ts` imports it as a commented-out line (`// import { setupSwagger } ...`). Don't assume `/api-docs` is live even though the README demo mentions it.
- `conflictService_documented.ts` and `middleware/rbac_documented.ts` are stray duplicates of `conflictService.ts`/`rbac.ts` (Doxygen source copies, not imported anywhere) — edit the non-`_documented` originals, not these.

### Data model & invariants (do not weaken these)

Core tables (see `server/migrations/001_init.sql`): `users`, `courses`, `rooms`, `professors`, `professor_availability`, `plannings`, `assignments`. `plannings.status` is one of `PLANNED` / `CANCELLED` / `TO_FIX` at the DB level; `server/src/utils/statusMapping.ts` maps this to/from the API-facing lowercase form (`planned` / `cancelled` / `needs_correction`) — always go through these mapping functions rather than hand-rolling status conversions.

Hard invariants the app must preserve:
- **No double room booking**, **no double professor assignment** for overlapping time slots on the same day.
- **Soft delete only** — see `SOFT_DELETE_RULES.md`. There are no hard `DELETE`s on courses/rooms/professors/users; all "delete" routes are `PATCH .../archive` that set `is_archived = true, archived_at, archived_by`. An archive is refused (409) if the entity is still referenced by a non-cancelled planning/assignment. No `ON DELETE CASCADE` anywhere — FKs use `RESTRICT`.
- **Professor availability**: a planning's time slot must be fully contained within a matching `professor_availability` row for that exact date before an assignment is allowed (see `DISPO_PROFESSEUR_VALIDATION.md`). A professor with zero availability rows defined is treated as available at any time.
- **Calendar is server-driven**: the calendar UI is a straight reflection of `GET /api/plannings` (single endpoint, backend-side filtering by room/professor/date); cancelled plannings are excluded server-side, never filtered client-side. Any mutation (create planning, assign/unassign professor, change status) must be followed by a full refetch rather than local state patching — see `CALENDAR_SYNC_RULES.md`.

### Frontend structure

- `src/pages/` — route-level views (one per route in `App.tsx`); `src/components/` — shared presentational components; `src/contexts/AuthContext.tsx` — auth/session state, paired with `ProtectedRoute.tsx` for role-gated routes (`requiredRole` prop).
- `src/services/*.ts` — one file per resource (`coursesService`, `roomsService`, `professorsService`, `planningsService`, `assignmentsService`, `usersApiService`, `authService`), each wrapping `axios` calls to the backend via `API_BASE_URL` (`src/config.ts`, from `REACT_APP_API_URL`).
- `src/utils/apiMappings.ts` — snake_case (DB/API) ↔ camelCase (frontend) field mapping; use it rather than re-deriving mappings ad hoc.
- `src/uml/` — TypeScript class stubs mirroring UML diagrams (documentation artifacts, not runtime code).

### Generated documentation — do not hand-edit

`docs/` (repo root) and `server/docs/doxygen/` are Doxygen-generated output (HTML/JS/XML), checked into git and regenerated via `Doxyfile`/`server/Doxyfile`. If asked to update API docs, regenerate via Doxygen rather than editing files under these paths directly.

### TypeScript/React conventions (documented in `CONTRIBUTING.md`, not tool-enforced)

- camelCase for variables/functions, PascalCase for components/classes/interfaces/types, SCREAMING_SNAKE_CASE for constants.
- Avoid `any`; keep explicit types on function signatures.
- Functional components with typed props (`React.FC<Props>`), custom hooks for shared stateful logic.
- Conventional Commits (`feat`, `fix`, `docs`, `test`, `refactor`, `style`, `chore`), branch naming `feature/…`, `bugfix/…`, `docs/…`, `hotfix/…`.
