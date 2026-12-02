import { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { db } from './db.ts';
import { User } from '../src/types.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SECRET;
}

export function hashToken(rawToken: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(rawToken)
    .digest('hex');
}

export interface AuthRequest extends Request {
  user?: User;
  sessionId?: string;
}

function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone || ''),
    role: row.role === 'admin' ? 'admin' : 'user',
    emailVerified: Boolean(row.email_verified),
    plan: (row.plan as User['plan']) || 'free',
    language: row.language === 'ta' ? 'ta' : 'en',
    avatarUrl: String(row.avatar_url || ''),
    createdAt: String(row.created_at),
  };
}

export function createSession(userId: string, rememberMe: boolean): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  const id = `sess-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, remember_me, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, userId, tokenHash, rememberMe ? 1 : 0, expiresAt, now);

  return { token, expiresAt };
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

export function setSessionCookie(res: Response, req: Request, token: string, rememberMe: boolean) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 : 24 * 60 * 60;
  const attrs = [
    `resuvexa_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(res: Response, req: Request) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = ['resuvexa_session=', 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function resolveAuthenticatedUser(req: Request): { user: User; sessionId: string; usedCookie: boolean } | null {
  const authHeader = req.headers.authorization;
  let rawToken: string | null = null;
  let usedCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.slice('Bearer '.length).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies.resuvexa_session) {
      rawToken = cookies.resuvexa_session;
      usedCookie = true;
    }
  }

  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const sessionRow = db
    .prepare('SELECT id, user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { id: string; user_id: string; expires_at: string } | undefined;

  if (!sessionRow) return null;
  if (new Date(sessionRow.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionRow.id);
    return null;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(sessionRow.user_id) as Record<string, unknown> | undefined;
  if (!userRow) return null;

  return {
    user: mapUserRow(userRow),
    sessionId: sessionRow.id,
    usedCookie,
  };
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const resolved = resolveAuthenticatedUser(req);
  if (!resolved) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  // CSRF check when authenticating via cookie on mutating requests
  if (resolved.usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'ResuVexa';
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
    let originOk = false;
    if (origin && host) {
      try {
        originOk = new URL(origin).host === host;
      } catch {
        originOk = false;
      }
    }
    if (!hasCustomHeader && !originOk) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
  }

  req.user = resolved.user;
  req.sessionId = resolved.sessionId;
  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  next();
}

export function hasAnyAdmin(): boolean {
  const row = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number };
  return row.c > 0;
}
