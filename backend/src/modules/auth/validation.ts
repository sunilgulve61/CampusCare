import { ValidationError } from '../../common/errors.js';
import { USER_ROLES, type UserRole } from '../users/users.types.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[0-9+\-()./\s]{0,30}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (password.length > 128) {
    return 'Password must be at most 128 characters long';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number';
  }
  return null;
}

function validateEmail(raw: unknown): { value?: string; error?: string } {
  if (typeof raw !== 'string') {
    return { error: 'Email is required' };
  }
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
    return { error: 'Enter a valid email address' };
  }
  return { value: normalized };
}

function validateName(raw: unknown): { value?: string; error?: string } {
  if (typeof raw !== 'string') {
    return { error: 'Full name is required' };
  }
  const trimmed = raw.trim();
  if (trimmed.length < 2 || trimmed.length > 100) {
    return { error: 'Full name must be between 2 and 100 characters' };
  }
  return { value: trimmed };
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  departmentLabel?: string;
  phone?: string;
}

export function parseRegisterInput(body: unknown): RegisterInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};

  const name = validateName(body.name);
  if (name.error) fields.name = name.error;

  const email = validateEmail(body.email);
  if (email.error) fields.email = email.error;

  let password = '';
  if (typeof body.password !== 'string') {
    fields.password = 'Password is required';
  } else {
    password = body.password;
    const pwError = validatePasswordStrength(password);
    if (pwError) fields.password = pwError;
  }

  let departmentLabel: string | undefined;
  if (body.departmentLabel !== undefined) {
    if (typeof body.departmentLabel !== 'string' || body.departmentLabel.trim().length > 120) {
      fields.departmentLabel = 'Department label must be a string up to 120 characters';
    } else {
      departmentLabel = body.departmentLabel.trim();
    }
  }

  let phone: string | undefined;
  if (body.phone !== undefined) {
    if (typeof body.phone !== 'string' || !PHONE_PATTERN.test(body.phone.trim())) {
      fields.phone = 'Enter a valid phone number';
    } else {
      phone = body.phone.trim();
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid registration details', fields);
  }

  return {
    name: name.value!,
    email: email.value!,
    password,
    ...(departmentLabel !== undefined ? { departmentLabel } : {}),
    ...(phone !== undefined ? { phone } : {}),
  };
}

export interface LoginInput {
  email: string;
  password: string;
  role?: UserRole;
  remember: boolean;
}

export function parseLoginInput(body: unknown): LoginInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};

  const email = validateEmail(body.email);
  if (email.error) fields.email = email.error;

  let password = '';
  if (typeof body.password !== 'string' || body.password.length === 0) {
    fields.password = 'Password is required';
  } else if (body.password.length > 128) {
    fields.password = 'Password is too long';
  } else {
    password = body.password;
  }

  let role: UserRole | undefined;
  if (body.role !== undefined) {
    if (typeof body.role !== 'string' || !(USER_ROLES as readonly string[]).includes(body.role)) {
      fields.role = `Role must be one of: ${USER_ROLES.join(', ')}`;
    } else {
      role = body.role as UserRole;
    }
  }

  let remember = false;
  if (body.remember !== undefined) {
    if (typeof body.remember !== 'boolean') {
      fields.remember = 'remember must be a boolean';
    } else {
      remember = body.remember;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid login credentials format', fields);
  }

  return {
    email: email.value!,
    password,
    ...(role !== undefined ? { role } : {}),
    remember,
  };
}

export interface UpdateProfileInput {
  name?: string;
  phone?: string;
  departmentLabel?: string;
}

export function parseUpdateProfileInput(body: unknown): UpdateProfileInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }

  const allowedKeys = new Set(['name', 'phone', 'departmentLabel']);
  const disallowed = Object.keys(body).filter((key) => !allowedKeys.has(key));
  if (disallowed.length > 0) {
    throw new ValidationError('Disallowed fields in profile update', {
      fields: `Cannot update: ${disallowed.join(', ')}`,
    });
  }

  const fields: Record<string, string> = {};
  const result: UpdateProfileInput = {};

  if (body.name !== undefined) {
    const name = validateName(body.name);
    if (name.error) fields.name = name.error;
    else result.name = name.value!;
  }

  if (body.phone !== undefined) {
    if (typeof body.phone !== 'string' || !PHONE_PATTERN.test(body.phone.trim())) {
      fields.phone = 'Enter a valid phone number';
    } else {
      result.phone = body.phone.trim();
    }
  }

  if (body.departmentLabel !== undefined) {
    if (typeof body.departmentLabel !== 'string' || body.departmentLabel.trim().length > 120) {
      fields.departmentLabel = 'Department label must be a string up to 120 characters';
    } else {
      result.departmentLabel = body.departmentLabel.trim();
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid profile details', fields);
  }

  if (Object.keys(result).length === 0) {
    throw new ValidationError('Provide at least one profile field to update');
  }

  return result;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export function parseChangePasswordInput(body: unknown): ChangePasswordInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};

  let currentPassword = '';
  if (typeof body.currentPassword !== 'string' || body.currentPassword.length === 0) {
    fields.currentPassword = 'Current password is required';
  } else {
    currentPassword = body.currentPassword;
  }

  let newPassword = '';
  if (typeof body.newPassword !== 'string') {
    fields.newPassword = 'New password is required';
  } else {
    newPassword = body.newPassword;
    const pwError = validatePasswordStrength(newPassword);
    if (pwError) fields.newPassword = pwError;
  }

  if (!fields.newPassword && currentPassword === newPassword) {
    fields.newPassword = 'New password must be different from your current password';
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid password update request', fields);
  }

  return { currentPassword, newPassword };
}

export interface AdminCreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  departmentId?: string;
  departmentLabel?: string;
  title?: string;
  phone?: string;
  extension?: string;
}

export function parseAdminCreateUserInput(body: unknown): AdminCreateUserInput {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object');
  }
  const fields: Record<string, string> = {};

  const name = validateName(body.name);
  if (name.error) fields.name = name.error;

  const email = validateEmail(body.email);
  if (email.error) fields.email = email.error;

  let password = '';
  if (typeof body.password !== 'string') {
    fields.password = 'Password is required';
  } else {
    password = body.password;
    const pwError = validatePasswordStrength(password);
    if (pwError) fields.password = pwError;
  }

  let role: UserRole = 'student';
  if (typeof body.role !== 'string' || !(USER_ROLES as readonly string[]).includes(body.role)) {
    fields.role = `Role must be one of: ${USER_ROLES.join(', ')}`;
  } else {
    role = body.role as UserRole;
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid user details', fields);
  }

  const readOptional = (key: string, maxLen: number): string | undefined => {
    const val = body[key];
    if (val === undefined || val === null) return undefined;
    if (typeof val !== 'string' || val.trim().length > maxLen) {
      fields[key] = `${key} must be a string up to ${maxLen} characters`;
      return undefined;
    }
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const departmentId = readOptional('departmentId', 64);
  const departmentLabel = readOptional('departmentLabel', 120);
  const title = readOptional('title', 120);
  const phone = readOptional('phone', 30);
  const extension = readOptional('extension', 20);

  if (phone && !PHONE_PATTERN.test(phone)) {
    fields.phone = 'Enter a valid phone number';
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid user details', fields);
  }

  return {
    name: name.value!,
    email: email.value!,
    password,
    role,
    ...(departmentId !== undefined ? { departmentId } : {}),
    ...(departmentLabel !== undefined ? { departmentLabel } : {}),
    ...(title !== undefined ? { title } : {}),
    ...(phone !== undefined ? { phone } : {}),
    ...(extension !== undefined ? { extension } : {}),
  };
}

export function parseStatusUpdateInput(body: unknown): { isActive: boolean } {
  if (!isPlainObject(body) || typeof body.isActive !== 'boolean') {
    throw new ValidationError('isActive must be a boolean', {
      isActive: 'Provide true or false',
    });
  }
  return { isActive: body.isActive };
}

export function parseRoleUpdateInput(body: unknown): { role: UserRole } {
  if (
    !isPlainObject(body) ||
    typeof body.role !== 'string' ||
    !(USER_ROLES as readonly string[]).includes(body.role)
  ) {
    throw new ValidationError('Invalid role', {
      role: `Role must be one of: ${USER_ROLES.join(', ')}`,
    });
  }
  return { role: body.role as UserRole };
}

export function parseListUsersQuery(query: Record<string, unknown>): {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  limit: number;
  offset: number;
} {
  const fields: Record<string, string> = {};
  let role: UserRole | undefined;
  if (query.role !== undefined && query.role !== '') {
    if (typeof query.role !== 'string' || !(USER_ROLES as readonly string[]).includes(query.role)) {
      fields.role = `Role must be one of: ${USER_ROLES.join(', ')}`;
    } else {
      role = query.role as UserRole;
    }
  }

  let isActive: boolean | undefined;
  if (query.status !== undefined && query.status !== '') {
    if (query.status === 'active') isActive = true;
    else if (query.status === 'inactive') isActive = false;
    else fields.status = 'Status must be "active" or "inactive"';
  }

  let limit = 25;
  if (query.limit !== undefined && query.limit !== '') {
    const parsed = Number(query.limit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      fields.limit = 'Limit must be an integer between 1 and 100';
    } else {
      limit = parsed;
    }
  }

  let offset = 0;
  if (query.offset !== undefined && query.offset !== '') {
    const parsed = Number(query.offset);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10000) {
      fields.offset = 'Offset must be a non-negative integer';
    } else {
      offset = parsed;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new ValidationError('Invalid query parameters', fields);
  }

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : undefined;

  return {
    ...(role !== undefined ? { role } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search ? { search } : {}),
    limit,
    offset,
  };
}
