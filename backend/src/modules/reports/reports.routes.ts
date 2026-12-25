import { Router } from 'express';
import { sendSuccess } from '../../common/http.js';
import { getAuthContext, type AuthMiddleware } from '../../middleware/auth.js';
import type { ReportCategory } from '../departments/departments.types.js';
import type { ReportsService } from './reports.service.js';
import type { ReportPriority, ReportStatus } from './reports.types.js';
import {
  parseAssignInput,
  parseBulkAssignInput,
  parseBulkCloseInput,
  parseCommentInput,
  parseCreateReportInput,
  parsePhotoUploadInput,
  parseUpdateStatusInput,
} from './reports.validation.js';

export interface ReportsRouterDeps {
  reportsService: ReportsService;
  authMiddleware: AuthMiddleware;
}

export function createReportsRouter({
  reportsService,
  authMiddleware,
}: ReportsRouterDeps): Router {
  const router = Router();

  router.use(authMiddleware.requireAuth);

  router.get('/', (req, res) => {
    const ctx = getAuthContext(res);
    const q = req.query as Record<string, unknown>;
    const items = reportsService.listReports(ctx.user, {
      ...(typeof q.status === 'string' && q.status ? { status: q.status as ReportStatus } : {}),
      ...(typeof q.category === 'string' && q.category
        ? { category: q.category as ReportCategory }
        : {}),
      ...(typeof q.priority === 'string' && q.priority
        ? { priority: q.priority as ReportPriority }
        : {}),
      ...(typeof q.departmentId === 'string' && q.departmentId
        ? { departmentId: q.departmentId }
        : {}),
      ...(typeof q.search === 'string' && q.search ? { search: q.search } : {}),
    });
    sendSuccess(res, { items });
  });

  router.post('/', (req, res) => {
    const ctx = getAuthContext(res);
    const input = parseCreateReportInput(req.body);
    const report = reportsService.createReport(input, ctx.user);
    sendSuccess(res, { report }, 201);
  });

  router.post('/bulk-assign', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const input = parseBulkAssignInput(req.body);
    const items = reportsService.bulkAssign(
      input.reportIds,
      input.departmentId,
      input.staffId,
      ctx.user,
    );
    sendSuccess(res, { items });
  });

  router.post('/bulk-close', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const input = parseBulkCloseInput(req.body);
    const items = reportsService.bulkClose(input.reportIds, ctx.user);
    sendSuccess(res, { items });
  });

  router.get('/:id', (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const report = reportsService.getReportById(id, ctx.user);
    sendSuccess(res, { report });
  });

  router.patch('/:id/assign', authMiddleware.requireRole('admin'), (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const input = parseAssignInput(req.body);
    const report = reportsService.assignReport(
      id,
      input.departmentId,
      input.staffId,
      ctx.user,
    );
    sendSuccess(res, { report });
  });

  router.patch('/:id/status', (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const input = parseUpdateStatusInput(req.body);
    const report = reportsService.updateStatus(
      id,
      input.status,
      input.note,
      input.progress,
      ctx.user,
    );
    sendSuccess(res, { report });
  });

  router.post('/:id/comments', (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const input = parseCommentInput(req.body);
    const report = reportsService.addComment(
      id,
      input.message,
      input.attachmentName,
      ctx.user,
    );
    sendSuccess(res, { report }, 201);
  });

  router.post('/:id/photos', (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const photo = parsePhotoUploadInput(req.body);
    const report = reportsService.addPhoto(id, photo, ctx.user);
    sendSuccess(res, { report }, 201);
  });

  router.delete('/:id/photos/:photoId', (req, res) => {
    const ctx = getAuthContext(res);
    const id = String(req.params.id ?? '').trim();
    const photoId = String(req.params.photoId ?? '').trim();
    reportsService.removePhoto(id, photoId, ctx.user);
    sendSuccess(res, { removed: true, photoId });
  });

  return router;
}
