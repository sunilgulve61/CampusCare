# CampusCare Backend Foundation

## Overview

This directory contains the shared backend foundation for **CampusCare** (Smart College Problem Reporting and Resolution System). It provides:

- Centralized, validated environment configuration
- Express HTTP application factory separated from process startup
- SQLite database connection lifecycle management and SQL migration runner
- Structured, level-configurable application logging
- Centralized error handling and consistent API response envelope
- Request ID tracing, request lifecycle logging, and CORS middleware
- Health and readiness endpoints under `/api/v1/health`
- Automated foundation tests using Node's built-in test runner

Business modules (authentication, users, departments, reports, assignments, status history, comments, file uploads, and analytics) are intentionally deferred for module-by-module implementation.

## Technology Stack

- **Runtime:** Node.js `>=22.5.0` (ESM)
- **Language:** TypeScript (`^7.0.2`, strict mode)
- **HTTP Framework:** Express (`^4.21.2`)
- **Database:** SQLite via Node built-in `node:sqlite` (`DatabaseSync`)
- **Configuration:** `dotenv` (`^17.2.3`) + custom validation in `src/config/env.ts`
- **Dev Execution & Test Runner:** `tsx` (`^4.21.0`) + `node:test` / `node:assert/strict`

## Directory Structure

```text
backend/
  src/
    config/
      env.ts               # Environment loading, normalization, and validation
    common/
      async-handler.ts     # Express 4 async rejection wrapper
      errors.ts            # Reusable HTTP/infrastructure AppError classes
      http.ts              # Consistent success/error response helpers and types
      logger.ts            # Configurable structured logger
    database/
      connection.ts        # DatabaseManager wrapping node:sqlite DatabaseSync
      migrator.ts          # Transactional SQL migrator (schema_migrations table)
      cli.ts               # CLI entrypoint for db:migrate and db:status
    middleware/
      cors.ts              # Environment-configured CORS middleware
      error-handler.ts     # 404 handler and centralized error middleware
      request-logger.ts    # X-Request-Id propagation and HTTP lifecycle logging
    routes/
      index.ts             # Central API router mounted at API_PREFIX
      health.routes.ts     # GET /health and GET /health/ready
    app.ts                 # createApp() factory (importable without listening)
    server.ts              # Process bootstrap, DB init, HTTP listen, graceful shutdown
  tests/
    foundation/
      env.test.ts          # Configuration validation tests
      database.test.ts     # SQLite connection and migrator tests
      app.test.ts          # Health, readiness, error envelope, CORS tests
  .env.example             # Local environment variable template
  package.json
  tsconfig.json            # Type-check configuration (includes tests)
  tsconfig.build.json      # Production build configuration (emits dist/)
```

## Prerequisites

- Node.js `>=22.5.0` (verified on `v26.15.1`)
- npm (verified on `11.21.3`)

No external database server is required for local development or testing because SQLite is provided via Node's built-in `node:sqlite` module.

## Installation

```bash
cd backend
npm install
```

On Windows PowerShell if script execution policy blocks `npm.ps1`, use `npm.cmd` instead of `npm`.

## Configuration

Copy `.env.example` to `.env` for local overrides:

```bash
cp .env.example .env
```

Supported environment variables:

| Variable | Default (`development`) | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `4000` | HTTP server port (`1`–`65535`) |
| `HOST` | `127.0.0.1` | Bind host |
| `API_PREFIX` | `/api/v1` | Base prefix for all API routes |
| `CORS_ORIGIN` | `http://localhost:3000` | Comma-separated origins (or `*`). Required in `production`. |
| `LOG_LEVEL` | `info` (`silent` in `test`) | `debug`, `info`, `warn`, `error`, or `silent` |
| `DATABASE_PATH` | `./data/campuscare.sqlite` (`:memory:` in `test`) | SQLite file path or `:memory:`. Required in `production`. |
| `MIGRATIONS_DIR` | `src/database/migrations` | Optional override for SQL migration directory |

Invalid or missing required settings fail fast at startup with a `ConfigError` listing all issues.

## Running Locally

```bash
# Development server with auto-reload
npm run dev

# Production build and start
npm run build
npm start
```

Available foundation endpoints (with default `API_PREFIX=/api/v1`):

- `GET /api/v1/health` — Liveness probe returning application metadata and database connection status.
- `GET /api/v1/health/ready` — Readiness probe returning `200` when the database responds to `SELECT 1`, or `503` (`DATABASE_UNAVAILABLE`) otherwise.

## Database

The foundation uses SQLite via `node:sqlite` (`DatabaseSync`) with:

- `PRAGMA foreign_keys = ON`
- `PRAGMA busy_timeout = 5000`
- `PRAGMA journal_mode = WAL` (for file-backed databases)
- Automatic parent directory creation for file-backed database paths

No domain/business tables are created during the foundation phase. Only the `schema_migrations` metadata table is created when the migrator runs.

Place future SQL migration files in `src/database/migrations/` using sequential prefixes (for example `001_create_users.sql`). Each file runs inside a transaction and is recorded once in `schema_migrations`.

```bash
npm run db:status    # Show applied and pending migrations
npm run db:migrate   # Apply pending SQL migrations
```

## Testing & Verification Commands

```bash
npm test             # Run foundation tests once
npm run test:watch   # Run foundation tests in watch mode
npm run typecheck    # TypeScript check across src/ and tests/
npm run lint         # Alias for typecheck (consistent with root project)
npm run build        # Compile src/ into dist/
```

## API Conventions

- **Prefix:** All endpoints are mounted under `API_PREFIX` (default `/api/v1`).
- **Success envelope:** `{ "success": true, "data": { ... } }`
- **Error envelope:** `{ "success": false, "error": { "code": "...", "message": "...", "details": ... }, "requestId": "..." }`
- **Request tracing:** Incoming `X-Request-Id` headers are echoed back; otherwise a UUID is generated and attached to responses and logs.

## Future Modules

Add new business modules under `src/modules/<module-name>/`, keeping only the layers each module needs (for example `routes`, `controller`, `service`, `repository`, `schema`, `tests`).

To expose a module:

1. Create its router exporting a factory (receiving shared dependencies such as `database` and `logger`).
2. Import and mount it inside `registerRoutes()` in `src/routes/index.ts`.
3. Add its SQL migrations under `src/database/migrations/` and run `npm run db:migrate`.
4. Add module tests under `tests/` reusing `createApp()` and an isolated `:memory:` database.
