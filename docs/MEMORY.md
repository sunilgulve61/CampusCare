# PROJECT MEMORY

## Current State

- Backend foundation status: Complete and verified
- Current implementation phase: Module 3 (Problem Reports, Assignments, Status History, Comments & Photos) complete and verified
- Selected backend stack: Node.js (`>=22.5.0`, verified on `v26.15.1`), TypeScript (`^7.0.2`), Express (`^4.21.2`), `dotenv` (`^17.2.3`), built-in `node:sqlite` (`DatabaseSync`), `tsx` (`^4.21.0`), built-in `node:test`

## Completed

- Standalone `backend/` package initialized with `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.build.json`, `.env.example`, `.gitignore`, and `README.md`
- Centralized validated environment configuration (`src/config/env.ts`)
- Shared `AppError` hierarchy (`src/common/errors.ts`), API envelope helpers (`src/common/http.ts`), async handler wrapper (`src/common/async-handler.ts`), and structured configurable logger (`src/common/logger.ts`)
- SQLite connection manager (`src/database/connection.ts`), transactional SQL migrator (`src/database/migrator.ts`, metadata table `schema_migrations` only), and CLI (`src/database/cli.ts`)
- Middleware: CORS (`src/middleware/cors.ts`), request ID & HTTP logging (`src/middleware/request-logger.ts`), 404 and centralized error handler (`src/middleware/error-handler.ts`)
- Routing foundation (`src/routes/index.ts`) under `/api/v1` with `GET /api/v1/health` and `GET /api/v1/health/ready`
- Testable app factory (`src/app.ts`) separated from process startup & graceful shutdown (`src/server.ts`)
- Foundation test suite (`tests/foundation/env.test.ts`, `tests/foundation/database.test.ts`, `tests/foundation/app.test.ts`) — 15/15 passing
- **Module 1 (Auth, Sessions & Users):**
  - SQL migration `001_create_auth_users.sql` (`users` & `sessions` tables) and idempotent `npm run db:seed` CLI
  - `src/modules/auth/` (scrypt password hashing, SHA-256 session tokens, HttpOnly cookie + Bearer auth, validation, service, routes)
  - `src/modules/users/` (repository, RBAC-enforced service, admin routes)
  - `src/middleware/auth.ts`, `src/middleware/rate-limit.ts`, `src/middleware/security-headers.ts`
  - Frontend integration: `src/api/client.ts`, Vite `/api` proxy, real auth flows in `CampusCareContext.tsx`, `LoginScreen.tsx`, `UserSettings.tsx`, and session bootstrap loader in `App.tsx`
  - Module 1 integration tests (`tests/modules/auth-users.test.ts`) — 20/20 total backend tests passing
- Verified `npm run typecheck`, `npm run build`, `npm test`, `npm run db:status`, `npm run db:migrate`, live `node dist/server.js` health/readiness/404 responses, and root frontend `npm run lint`

## In Progress

- None (foundation phase complete)

## Important Decisions

- Standalone `backend/` directory; existing React + Vite frontend left untouched (see `docs/DECISIONS.md` D-001)
- Stack matches existing root dependencies (`express ^4.21.2`, `dotenv`, `tsx`, `typescript ^7.0.2`) using ESM + `NodeNext` explicit `.js` relative imports (D-002)
- SQLite via built-in `node:sqlite` (`DatabaseSync`) chosen because no external DB server (PostgreSQL/Docker/MongoDB) is specified or installed; isolated behind `src/database/` (D-003)
- API prefix `/api/v1`, unified `{ success, data }` / `{ success, error, requestId }` JSON envelopes, liveness + readiness health routes (D-004)
- Zero extra dependencies for logging or testing (D-005)

## Important Constraints

- Do not implement business modules until explicitly requested
- Future modules belong under `backend/src/modules/<module-name>/` and mount onto `apiRouter` in `backend/src/routes/index.ts`
- Future database schema migrations belong in `backend/src/database/migrations/*.sql` (no domain tables exist yet)
- Preserve existing frontend expectations in `src/types/campuscare.ts`
- On Windows PowerShell where `npm.ps1` is blocked by execution policy, invoke `npm.cmd`

## Known Issues

- Repository had no pre-existing `/docs/` directory; context was derived from `package.json`, `src/types/campuscare.ts`, `public/assets/aistudio/CampusCare_Simple_PRD_751fe692.pdf`, and `public/assets/aistudio/CampusCare_Architecture_Diagram_50a5e608.pdf`
- Note: `node:sqlite` is built into Node.js (verified on `v26.15.1` with zero warnings)

## Next Actions

- Begin Module 2 (Departments or Problem Reports) when explicitly requested

## Important Files

- `backend/src/config/env.ts` — Environment loading and validation
- `backend/src/app.ts` — Express application factory (`createApp`)
- `backend/src/server.ts` — Startup, DB init, migrations, HTTP listen, graceful shutdown
- `backend/src/database/connection.ts` — SQLite lifecycle and ping/readiness
- `backend/src/database/migrator.ts` — Transactional SQL migrator (`schema_migrations` only)
- `backend/src/routes/index.ts` — Central API route mount point
- `backend/src/routes/health.routes.ts` — `/health` and `/health/ready` handlers
- `backend/src/common/errors.ts` — Reusable `AppError` classes
- `backend/src/common/http.ts` — Response envelope helpers
- `backend/src/common/logger.ts` — Structured logger
- `backend/src/middleware/error-handler.ts` — 404 and centralized error handling
- `backend/README.md` — Setup, configuration, commands, and module conventions
- `docs/DECISIONS.md` — Recorded architectural decisions
- `docs/TODO.md` — Foundation completion and deferred business modules
