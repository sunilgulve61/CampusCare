import type { ErrorRequestHandler, RequestHandler } from 'express';
import { NotFoundError, isAppError } from '../common/errors.js';
import { sendError } from '../common/http.js';
import type { Logger } from '../common/logger.js';
import type { NodeEnv } from '../config/env.js';
import { getRequestId } from './request-logger.js';

function isMalformedJsonError(err: unknown): err is SyntaxError & { status: number } {
  return (
    err instanceof SyntaxError &&
    typeof err === 'object' &&
    err !== null &&
    'body' in err &&
    'status' in err &&
    (err as { status?: unknown }).status === 400
  );
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
};

export function createErrorHandler(logger: Logger, nodeEnv: NodeEnv): ErrorRequestHandler {
  const errorLogger = logger.child({ component: 'error-handler' });

  return (err: unknown, req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }

    const requestId = getRequestId(res);

    if (isMalformedJsonError(err)) {
      sendError(
        res,
        400,
        {
          code: 'INVALID_JSON',
          message: 'Request body contains malformed JSON',
        },
        requestId,
      );
      return;
    }

    if (isAppError(err)) {
      if (err.statusCode >= 500 || !err.isOperational) {
        errorLogger.error('Operational server error', {
          requestId,
          method: req.method,
          path: req.originalUrl,
          code: err.code,
          statusCode: err.statusCode,
          error: err,
        });
      }
      sendError(
        res,
        err.statusCode,
        {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
        requestId,
      );
      return;
    }

    errorLogger.error('Unhandled application error', {
      requestId,
      method: req.method,
      path: req.originalUrl,
      error: err,
    });

    sendError(
      res,
      500,
      {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
        ...(nodeEnv !== 'production' && err instanceof Error
          ? { details: { message: err.message } }
          : {}),
      },
      requestId,
    );
  };
}
