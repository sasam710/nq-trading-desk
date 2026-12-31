import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "nq_desk_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

export function sitePassword(): string | undefined {
  const value = process.env.SITE_PASSWORD?.trim();
  return value ? value : undefined;
}

export function isDevUnlock(): boolean {
  return !sitePassword() && process.env.NODE_ENV !== "production";
}

export function isLockedClosed(): boolean {
  return !sitePassword() && process.env.NODE_ENV === "production";
}

function signingSecret(): string | null {
  const explicit = process.env.SITE_SECRET?.trim();
  if (explicit) return explicit;
  const password = sitePassword();
  if (!password) return null;
  return createHash("sha256").update(`nq-trading-desk:${password}`).digest("hex");
}

function hmac(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function createSessionValue(): string | null {
  const secret = signingSecret();
  if (!secret) return null;
  const exp = String(Date.now() + SESSION_TTL_MS);
  return `${exp}.${hmac(secret, exp)}`;
}

export function verifySessionValue(value: string | undefined): boolean {
  if (!value) return false;
  const secret = signingSecret();
  if (!secret) return false;
  const dot = value.indexOf(".");
  if (dot <= 0) return false;
  const exp = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, hmac(secret, exp));
}

export function passwordMatches(candidate: string): boolean {
  const password = sitePassword();
  if (!password) return false;
  const left = createHash("sha256").update(candidate).digest();
  const right = createHash("sha256").update(password).digest();
  return timingSafeEqual(left, right);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  };
}
