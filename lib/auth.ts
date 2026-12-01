// Passwordless accounts: email a 6-digit code, then keep a signed session cookie.
// Nothing is stored server-side; both cookies are HMAC-signed with AUTH_SECRET (set in .env.local).
// Accounts themselves are Resend contacts (see lib/newsletter.ts), so the mailing list is the user list.
import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { hit, count, clear } from "@/lib/limit";

const SESSION = "rc_session";
const PENDING = "rc_code";
const DAY = 864e5;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is not set");
    return "dev-only-secret-change-me-dev-only-secret";
  }
  return s;
}
const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sig = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function seal(payload: object) { const d = b64(JSON.stringify(payload)); return `${d}.${sig(d)}`; }
function open<T>(token?: string): T | null {
  if (!token) return null;
  const [d, s] = token.split(".");
  if (!d || !s || !same(s, sig(d))) return null;
  try { return JSON.parse(Buffer.from(d, "base64url").toString()) as T; } catch { return null; }
}

const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge });

// ---------- the code

type Pending = { email: string; h: string; exp: number };
export function newCode() { return String(randomInt(0, 1_000_000)).padStart(6, "0"); }
export async function setPending(email: string, code: string) {
  (await cookies()).set(PENDING, seal({ email, h: sig(`${email}:${code}`), exp: Date.now() + 10 * 60e3 } satisfies Pending), cookieOpts(600));
}
// Wrong guesses are counted per email AND visitor (8 an hour), plus a ceiling of 40 an hour per
// email across all visitors. So one person can't lock someone else out of their own account just by
// guessing, but a spread-out attack on one inbox still stops. Counts are shared via lib/limit.
export async function checkCode(code: string, ip: string): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const p = open<Pending>((await cookies()).get(PENDING)?.value);
  if (!p || p.exp < Date.now()) return { ok: false, error: "That code has expired. Send a new one." };
  const mine = `guess:${p.email}:${ip}`, all = `guess:all:${p.email}`;
  if ((await count(mine)) >= 8 || (await count(all)) >= 40) return { ok: false, error: "Too many wrong codes. Try again in an hour." };
  if (!/^\d{6}$/.test(code) || !same(sig(`${p.email}:${code}`), p.h)) {
    await hit(mine, 8, 3600); await hit(all, 40, 3600);
    return { ok: false, error: "That code isn’t right. Check the email and try again." };
  }
  await clear(mine);
  (await cookies()).delete(PENDING);
  return { ok: true, email: p.email };
}

// ---------- the session

type Session = { email: string; iat: number; exp: number };
export async function startSession(email: string) {
  (await cookies()).set(SESSION, seal({ email, iat: Date.now(), exp: Date.now() + 7 * DAY } satisfies Session), cookieOpts(7 * 86400));
}
export async function session(): Promise<Session | null> {
  const s = open<Session>((await cookies()).get(SESSION)?.value);
  return s && s.exp > Date.now() ? s : null;
}
export async function endSession() { (await cookies()).delete(SESSION); }
