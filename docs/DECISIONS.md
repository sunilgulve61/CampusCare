# Architectural & Foundation Decisions

## D-001: Standalone Backend Directory (`backend/`)
- **Status:** Accepted (2026-12-22)
- **Context:** The repository had a React + Vite frontend at root (`src/`) and no existing `backend/` directory or `/docs/` context folder. Only the PRD PDF (`public/assets/aistudio/CampusCare_Simple_PRD_751fe692.pdf`) and architecture diagram PDF (`public/assets/aistudio/CampusCare_Architecture_Diagram_50a5e608.pdf`) existed.
- **Decision:** Create a standalone `backend/` package with its own `package.json`, `package-lock.json`, `tsconfig.json`, and `README.md`, leaving the existing frontend untouched (except excluding `backend` from root `tsconfig.json` if needed for root `tsc --noEmit`).

## D-002: Backend Stack — Node.js + TypeScript + Express 4
- **Status:** Accepted (2026-12-22)
- **Context:** Root `package.json` already depends on `express ^4.21.2`, `dotenv ^17.2.3`, `tsx ^4.21.0`, `typescript ^7.0.2`, `@types/express ^4.17.21`, and `@types/node ^22.14.0`.
- **Decision:** Use the exact same stack for the backend foundation in ESM mode (`"type": "module"`) with explicit `.js` relative imports for `NodeNext` resolution compatibility across `tsx`, `tsc`, and `node dist/server.js`.

## D-003: Database — SQLite via Built-in `node:sqlite` (`DatabaseSync`)
- **Status:** Accepted (2026-12-22)
- **Context:** The PRD and architecture diagram specify relational entities (`Users`, `Departments`, `Reports`, `Assignments`, `Status History`) without mandating a specific DB server. Local environment has Node.js `v26.15.1` and no PostgreSQL, Docker, or MongoDB installed.
- **Decision:** Use Node's built-in `node:sqlite` (`DatabaseSync`) behind a centralized `DatabaseManager` and transactional SQL migrator (`schema_migrations` table only).
- **Trade-offs:** Zero external service setup, full relational FK/transaction support, instant `:memory:` test isolation. If multi-instance production deployment later requires PostgreSQL, swap only `src/database/` and SQL dialect migrations.

## D-004: API Prefix, Envelope, and Health Endpoints
- **Status:** Accepted (2026-12-22)
- **Decision:**
  - Prefix all API routes with `API_PREFIX` (default `/api/v1`).
  - Use a consistent JSON envelope: `{ success: true, data }` and `{ success: false, error: { code, message, details? }, requestId? }`.
  - Provide `GET /api/v1/health` (liveness + DB status) and `GET /api/v1/health/ready` (DB readiness returning `200` or `503`).

## D-005: Zero-Dependency Testing and Logging
- **Status:** Accepted (2026-12-22)
- **Decision:** Use Node's built-in `node:test` + `node:assert/strict` executed via `tsx --test` and a small configurable logger in `src/common/logger.ts` instead of adding extra test/logging packages.
