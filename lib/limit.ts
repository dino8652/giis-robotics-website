// Rate limits that hold across every server instance. With UPSTASH_REDIS_REST_URL and
// UPSTASH_REDIS_REST_TOKEN set (Upstash free tier), counts live in Redis. Without them, counts
// fall back to this process's memory in development only. In production the limiter FAILS CLOSED
// (throws RateLimitUnavailable) rather than quietly running per-instance, because on serverless
// hosting every instance would keep its own count. For a single always-on server, set
// ALLOW_MEMORY_RATE_LIMIT=1 to accept in-memory counts.
import { createHmac, timingSafeEqual } from "crypto";

export class RateLimitUnavailable extends Error {
  constructor() { super("Rate limiting is not configured: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN"); }
}

const mem = new Map<string, { n: number; reset: number }>();
const memoryAllowed = () => process.env.NODE_ENV !== "production" || process.env.ALLOW_MEMORY_RATE_LIMIT === "1";

async function redis(cmd: (string | number)[][]): Promise<unknown[] | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) { if (memoryAllowed()) return null; throw new RateLimitUnavailable(); }
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/pipeline`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(cmd), cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    return ((await r.json()) as { result: unknown }[]).map((x) => x.result);
  } catch {
    if (memoryAllowed()) return null;
    throw new RateLimitUnavailable(); // Redis down or unreachable: refuse rather than run unprotected
  }
}

/** Count one hit on `key`; returns true when the key is over `max` in the current `windowSec`. */
export async function hit(key: string, max: number, windowSec: number): Promise<boolean> {
  const k = `rl:${key}`;
  const r = await redis([["INCR", k], ["EXPIRE", k, windowSec, "NX"]]);
  if (r) return Number(r[0]) > max;
  const now = Date.now();
  if (mem.size > 10000) for (const [x, v] of mem) if (v.reset < now) mem.delete(x);
  const e = mem.get(k) || { n: 0, reset: now + windowSec * 1000 };
  if (e.reset < now) { e.n = 0; e.reset = now + windowSec * 1000; }
  e.n++;
  mem.set(k, e);
  return e.n > max;
}

/** How many hits `key` has right now, without adding one. */
export async function count(key: string): Promise<number> {
  const k = `rl:${key}`;
  const r = await redis([["GET", k]]);
  if (r) return Number(r[0]) || 0;
  const e = mem.get(k);
  return e && e.reset > Date.now() ? e.n : 0;
}

export async function clear(key: string) {
  const k = `rl:${key}`;
  if (!(await redis([["DEL", k]]))) mem.delete(k);
}

/**
 * The visitor's IP. On Vercel the platform sets x-real-ip itself, so it can be trusted. Anywhere
 * else a client could send that header, so we use the last x-forwarded-for hop (the one added by
 * our own proxy) and never the first (which the client controls).
 */
export function clientIp(request: Request) {
  const h = request.headers;
  if (process.env.VERCEL) return h.get("x-real-ip") || h.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown";
  return h.get("x-forwarded-for")?.split(",").pop()?.trim() || "local";
}

/** Constant-time string comparison for secrets. */
export function sameSecret(a: string | null | undefined, b: string | null | undefined) {
  if (!a || !b) return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** True only for requests to this machine's own loopback address (used to gate dev conveniences). */
export function isLoopback(request: Request) {
  const host = (request.headers.get("host") || "").split(":")[0];
  const local = (v: string) => ["127.0.0.1", "::1", "::ffff:127.0.0.1", "localhost"].includes(v.trim());
  const hops = [request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip")].filter(Boolean).flatMap((v) => v!.split(","));
  return (host === "localhost" || host === "127.0.0.1" || host === "[::1]") && hops.every(local);
}

// Signatures for text the server produced (REV's replies), so the browser can hand them back as
// chat history without being able to invent things REV "said".
function sigKey() {
  const s = process.env.AUTH_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-only-secret-change-me-dev-only-secret");
  if (!s) throw new Error("AUTH_SECRET is not set");
  return `hist:${s}`;
}
export const signText = (text: string) => createHmac("sha256", sigKey()).update(text).digest("base64url").slice(0, 32);
export const textSigOk = (text: string, sig: unknown) => typeof sig === "string" && sameSecret(sig, signText(text));
