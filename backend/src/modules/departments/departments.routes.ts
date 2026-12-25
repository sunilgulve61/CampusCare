import { Router } from 'express';
import { sendSuccess } from '../../common/http.js';
import { getAuthContext, type AuthMiddleware } from '../../middleware/auth.js';
import type { DepartmentsService } from './departments.service.js';
import {
  parseCreateDepartmentInput,
  parseUpdateDepartmentInput,
  parseUpdatePolicyInput,
} from './departments.validation.js';

export interface DepartmentsRouterDeps {
  departmentsService: DepartmentsService;
  authMiddleware: AuthMiddleware;
}

export function createDepartmentsRouter({
  departmentsService,
  authMiddleware,
}: DepartmentsRouterDeps): Router {
  const router = Router();

  router.use(authMiddleware.requireAuth);

  router.get('/', (req, res) => {
    const ctx = getAuthContext(res);
    const includeInactive =
      ctx.user.role === 'admin' && req.query.includeInactive === 'true';
    const items = departmentsService.listDepartments(includeInactive);
    sendSuccess(res, { items });
  });

  router.get('/policy', (_req, res) => {
    const policy = departmentsService.getPolicy();
    sendSuccess(res, { policy });
  });

  router.patch('/policy', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const input = parseUpdatePolicyInput(req.body);
    const policy = departmentsService.updatePolicy(input, ctx.user.id);
    sendSuccess(res, { policy });
  });

  router.get('/:id', (req, res) => {
    const id = String(req.params.id ?? '').trim();
    const department = departmentsService.getDepartmentById(id);
    sendSuccess(res, { department });
  });

  router.get('/:id/roster', (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const items = departmentsService.getDepartmentRoster(id, ctx.user);
    sendSuccess(res, { items });
  });

  router.post('/', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const input = parseCreateDepartmentInput(req.body);
    const department = departmentsService.createDepartment(input, ctx.user.id);
    sendSuccess(res, { department }, 201);
  });

  router.patch('/:id', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const input = parseUpdateDepartmentInput(req.body);
    const department = departmentsService.updateDepartment(id, input, ctx.user.id);
    sendSuccess(res, { department });
  });

  return router;
}
