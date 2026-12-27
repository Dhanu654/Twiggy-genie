import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getDb } from '../database/db.ts';
import { recordAudit } from './logger.ts';

export type DietType = 'veg' | 'jain' | 'eggetarian' | 'nonveg';

export const VALID_DIETS: readonly DietType[] = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: 'user' | 'admin';
  isEval: boolean;
  name: string;
  address: string;
  city: string;
  diet: DietType;
  allergens: string[];
  budget: number;
}

export interface AuthedRequest extends Request {
  user?: AuthenticatedUser;
  authToken?: string;
}

const TOKEN_TTL_DAYS = 7;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateToken(): string {
  return `tg_${crypto.randomBytes(24).toString('base64url')}`;
}

export function normalizeAllergenList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const unique = new Set<string>();
  for (const item of input) {
    const cleaned = String(item ?? '').trim().toLowerCase();
    if (cleaned) unique.add(cleaned);
  }
  return Array.from(unique);
}

export function isValidDiet(val: unknown): val is DietType {
  return typeof val === 'string' && VALID_DIETS.includes(val.toLowerCase() as DietType);
}

export function issueSessionToken(userId: string): string {
  const db = getDb();
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (?, ?, ?)
  `).run(tokenHash, userId, expiresAt);

  return token;
}

export function revokeSessionToken(token: string): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function getUserById(userId: string): AuthenticatedUser | null {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT
        u.id, u.email, u.role, u.is_eval,
        p.name, p.address, p.city, p.diet, p.allergens_json, p.budget
      FROM users u
      JOIN user_profiles p ON p.user_id = u.id
      WHERE u.id = ?
    `)
    .get(userId) as
    | {
        id: string;
        email: string;
        role: 'user' | 'admin';
        is_eval: number;
        name: string;
        address: string;
        city: string;
        diet: DietType;
        allergens_json: string;
        budget: number;
      }
    | undefined;

  if (!row) return null;

  let allergens: string[] = [];
  try {
    const parsed = JSON.parse(row.allergens_json || '[]');
    allergens = Array.isArray(parsed) ? parsed : [];
  } catch {
    allergens = [];
  }

  return {
    id: row.id,
    email: row.email,
    role: row.role,
    isEval: Boolean(row.is_eval),
    name: row.name,
    address: row.address,
    city: row.city,
    diet: row.diet,
    allergens,
    budget: row.budget,
  };
}

export function getUserFromToken(token: string | undefined): AuthenticatedUser | null {
  if (!token || typeof token !== 'string') return null;
  const db = getDb();
  const row = db
    .prepare(`
      SELECT user_id, expires_at
      FROM sessions
      WHERE token_hash = ?
    `)
    .get(hashToken(token)) as { user_id: string; expires_at: string } | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
    return null;
  }

  return getUserById(row.user_id);
}

export function extractBearerToken(authHeader: string | undefined): string | undefined {
  if (!authHeader) return undefined;
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') return undefined;
  return parts[1].trim() || undefined;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.header('authorization'));
  const user = getUserFromToken(token);
  if (!user || !token) {
    res.status(401).json({
      error: 'Authentication required. Provide a valid Authorization: Bearer <token> header.',
    });
    return;
  }
  req.user = user;
  req.authToken = token;
  next();
}

export function createUserAccount(params: {
  name: string;
  email: string;
  password: string;
  address?: string;
  city?: string;
  diet?: DietType;
  allergens?: string[];
  budget?: number;
  isEval?: boolean;
  role?: 'user' | 'admin';
}): { user: AuthenticatedUser; token: string } {
  const db = getDb();
  const email = params.email.trim().toLowerCase();
  const userId = `u_${crypto.randomUUID()}`;
  const cartId = `c_${crypto.randomUUID()}`;
  const diet: DietType = params.diet && isValidDiet(params.diet) ? params.diet : 'veg';
  const allergens = normalizeAllergenList(params.allergens ?? []);
  const budget = Math.max(50, Math.round(Number(params.budget ?? 500) || 500));
  const city = (params.city || 'Chennai').trim();
  const address = (params.address || `42 Central Avenue, ${city}`).trim();
  const name = params.name.trim() || 'Genie Diner';
  const passwordHash = hashPassword(params.password);

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO users (id, email, password_hash, role, is_eval)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, email, passwordHash, params.role ?? 'user', params.isEval ? 1 : 0);

    db.prepare(`
      INSERT INTO user_profiles (user_id, name, address, city, diet, allergens_json, budget)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(userId, name, address, city, diet, JSON.stringify(allergens), budget);

    db.prepare(`
      INSERT INTO carts (id, user_id, version)
      VALUES (?, ?, 1)
    `).run(cartId, userId);

    db.prepare(`
      INSERT INTO user_preferences (user_id, favorite_cuisines_json, preferred_spice)
      VALUES (?, '[]', 'medium')
    `).run(userId);
  });

  tx();
  const token = issueSessionToken(userId);
  const user = getUserById(userId)!;

  recordAudit(db, {
    userId,
    eventType: params.isEval ? 'eval_token_issued' : 'user_registered',
    severity: 'info',
    message: params.isEval
      ? `Issued fresh evaluation token for ${diet} profile in ${city}`
      : `Registered user ${email}`,
    metadata: { diet, allergens, city, budget, isEval: Boolean(params.isEval) },
  });

  return { user, token };
}

export function authenticateUser(email: string, password: string): { user: AuthenticatedUser; token: string } | null {
  const db = getDb();
  const row = db
    .prepare('SELECT id, password_hash FROM users WHERE email = ?')
    .get(email.trim().toLowerCase()) as { id: string; password_hash: string } | undefined;

  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;

  const user = getUserById(row.id);
  if (!user) return null;
  const token = issueSessionToken(user.id);
  return { user, token };
}

export function updateUserProfile(
  userId: string,
  updates: Partial<{
    name: string;
    address: string;
    city: string;
    diet: DietType;
    allergens: string[];
    budget: number;
  }>
): AuthenticatedUser {
  const db = getDb();
  const current = getUserById(userId);
  if (!current) {
    throw new Error('User not found.');
  }

  const nextName = updates.name !== undefined ? updates.name.trim() || current.name : current.name;
  const nextAddress = updates.address !== undefined ? updates.address.trim() || current.address : current.address;
  const nextCity = updates.city !== undefined ? updates.city.trim() || current.city : current.city;
  const nextDiet = updates.diet !== undefined && isValidDiet(updates.diet) ? updates.diet : current.diet;
  const nextAllergens = updates.allergens !== undefined ? normalizeAllergenList(updates.allergens) : current.allergens;
  const nextBudget =
    updates.budget !== undefined ? Math.max(50, Math.round(Number(updates.budget) || current.budget)) : current.budget;

  db.prepare(`
    UPDATE user_profiles
    SET name = ?, address = ?, city = ?, diet = ?, allergens_json = ?, budget = ?, updated_at = datetime('now')
    WHERE user_id = ?
  `).run(nextName, nextAddress, nextCity, nextDiet, JSON.stringify(nextAllergens), nextBudget, userId);

  // Any change to diet or allergens invalidates active confirmations for safety.
  if (nextDiet !== current.diet || JSON.stringify(nextAllergens) !== JSON.stringify(current.allergens)) {
    db.prepare(`
      UPDATE order_confirmations
      SET invalidated_at = datetime('now')
      WHERE user_id = ? AND used_at IS NULL AND invalidated_at IS NULL
    `).run(userId);
  }

  return getUserById(userId)!;
}
