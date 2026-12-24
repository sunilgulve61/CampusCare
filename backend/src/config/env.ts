import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const NODE_ENVS = ['development', 'test', 'production'] as const;
export type NodeEnv = (typeof NODE_ENVS)[number];

export const LOG_LEVELS = ['debug', 'info', 'warn', 'error', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface AppConfig {
  readonly nodeEnv: NodeEnv;
  readonly port: number;
  readonly host: string;
  readonly apiPrefix: string;
  readonly corsOrigins: readonly string[];
  readonly logLevel: LogLevel;
  readonly databasePath: string;
  readonly migrationsDir: string;
  readonly serviceName: string;
  readonly sessionCookieName: string;
  readonly sessionTtlHours: number;
  readonly sessionRememberDays: number;
  readonly authRateLimitMax: number;
  readonly authRateLimitWindowMinutes: number;
}

export class ConfigError extends Error {
  public readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Invalid application configuration:\n- ${issues.join('\n- ')}`);
    this.name = 'ConfigError';
    this.issues = issues;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

const BACKEND_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

const DEFAULT_MIGRATIONS_DIR = path.join(BACKEND_ROOT, 'src', 'database', 'migrations');

let dotenvLoaded = false;

function loadDotenvFile(): void {
  if (dotenvLoaded) {
    return;
  }
  dotenv.config({ path: path.join(BACKEND_ROOT, '.env'), quiet: true });
  dotenvLoaded = true;
}

function normalizeApiPrefix(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) {
    return null;
  }
  if (trimmed === '/') {
    return '';
  }
  return trimmed.replace(/\/+$/, '');
}

function parseCorsOrigins(raw: string): string[] | null {
  const origins = raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  if (origins.length === 0) {
    return null;
  }
  return origins;
}

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  name: string,
  max: number,
  issues: string[],
): number {
  if (raw === undefined) {
    return fallback;
  }
  const value = Number(raw.trim());
  if (!Number.isInteger(value) || value < 1 || value > max) {
    issues.push(`${name} must be an integer between 1 and ${max} (received "${raw}")`);
    return fallback;
  }
  return value;
}

export function resolveDatabasePath(rawPath: string, baseDir: string = BACKEND_ROOT): string {
  const trimmed = rawPath.trim();
  if (trimmed === ':memory:') {
    return ':memory:';
  }
  return path.isAbsolute(trimmed) ? trimmed : path.resolve(baseDir, trimmed);
}

/**
 * Loads and validates runtime configuration from the provided environment map.
 * When called without arguments, loads `backend/.env` once before reading `process.env`.
 */
export function loadConfig(env?: NodeJS.ProcessEnv): AppConfig {
  const source = env ?? (loadDotenvFile(), process.env);
  const issues: string[] = [];

  const rawEnv = (source.NODE_ENV ?? 'development').trim();
  if (!(NODE_ENVS as readonly string[]).includes(rawEnv)) {
    issues.push(`NODE_ENV must be one of: ${NODE_ENVS.join(', ')} (received "${rawEnv}")`);
  }
  const nodeEnv = ((NODE_ENVS as readonly string[]).includes(rawEnv)
    ? rawEnv
    : 'development') as NodeEnv;

  const rawPort = (source.PORT ?? '4000').trim();
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    issues.push(`PORT must be an integer between 1 and 65535 (received "${rawPort}")`);
  }

  const host = (source.HOST ?? '127.0.0.1').trim();
  if (host.length === 0) {
    issues.push('HOST must not be empty');
  }

  const rawPrefix = source.API_PREFIX ?? '/api/v1';
  const apiPrefix = normalizeApiPrefix(rawPrefix);
  if (apiPrefix === null) {
    issues.push(`API_PREFIX must start with "/" (received "${rawPrefix}")`);
  }

  const rawCors = source.CORS_ORIGIN;
  let corsOrigins: string[];
  if (rawCors === undefined) {
    if (nodeEnv === 'production') {
      issues.push('CORS_ORIGIN is required when NODE_ENV=production');
      corsOrigins = [];
    } else {
      corsOrigins = ['http://localhost:3000'];
    }
  } else {
    const parsed = parseCorsOrigins(rawCors);
    if (parsed === null) {
      issues.push('CORS_ORIGIN must contain at least one origin (or "*")');
      corsOrigins = [];
    } else {
      corsOrigins = parsed;
    }
  }

  const defaultLogLevel: LogLevel = nodeEnv === 'test' ? 'silent' : 'info';
  const rawLogLevel = (source.LOG_LEVEL ?? defaultLogLevel).trim().toLowerCase();
  if (!(LOG_LEVELS as readonly string[]).includes(rawLogLevel)) {
    issues.push(`LOG_LEVEL must be one of: ${LOG_LEVELS.join(', ')} (received "${rawLogLevel}")`);
  }
  const logLevel = ((LOG_LEVELS as readonly string[]).includes(rawLogLevel)
    ? rawLogLevel
    : defaultLogLevel) as LogLevel;

  const rawDbPath = source.DATABASE_PATH;
  let databasePath: string;
  if (rawDbPath === undefined) {
    if (nodeEnv === 'production') {
      issues.push('DATABASE_PATH is required when NODE_ENV=production');
      databasePath = '';
    } else {
      databasePath =
        nodeEnv === 'test'
          ? ':memory:'
          : resolveDatabasePath('./data/campuscare.sqlite', BACKEND_ROOT);
    }
  } else if (rawDbPath.trim().length === 0) {
    issues.push('DATABASE_PATH must not be empty');
    databasePath = '';
  } else {
    databasePath = resolveDatabasePath(rawDbPath, BACKEND_ROOT);
  }

  const rawMigrationsDir = source.MIGRATIONS_DIR;
  const migrationsDir =
    rawMigrationsDir !== undefined && rawMigrationsDir.trim().length > 0
      ? path.isAbsolute(rawMigrationsDir.trim())
        ? rawMigrationsDir.trim()
        : path.resolve(BACKEND_ROOT, rawMigrationsDir.trim())
      : DEFAULT_MIGRATIONS_DIR;

  const rawCookieName = (source.SESSION_COOKIE_NAME ?? 'cc_session').trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(rawCookieName)) {
    issues.push(
      `SESSION_COOKIE_NAME must contain only letters, numbers, "_" or "-" (received "${rawCookieName}")`,
    );
  }

  const sessionTtlHours = parsePositiveInt(
    source.SESSION_TTL_HOURS,
    24,
    'SESSION_TTL_HOURS',
    24 * 90,
    issues,
  );
  const sessionRememberDays = parsePositiveInt(
    source.SESSION_REMEMBER_DAYS,
    14,
    'SESSION_REMEMBER_DAYS',
    180,
    issues,
  );
  const authRateLimitMax = parsePositiveInt(
    source.AUTH_RATE_LIMIT_MAX,
    10,
    'AUTH_RATE_LIMIT_MAX',
    1000,
    issues,
  );
  const authRateLimitWindowMinutes = parsePositiveInt(
    source.AUTH_RATE_LIMIT_WINDOW_MINUTES,
    15,
    'AUTH_RATE_LIMIT_WINDOW_MINUTES',
    1440,
    issues,
  );

  if (issues.length > 0) {
    throw new ConfigError(issues);
  }

  return Object.freeze({
    nodeEnv,
    port,
    host,
    apiPrefix: apiPrefix ?? '/api/v1',
    corsOrigins: Object.freeze(corsOrigins),
    logLevel,
    databasePath,
    migrationsDir,
    serviceName: 'campuscare-backend',
    sessionCookieName: rawCookieName,
    sessionTtlHours,
    sessionRememberDays,
    authRateLimitMax,
    authRateLimitWindowMinutes,
  });
}

export { BACKEND_ROOT };
