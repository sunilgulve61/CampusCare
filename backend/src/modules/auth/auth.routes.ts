import { Router } from 'express';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/http.js';
import type { AppConfig } from '../../config/env.js';
import { getAuthContext, type AuthMiddleware } from '../../middleware/auth.js';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import type { AuthService } from './auth.service.js';
import {
  clearSessionCookie,
  extractSessionToken,
  setSessionCookie,
} from './tokens.js';
import {
  parseChangePasswordInput,
  parseLoginInput,
  parseRegisterInput,
  parseUpdateProfileInput,
} from './validation.js';

export interface AuthRouterDeps {
  authService: AuthService;
  authMiddleware: AuthMiddleware;
  config: AppConfig;
}

export function createAuthRouter({
  authService,
  authMiddleware,
  config,
}: AuthRouterDeps): Router {
  const router = Router();

  const authRateLimiter = createRateLimiter({
    maxRequests: config.authRateLimitMax,
    windowMs: config.authRateLimitWindowMinutes * 60 * 1000,
    message: 'Too many authentication attempts. Please wait and try again.',
  });

  router.post(
    '/register',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const input = parseRegisterInput(req.body);
      const result = await authService.register(input, {
        userAgent: req.header('User-Agent') ?? null,
        ipAddress: req.ip || req.socket.remoteAddress || null,
      });

      setSessionCookie(res, config, result.token, result.expiresAt);
      sendSuccess(
        res,
        {
          user: result.user,
          token: result.token,
          expiresAt: result.expiresAt.toISOString(),
        },
        201,
      );
    }),
  );

  router.post(
    '/login',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const input = parseLoginInput(req.body);
      const result = await authService.login(input, {
        userAgent: req.header('User-Agent') ?? null,
        ipAddress: req.ip || req.socket.remoteAddress || null,
      });

      setSessionCookie(res, config, result.token, result.expiresAt);
      sendSuccess(res, {
        user: result.user,
        token: result.token,
        expiresAt: result.expiresAt.toISOString(),
      });
    }),
  );

  router.post('/logout', (req, res) => {
    const token = extractSessionToken(req, config.sessionCookieName);
    authService.logout(token);
    clearSessionCookie(res, config);
    sendSuccess(res, { loggedOut: true });
  });

  router.get('/me', authMiddleware.requireAuth, (_req, res) => {
    const ctx = getAuthContext(res);
    sendSuccess(res, {
      user: ctx.user,
      session: {
        id: ctx.sessionId,
        createdAt: ctx.sessionCreatedAt,
        expiresAt: ctx.sessionExpiresAt,
      },
    });
  });

  router.patch('/me', authMiddleware.requireAuth, (req, res) => {
    const ctx = getAuthContext(res);
    const input = parseUpdateProfileInput(req.body);
    const updatedUser = authService.updateCurrentProfile(ctx.user.id, input);
    sendSuccess(res, { user: updatedUser });
  });

  router.post(
    '/change-password',
    authMiddleware.requireAuth,
    asyncHandler(async (req, res) => {
      const ctx = getAuthContext(res);
      const input = parseChangePasswordInput(req.body);
      const result = await authService.changePassword(ctx.user.id, ctx.sessionId, input);
      sendSuccess(res, {
        passwordUpdated: true,
        revokedSessions: result.revokedSessions,
      });
    }),
  );

  router.get('/sessions', authMiddleware.requireAuth, (_req, res) => {
    const ctx = getAuthContext(res);
    const sessions = authService.listSessions(ctx.user.id, ctx.sessionId);
    sendSuccess(res, { items: sessions });
  });

  router.delete('/sessions/:sessionId', authMiddleware.requireAuth, (req, res) => {
    const ctx = getAuthContext(res);
    const sessionId = String(req.params.sessionId ?? '').trim();
    authService.revokeSession(ctx.user.id, sessionId);
    if (sessionId === ctx.sessionId) {
      clearSessionCookie(res, config);
    }
    sendSuccess(res, { revoked: true, sessionId });
  });

  return router;
}
