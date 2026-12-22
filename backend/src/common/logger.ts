import type { LogLevel, NodeEnv } from '../config/env.js';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

export type LogMeta = Readonly<Record<string, unknown>>;

export interface Logger {
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
  child(context: LogMeta): Logger;
}

export interface LoggerOptions {
  level: LogLevel;
  nodeEnv: NodeEnv;
  baseContext?: LogMeta;
  sink?: (line: string, level: Exclude<LogLevel, 'silent'>) => void;
}

function serializeError(value: unknown): unknown {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      ...(value.stack ? { stack: value.stack } : {}),
    };
  }
  return value;
}

function normalizeMeta(meta: LogMeta): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    out[key] = serializeError(value);
  }
  return out;
}

function formatLine(
  level: Exclude<LogLevel, 'silent'>,
  message: string,
  meta: Record<string, unknown>,
  nodeEnv: NodeEnv,
): string {
  const timestamp = new Date().toISOString();
  if (nodeEnv === 'production') {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...meta,
    });
  }
  const suffix = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${level.toUpperCase()}] ${message}${suffix}`;
}

export function createLogger(options: LoggerOptions): Logger {
  const minPriority = LEVEL_PRIORITY[options.level];
  const baseContext = options.baseContext ?? {};
  const sink =
    options.sink ??
    ((line: string, level: Exclude<LogLevel, 'silent'>) => {
      if (level === 'error') {
        console.error(line);
      } else if (level === 'warn') {
        console.warn(line);
      } else {
        console.log(line);
      }
    });

  const write = (
    level: Exclude<LogLevel, 'silent'>,
    message: string,
    meta?: LogMeta,
  ): void => {
    if (LEVEL_PRIORITY[level] < minPriority) {
      return;
    }
    const merged = normalizeMeta({ ...baseContext, ...(meta ?? {}) });
    sink(formatLine(level, message, merged, options.nodeEnv), level);
  };

  return {
    debug: (message, meta) => write('debug', message, meta),
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
    child: (context) =>
      createLogger({
        ...options,
        baseContext: { ...baseContext, ...context },
      }),
  };
}
