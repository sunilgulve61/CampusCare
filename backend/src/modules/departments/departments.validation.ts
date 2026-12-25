import { ValidationError } from '../../common/errors.js';
import { REPORT_CATEGORIES, type ReportCategory } from './departments.types.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCategories(raw: unknown): { value?: ReportCategory[]; error?: string } {
  if (raw === undefined) {
    return { value: [] };
  }
  if (!Array.isArray(raw)) {
    return { error: 'categories must be an array' };
  }
  const invalid = raw.filter(
    (item) => typeof item !== 'string' || !(REPORT_CATEGORIES as readonly string[]).includes(item),
  );
  if (invalid.length > 0) {
    return { error: `categories must be valid values from: ${REPORT_CATEGORIES.join(', ')}` };
  }
  return { value: Array.from(new Set(raw as ReportCategory[])) };
}

export interface CreateDepartmentInput {
  name: string;
  shortName: string;
  leadName: string;
  extension: string;
  dispatchEmail: string;
  staffCount: number;
  workloadThreshold: number;
  categories: ReportCategory[];
}

export function parseCreateDepartmentInput(body: unknown): CreateDepartmentInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2 || name.length > 100) {
    fields.name = 'Department name must be between 2 and 100 characters';
  }

  const rawShort = typeof body.shortName === 'string' ? body.shortName.trim() : '';
  const shortName = rawShort || name.split(/\s+/)[0] || name;
  if (shortName.length > 40) {
    fields.shortName = 'Short name must be at most 40 characters';
  }

  const leadName = typeof body.leadName === 'string' ? body.leadName.trim() : '';
  if (leadName.length < 2 || leadName.length > 100) {
    fields.leadName = 'Department lead name must be between 2 and 100 characters';
  }

  const extension = typeof body.extension === 'string' ? body.extension.trim() : '';
  if (extension.length > 20) {
    fields.extension = 'Extension must be at most 20 characters';
  }

  const dispatchEmail = typeof body.dispatchEmail === 'string' ? body.dispatchEmail.trim().toLowerCase() : '';
  if (!EMAIL_PATTERN.test(dispatchEmail)) {
    fields.dispatchEmail = 'Enter a valid dispatch email address';
  }

  const staffCount = body.staffCount === undefined ? 1 : Number(body.staffCount);
  if (!Number.isInteger(staffCount) || staffCount < 1 || staffCount > 500) {
    fields.staffCount = 'staffCount must be an integer between 1 and 500';
  }

  const workloadThreshold = body.workloadThreshold === undefined ? 12 : Number(body.workloadThreshold);
  if (!Number.isInteger(workloadThreshold) || workloadThreshold < 1 || workloadThreshold > 100) {
    fields.workloadThreshold = 'workloadThreshold must be an integer between 1 and 100';
  }

  const categories = parseCategories(body.categories);
  if (categories.error) {
    fields.categories = categories.error;
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid department details', fields);
  }

  return {
    name,
    shortName,
    leadName,
    extension,
    dispatchEmail,
    staffCount,
    workloadThreshold,
    categories: categories.value ?? [],
  };
}

export interface UpdateDepartmentInput {
  name?: string;
  shortName?: string;
  leadName?: string;
  extension?: string;
  dispatchEmail?: string;
  staffCount?: number;
  workloadThreshold?: number;
  categories?: ReportCategory[];
  isActive?: boolean;
}

export function parseUpdateDepartmentInput(body: unknown): UpdateDepartmentInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};
  const result: UpdateDepartmentInput = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 100) {
      fields.name = 'Department name must be between 2 and 100 characters';
    } else {
      result.name = body.name.trim();
    }
  }

  if (body.shortName !== undefined) {
    if (typeof body.shortName !== 'string' || body.shortName.trim().length === 0 || body.shortName.trim().length > 40) {
      fields.shortName = 'Short name must be between 1 and 40 characters';
    } else {
      result.shortName = body.shortName.trim();
    }
  }

  if (body.leadName !== undefined) {
    if (typeof body.leadName !== 'string' || body.leadName.trim().length < 2 || body.leadName.trim().length > 100) {
      fields.leadName = 'Department lead name must be between 2 and 100 characters';
    } else {
      result.leadName = body.leadName.trim();
    }
  }

  if (body.extension !== undefined) {
    if (typeof body.extension !== 'string' || body.extension.trim().length > 20) {
      fields.extension = 'Extension must be at most 20 characters';
    } else {
      result.extension = body.extension.trim();
    }
  }

  if (body.dispatchEmail !== undefined) {
    if (typeof body.dispatchEmail !== 'string' || !EMAIL_PATTERN.test(body.dispatchEmail.trim().toLowerCase())) {
      fields.dispatchEmail = 'Enter a valid dispatch email address';
    } else {
      result.dispatchEmail = body.dispatchEmail.trim().toLowerCase();
    }
  }

  if (body.staffCount !== undefined) {
    const val = Number(body.staffCount);
    if (!Number.isInteger(val) || val < 1 || val > 500) {
      fields.staffCount = 'staffCount must be an integer between 1 and 500';
    } else {
      result.staffCount = val;
    }
  }

  if (body.workloadThreshold !== undefined) {
    const val = Number(body.workloadThreshold);
    if (!Number.isInteger(val) || val < 1 || val > 100) {
      fields.workloadThreshold = 'workloadThreshold must be an integer between 1 and 100';
    } else {
      result.workloadThreshold = val;
    }
  }

  if (body.categories !== undefined) {
    const categories = parseCategories(body.categories);
    if (categories.error) {
      fields.categories = categories.error;
    } else {
      result.categories = categories.value ?? [];
    }
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      fields.isActive = 'isActive must be a boolean';
    } else {
      result.isActive = body.isActive;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid department update', fields);
  }

  if (Object.keys(result).length === 0) {
    throw new ValidationError('Provide at least one department field to update');
  }

  return result;
}

export interface UpdatePolicyInput {
  defaultTicketCeiling: number;
  autoEscalationRule: string;
}

export function parseUpdatePolicyInput(body: unknown): UpdatePolicyInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};

  const defaultTicketCeiling = Number(body.defaultTicketCeiling);
  if (
    !Number.isInteger(defaultTicketCeiling) ||
    defaultTicketCeiling < 1 ||
    defaultTicketCeiling > 100
  ) {
    fields.defaultTicketCeiling = 'defaultTicketCeiling must be an integer between 1 and 100';
  }

  const autoEscalationRule =
    typeof body.autoEscalationRule === 'string' ? body.autoEscalationRule.trim() : '';
  if (autoEscalationRule.length < 3 || autoEscalationRule.length > 200) {
    fields.autoEscalationRule = 'autoEscalationRule must be between 3 and 200 characters';
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid workload policy', fields);
  }

  return { defaultTicketCeiling, autoEscalationRule };
}
