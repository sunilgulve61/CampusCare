# Changelog

## 0.1.0 — 2026-12-22 (Backend Foundation)
- Created standalone `backend/` package using Node.js, TypeScript, Express 4, `dotenv`, and built-in `node:sqlite`.
- Added validated environment configuration (`src/config/env.ts`) and `backend/.env.example`.
- Added shared `AppError` hierarchy, API response envelope helpers, async handler wrapper, and structured logger.
- Added `DatabaseManager` and transactional SQL migrator (`schema_migrations` metadata table only; no business tables).
- Added CORS, request ID/logging, 404, and centralized error-handling middleware.
- Added central route registration (`src/routes/index.ts`) and health/readiness endpoints (`GET /api/v1/health`, `GET /api/v1/health/ready`).
- Added `createApp()` factory separated from `src/server.ts` startup and graceful shutdown.
- Added foundation tests (`tests/foundation/*.test.ts`) and `backend/README.md`.
- Created initial project context docs (`docs/MEMORY.md`, `docs/DECISIONS.md`, `docs/TODO.md`, `docs/CHANGELOG.md`).
