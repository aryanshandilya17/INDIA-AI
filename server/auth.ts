import crypto from 'crypto';
import { db, normalizeAllergen, normalizeCity } from './db.ts';
import { DietType, UserRecord } from './types.ts';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function issueToken(userId: string): string {
  const token = `twg_${crypto.randomBytes(24).toString('base64url')}`;
  const now = new Date();
  db.runtime.tokens.push({
    token_hash: hashToken(token),
    user_id: userId,
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + TOKEN_TTL_MS).toISOString(),
  });
  db.saveRuntime();
  return token;
}

export function revokeToken(token: string): void {
  const th = hashToken(token);
  db.runtime.tokens = db.runtime.tokens.filter((t) => t.token_hash !== th);
  db.saveRuntime();
}

export function authenticateBearer(authHeader?: string): UserRecord | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const raw = authHeader.slice(7).trim();
  if (!raw) return null;
  const th = hashToken(raw);
  const rec = db.runtime.tokens.find((t) => t.token_hash === th);
  if (!rec) return null;
  if (new Date(rec.expires_at).getTime() <= Date.now()) {
    db.runtime.tokens = db.runtime.tokens.filter((t) => t.token_hash !== th);
    db.saveRuntime();
    return null;
  }
  return db.runtime.users.find((u) => u.id === rec.user_id) ?? null;
}

export function createEvalUser(input: {
  diet?: string;
  allergens?: string[];
  city?: string;
  budget?: number;
  name?: string;
}): { user: UserRecord; token: string } {
  const validDiets: DietType[] = ['veg', 'jain', 'eggetarian', 'nonveg'];
  const rawDiet = (input.diet ?? 'veg').toLowerCase() as DietType;
  const diet: DietType = validDiets.includes(rawDiet) ? rawDiet : 'veg';
  const city = normalizeCity(input.city) ?? 'Bengaluru';
  const allergens = Array.isArray(input.allergens)
    ? Array.from(new Set(input.allergens.map(normalizeAllergen)))
    : [];
  const budget =
    typeof input.budget === 'number' && Number.isFinite(input.budget) && input.budget > 0
      ? Math.round(input.budget)
      : 500;

  const id = `usr_eval_${crypto.randomBytes(6).toString('hex')}`;
  const user: UserRecord = {
    id,
    name: input.name?.trim() || 'Evaluator User',
    email: `${id}@eval.twiggy.local`,
    password_hash: hashPassword(crypto.randomBytes(18).toString('hex')),
    delivery_address: `MG Road Central, ${city}`,
    city,
    diet,
    allergens,
    default_budget: budget,
    is_eval: true,
    created_at: new Date().toISOString(),
  };

  db.runtime.users.push(user);
  const token = issueToken(user.id);
  return { user, token };
}

export function registerUser(input: {
  name: string;
  email: string;
  password: string;
  city?: string;
  delivery_address?: string;
  diet?: DietType;
  allergens?: string[];
  default_budget?: number;
}): { user: UserRecord; token: string } | { error: string; status: number } {
  const email = input.email.trim().toLowerCase();
  if (!email || !input.password || input.password.length < 6) {
    return {
      error: 'Valid email and password (minimum 6 characters) are required.',
      status: 400,
    };
  }
  if (db.runtime.users.some((u) => u.email.toLowerCase() === email)) {
    return { error: 'An account with this email already exists.', status: 409 };
  }
  const city = normalizeCity(input.city) ?? 'Bengaluru';
  const id = `usr_${crypto.randomBytes(6).toString('hex')}`;
  const user: UserRecord = {
    id,
    name: input.name.trim() || email.split('@')[0],
    email,
    password_hash: hashPassword(input.password),
    delivery_address:
      input.delivery_address?.trim() || `Central District, ${city}`,
    city,
    diet: input.diet ?? 'veg',
    allergens: (input.allergens ?? []).map(normalizeAllergen),
    default_budget:
      typeof input.default_budget === 'number' && input.default_budget > 0
        ? Math.round(input.default_budget)
        : 500,
    is_eval: false,
    created_at: new Date().toISOString(),
  };
  db.runtime.users.push(user);
  const token = issueToken(user.id);
  return { user, token };
}
