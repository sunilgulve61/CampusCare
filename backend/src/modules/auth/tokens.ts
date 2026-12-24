import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import type { AppConfig } from '../../config/env.js';

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function parseCookieHeader(headerValue: string | undefined): Record<string, string> {
  if (!headerValue) {
    return {};
  }
  const cookies: Record<string, string> = {};
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) {
      continue;
    }
    const name = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (name.length > 0) {
      try {
        cookies[name] = decodeURIComponent(rawVal);
      } catch {
        cookies[name] = rawVal;
      }
    }
  }
  return cookies;
}

/**
 * Extracts a raw session token from either `Authorization: Bearer <token>`
 * or the configured HttpOnly session cookie.
 */
export function extractSessionToken(req: Request, cookieName: string): string | null {
  const authHeader = req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length > 0) {
      return token;
    }
  }

  const cookies = parseCookieHeader(req.header('Cookie'));
  const cookieToken = cookies[cookieName];
  return cookieToken && cookieToken.length > 0 ? cookieToken : null;
}

export function setSessionCookie(
  res: Response,
  config: AppConfig,
  rawToken: string,
  expiresAt: Date,
): void {
  const maxAgeSeconds = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  res.cookie(config.sessionCookieName, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    path: '/',
    expires: expiresAt,
    maxAge: maxAgeSeconds * 1000,
  });
}

export function clearSessionCookie(res: Response, config: AppConfig): void {
  res.clearCookie(config.sessionCookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    path: '/',
  });
}
