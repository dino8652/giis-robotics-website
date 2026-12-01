// Orders live in the site's Upstash Redis (the same one the rate limits use).
//   merch:seq            INCR counter for references (GRC-0001, GRC-0002, …), atomic across instances
//   merch:order:<ref>    the order, as JSON
//   merch:orders         sorted set of refs by creation time
//   merch:by:<email>     set of a buyer's refs
// Without Redis in development, orders go to .data/merch.json. In production Redis is required.
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { merch } from "@/lib/merch/config";
import type { Design, Status } from "@/lib/merch/schema";
import type { Quote } from "@/lib/merch/rules";

export class StoreUnavailable extends Error {
  constructor() { super("Orders need UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN"); }
}

export type StoredFile = { name: string; url: string };
export type Order = {
  ref: string;
  email: string;
  createdAt: string;
  status: Status;
  design: Design;
  customer: { fullName: string; phone: string; grade: string };
  fulfilment: "pickup" | "delivery";
  address?: string;
  pricing: Quote;
  // intentId: the order's Stripe PaymentIntent; paymentIntent: set once it is confirmed paid.
  payment: { provider: string; reference: string; intentId?: string; paymentIntent?: string; paidAmount?: number };
  print?: {
    backWidthCm: number; backHeightCm: number; files: StoredFile[];
    // where each trimmed print sits in its area, and each upload's print resolution (for the printer's sheet)
    placements?: { view: "back" | "left" | "right"; widthCm: number; heightCm: number; xCm: number; yCm: number }[];
    uploads?: { name: string; view: "back" | "left" | "right"; px: number; widthCm: number; dpi: number }[];
  };
  history: { status: Status; at: string; by: string; note?: string }[];
};

const url = () => process.env.UPSTASH_REDIS_REST_URL, token = () => process.env.UPSTASH_REDIS_REST_TOKEN;
const hasRedis = () => !!(url() && token());

async function redis(cmds: (string | number)[][]): Promise<unknown[]> {
  const r = await fetch(`${url()!.replace(/\/$/, "")}/pipeline`, {
    method: "POST", cache: "no-store",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new StoreUnavailable();
  const out = (await r.json()) as { result?: unknown; error?: string }[];
  const err = out.find((x) => x.error);
  if (err) throw new Error(`Redis: ${err.error}`);
  return out.map((x) => x.result);
}

// ---------- development fallback (a JSON file; single process only)

type Dev = { seq: number; orders: Record<string, Order> };
const devFile = () => path.join(process.cwd(), ".data", "merch.json");
async function devRead(): Promise<Dev> { try { return JSON.parse(await fs.readFile(devFile(), "utf8")); } catch { return { seq: 0, orders: {} }; } }
async function devWrite(d: Dev) { await fs.mkdir(path.dirname(devFile()), { recursive: true }); await fs.writeFile(devFile(), JSON.stringify(d, null, 2)); }
function guard() { if (!hasRedis() && process.env.NODE_ENV === "production") throw new StoreUnavailable(); }

// ---------- api

export const formatRef = (n: number) => `${merch.refPrefix}-${String(n).padStart(4, "0")}`;

export async function nextRef(): Promise<string> {
  guard();
  if (hasRedis()) return formatRef(Number((await redis([["INCR", "merch:seq"]]))[0]));
  const d = await devRead(); d.seq++; await devWrite(d); return formatRef(d.seq);
}

export async function saveOrder(o: Order) {
  guard();
  if (hasRedis()) {
    await redis([["SET", `merch:order:${o.ref}`, JSON.stringify(o)], ["ZADD", "merch:orders", Date.parse(o.createdAt), o.ref], ["SADD", `merch:by:${o.email}`, o.ref]]);
    return;
  }
  const d = await devRead(); d.orders[o.ref] = o; await devWrite(d);
}

export async function getOrder(ref: string): Promise<Order | null> {
  guard();
  if (hasRedis()) { const v = (await redis([["GET", `merch:order:${ref}`]]))[0]; return typeof v === "string" ? (JSON.parse(v) as Order) : null; }
  return (await devRead()).orders[ref] || null;
}

async function many(refs: string[]): Promise<Order[]> {
  if (!refs.length) return [];
  const vals = (await redis([["MGET", ...refs.map((r) => `merch:order:${r}`)]]))[0] as (string | null)[];
  return vals.filter((v): v is string => typeof v === "string").map((v) => JSON.parse(v) as Order);
}

/** Newest first. */
export async function listOrders(): Promise<Order[]> {
  guard();
  if (hasRedis()) return many(((await redis([["ZRANGE", "merch:orders", 0, -1, "REV"]]))[0] as string[]) || []);
  return Object.values((await devRead()).orders).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function ordersFor(email: string): Promise<Order[]> {
  guard();
  if (hasRedis()) return (await many(((await redis([["SMEMBERS", `merch:by:${email}`]]))[0] as string[]) || [])).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (await listOrders()).filter((o) => o.email === email);
}

export async function updateOrder(ref: string, change: (o: Order) => Order | null): Promise<Order | null> {
  const o = await getOrder(ref);
  if (!o) return null;
  const next = change(structuredClone(o));
  if (!next) return null;
  await saveOrder(next);
  return next;
}
