import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { SessionUser } from "@/types/railway";

const SESSION_COOKIE = "rv_session";
const CLIENT_ID_COOKIE = "rv_client_id";

function getSecret(): string {
  return process.env.APP_SESSION_SECRET || "railvista-local-dev-session-secret-change-in-prod";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken<T>(token: string): T | null {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const decoded = verifyToken<SessionUser & { exp: number }>(raw);
  if (!decoded || decoded.exp < Date.now()) return null;
  return {
    id: decoded.id,
    email: decoded.email,
    fullName: decoded.fullName,
    phone: decoded.phone,
    role: decoded.role,
  };
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const store = await cookies();
  const token = signToken({
    ...user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Anonymous browser-scoped session ID for seat holds prior to sign-in.
 */
export async function getOrCreateClientSessionId(createIfMissing = true): Promise<string> {
  const store = await cookies();
  const existing = store.get(CLIENT_ID_COOKIE)?.value;
  if (existing && /^[a-f0-9-]{16,64}$/.test(existing)) {
    return existing;
  }
  const fresh = crypto.randomUUID();
  if (createIfMissing) {
    try {
      store.set(CLIENT_ID_COOKIE, fresh, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      });
    } catch {
      // Read-only cookie context (e.g., Server Component render)
    }
  }
  return fresh;
}

export function signWebhookPayload(body: string, timestamp: number): string {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET || "railvista-sandbox-webhook-secret-dev";
  return crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function verifyWebhookSignature(
  body: string,
  timestamp: number,
  signature: string
): boolean {
  const expected = signWebhookPayload(body, timestamp);
  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
