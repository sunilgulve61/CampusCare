import { Router } from 'express';
import { asyncHandler } from '../../common/async-handler.js';
import { sendSuccess } from '../../common/http.js';
import { getAuthContext, type AuthMiddleware } from '../../middleware/auth.js';
import {
  parseAdminCreateUserInput,
  parseListUsersQuery,
  parseRoleUpdateInput,
  parseStatusUpdateInput,
} from '../auth/validation.js';
import type { UsersService } from './users.service.js';

export interface UsersRouterDeps {
  usersService: UsersService;
  authMiddleware: AuthMiddleware;
}

export function createUsersRouter({
  usersService,
  authMiddleware,
}: UsersRouterDeps): Router {
  const router = Router();

  router.use(authMiddleware.requireAuth);

  router.get('/', authMiddleware.requireRole('admin'), (req, res) => {
    const params = parseListUsersQuery(req.query as Record<string, unknown>);
    const result = usersService.listUsers(params);
    sendSuccess(res, result);
  });

  router.post(
    '/',
    authMiddleware.requireRole('admin'),
    asyncHandler(async (req, res) => {
      const ctx = getAuthContext(res);
      const input = parseAdminCreateUserInput(req.body);
      const user = await usersService.createUser(input, ctx.user.id);
      sendSuccess(res, { user }, 201);
    }),
  );

  router.get('/:id', (req, res) => {
    const ctx = getAuthContext(res);
    const userId = String(req.params.id ?? '').trim();
    const user = usersService.getUserById(userId, ctx.user);
    sendSuccess(res, { user });
  });

  router.patch('/:id/status', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const userId = String(req.params.id ?? '').trim();
    const { isActive } = parseStatusUpdateInput(req.body);
    const user = usersService.updateUserStatus(userId, isActive, ctx.user.id);
    sendSuccess(res, { user });
  });

  router.patch('/:id/role', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const userId = String(req.params.id ?? '').trim();
    const { role } = parseRoleUpdateInput(req.body);
    const user = usersService.updateUserRole(userId, role, ctx.user.id);
    sendSuccess(res, { user });
  });

  return router;
}
