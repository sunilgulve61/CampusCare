import { ValidationError } from '../../common/errors.js';
import { REPORT_CATEGORIES, type ReportCategory } from '../departments/departments.types.js';
import {
  PHOTO_STAGES,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  type PhotoStage,
  type ReportPriority,
  type ReportStatus,
} from './reports.types.js';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface PhotoInput {
  id?: string;
  name: string;
  dataUrl: string;
  stage: PhotoStage;
}

function parsePhotoItem(raw: unknown, index: number): { value?: PhotoInput; error?: string } {
  if (!isPlainObject(raw)) {
    return { error: `Photo at index ${index} must be an object` };
  }
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const dataUrl = typeof raw.dataUrl === 'string' ? raw.dataUrl.trim() : '';
  const stageRaw = raw.stage === undefined ? 'report' : raw.stage;
  if (!name || name.length > 200) {
    return { error: 'Photo name is required (max 200 chars)' };
  }
  if (!dataUrl || dataUrl.length > 5_000_000) {
    return { error: 'Photo dataUrl is required' };
  }
  if (typeof stageRaw !== 'string' || !(PHOTO_STAGES as readonly string[]).includes(stageRaw)) {
    return { error: `Photo stage must be one of: ${PHOTO_STAGES.join(', ')}` };
  }
  return {
    value: {
      ...(typeof raw.id === 'string' && raw.id.trim() ? { id: raw.id.trim() } : {}),
      name,
      dataUrl,
      stage: stageRaw as PhotoStage,
    },
  };
}

export interface CreateReportInput {
  title: string;
  category: ReportCategory;
  priority: ReportPriority;
  description: string;
  location: string;
  buildingZone: string;
  photos: PhotoInput[];
}

export function parseCreateReportInput(body: unknown): CreateReportInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (title.length < 3 || title.length > 160) {
    fields.title = 'Title must be between 3 and 160 characters';
  }

  const category = typeof body.category === 'string' ? body.category : '';
  if (!(REPORT_CATEGORIES as readonly string[]).includes(category)) {
    fields.category = `Category must be one of: ${REPORT_CATEGORIES.join(', ')}`;
  }

  const priority = typeof body.priority === 'string' ? body.priority : 'Medium';
  if (!(REPORT_PRIORITIES as readonly string[]).includes(priority)) {
    fields.priority = `Priority must be one of: ${REPORT_PRIORITIES.join(', ')}`;
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (description.length < 5 || description.length > 3000) {
    fields.description = 'Description must be between 5 and 3000 characters';
  }

  const location = typeof body.location === 'string' ? body.location.trim() : '';
  if (location.length < 2 || location.length > 200) {
    fields.location = 'Location must be between 2 and 200 characters';
  }

  const buildingZone =
    typeof body.buildingZone === 'string' && body.buildingZone.trim()
      ? body.buildingZone.trim()
      : 'Main Campus';
  if (buildingZone.length > 100) {
    fields.buildingZone = 'Building zone must be at most 100 characters';
  }

  const photos: PhotoInput[] = [];
  if (body.photos !== undefined) {
    if (!Array.isArray(body.photos)) {
      fields.photos = 'photos must be an array';
    } else if (body.photos.length > 5) {
      fields.photos = 'Maximum 5 photos allowed per report';
    } else {
      for (let i = 0; i < body.photos.length; i += 1) {
        const parsed = parsePhotoItem(body.photos[i], i);
        if (parsed.error) {
          fields.photos = parsed.error;
          break;
        }
        if (parsed.value) photos.push(parsed.value);
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid report details', fields);
  }

  return {
    title,
    category: category as ReportCategory,
    priority: priority as ReportPriority,
    description,
    location,
    buildingZone,
    photos,
  };
}

export function parseAssignInput(body: unknown): { departmentId: string; staffId?: string } {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const departmentId = typeof body.departmentId === 'string' ? body.departmentId.trim() : '';
  if (!departmentId) {
    throw new ValidationError('departmentId is required', { departmentId: 'Required' });
  }
  const staffId =
    typeof body.staffId === 'string' && body.staffId.trim() ? body.staffId.trim() : undefined;
  return { departmentId, ...(staffId ? { staffId } : {}) };
}

export function parseBulkAssignInput(body: unknown): {
  reportIds: string[];
  departmentId: string;
  staffId?: string;
} {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const reportIds = Array.isArray(body.reportIds)
    ? Array.from(new Set(body.reportIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)))
    : [];
  if (reportIds.length === 0) {
    throw new ValidationError('Select at least one report to assign', { reportIds: 'Required' });
  }
  const { departmentId, staffId } = parseAssignInput(body);
  return { reportIds, departmentId, ...(staffId ? { staffId } : {}) };
}

export function parseBulkCloseInput(body: unknown): { reportIds: string[] } {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const reportIds = Array.isArray(body.reportIds)
    ? Array.from(new Set(body.reportIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)))
    : [];
  if (reportIds.length === 0) {
    throw new ValidationError('Select at least one report to close', { reportIds: 'Required' });
  }
  return { reportIds };
}

export function parseUpdateStatusInput(body: unknown): {
  status: ReportStatus;
  note: string;
  progress?: number;
} {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};
  const status = typeof body.status === 'string' ? body.status : '';
  if (!(REPORT_STATUSES as readonly string[]).includes(status)) {
    fields.status = `Status must be one of: ${REPORT_STATUSES.join(', ')}`;
  }

  const note = typeof body.note === 'string' ? body.note.trim() : '';
  if (note.length > 1000) {
    fields.note = 'Note must be at most 1000 characters';
  }

  let progress: number | undefined;
  if (body.progress !== undefined) {
    const val = Number(body.progress);
    if (!Number.isInteger(val) || val < 0 || val > 100) {
      fields.progress = 'Progress must be an integer between 0 and 100';
    } else {
      progress = val;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid status update', fields);
  }

  return {
    status: status as ReportStatus,
    note,
    ...(progress !== undefined ? { progress } : {}),
  };
}

export function parseCommentInput(body: unknown): {
  message: string;
  attachmentName?: string;
} {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (message.length < 1 || message.length > 2000) {
    throw new ValidationError('Comment message must be between 1 and 2000 characters', {
      message: 'Required (max 2000 chars)',
    });
  }
  const attachmentName =
    typeof body.attachmentName === 'string' && body.attachmentName.trim()
      ? body.attachmentName.trim().slice(0, 200)
      : undefined;
  return { message, ...(attachmentName ? { attachmentName } : {}) };
}

export function parsePhotoUploadInput(body: unknown): PhotoInput {
  const parsed = parsePhotoItem(body, 0);
  if (parsed.error || !parsed.value) {
    throw new ValidationError(parsed.error ?? 'Invalid photo payload');
  }
  return parsed.value;
}
