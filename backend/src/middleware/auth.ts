import type { RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../common/errors.js';
import type { AppConfig } from '../config/env.js';
import type { AuthService, AuthenticatedContext } from '../modules/auth/auth.service.js';
import { extractSessionToken } from '../modules/auth/tokens.js';
import type { UserRole } from '../modules/users/users.types.js';

export function getAuthContext(res: Response): AuthenticatedContext {
  const ctx = res.locals.auth as AuthenticatedContext | undefined;
  if (!ctx) {
    throw new UnauthorizedError('Authentication required');
  }
  return ctx;
}

export interface AuthMiddleware {
  requireAuth: RequestHandler;
  requireRole: (...roles: UserRole[]) => RequestHandler;
}

export function createAuthMiddleware(
  authService: AuthService,
  config: AppConfig,
): AuthMiddleware {
  const requireAuth: RequestHandler = (req, res, next) => {
    const token = extractSessionToken(req, config.sessionCookieName);
    if (!token) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    const ctx = authService.authenticateToken(token);
    if (!ctx) {
      next(new UnauthorizedError('Session is invalid or expired', 'INVALID_SESSION'));
      return;
    }

    res.locals.auth = ctx;
    next();
  };

  const requireRole = (...roles: UserRole[]): RequestHandler => {
    const allowed = new Set<UserRole>(roles);
    return (_req, res, next) => {
      const ctx = res.locals.auth as AuthenticatedContext | undefined;
      if (!ctx) {
        next(new UnauthorizedError('Authentication required'));
        return;
      }
      if (!allowed.has(ctx.user.role)) {
        next(new ForbiddenError('You do not have permission to access this resource'));
        return;
      }
      next();
    };
  };

  return { requireAuth, requireRole };
}
