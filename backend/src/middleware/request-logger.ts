import crypto from 'node:crypto';
import type { RequestHandler, Response } from 'express';
import type { Logger } from '../common/logger.js';

export function getRequestId(res: Response): string | undefined {
  const value = res.locals.requestId;
  return typeof value === 'string' ? value : undefined;
}

export function createRequestLogger(logger: Logger): RequestHandler {
  const httpLogger = logger.child({ component: 'http' });

  return (req, res, next) => {
    const incomingId = req.header('X-Request-Id')?.trim();
    const requestId =
      incomingId && incomingId.length > 0 && incomingId.length <= 128
        ? incomingId
        : crypto.randomUUID();

    res.locals.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const startedAt = performance.now();

    res.on('finish', () => {
      const durationMs = Number((performance.now() - startedAt).toFixed(2));
      const meta = {
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs,
      };
      if (res.statusCode >= 500) {
        httpLogger.error('Request failed', meta);
      } else if (res.statusCode >= 400) {
        httpLogger.warn('Request completed with client error', meta);
      } else {
        httpLogger.info('Request completed', meta);
      }
    });

    next();
  };
}
