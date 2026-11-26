import { createHmac, timingSafeEqual } from "crypto";

const COOKIE = "admin_session";

function secret(): string {
  return process.env.ADMIN_PASSWORD || "";
}

export function adminCookieName() {
  return COOKIE;
}

export function isAdminConfigured(): boolean {
  return secret().length > 0;
}

export function verifyPassword(password: string): boolean {
  const expected = secret();
  if (!expected) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const ts = Date.now().toString();
  const sig = createHmac("sha256", secret()).update(ts).digest("hex");
  return `${ts}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || !isAdminConfigured()) return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig || !/^\d+$/.test(ts)) return false;
  const age = Date.now() - Number(ts);
  if (age < 0 || age > 1000 * 60 * 60 * 24 * 7) return false;
  const expected = createHmac("sha256", secret()).update(ts).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
