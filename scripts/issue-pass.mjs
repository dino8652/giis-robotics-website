// Issue (or re-tier) a Club Pass from the command line, e.g. for crew members:
//   node --env-file=.env.local scripts/issue-pass.mjs --email club@example.com --first "GIIS Robotics" --last "Crew" --tier crew
// Creates or updates the Resend contact, tags pass_id / pass_tier / pass_issued, and prints the pass link.
import { createCipheriv, createHash, randomBytes } from "crypto";

const arg = (k, d = "") => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : d; };
const email = arg("email").trim().toLowerCase();
const tier = arg("tier", "member") === "crew" ? "crew" : "member";
const { RESEND_API_KEY: key, AUTH_SECRET: secret, RESEND_SEGMENT_ID: segment, SITE_URL = "http://localhost:3001" } = process.env;
if (!email || !key || !secret) { console.error("Need --email, plus RESEND_API_KEY and AUTH_SECRET in .env.local"); process.exit(1); }

const api = async (path, body, method = body ? "POST" : "GET") => {
  const r = await fetch(`https://api.resend.com${path}`, { method, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
};
const val = (p, k) => { const v = p?.[k]; return v && typeof v === "object" && "value" in v ? v.value : v; };

const existing = await api(`/contacts/${encodeURIComponent(email)}`);
const have = existing.ok ? val(existing.json.properties, "pass_id") : "";
const ALPHA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const s = Array.from(randomBytes(8), (x) => ALPHA[x % 32]).join("");
const passId = have || `RC-${s.slice(0, 4)}-${s.slice(4)}`;
const today = new Date().toISOString().slice(0, 10);
const properties = { pass_id: passId, pass_tier: tier, ...(have ? {} : { pass_issued: today, joined_at: today, source: "issued" }), role: arg("role", existing.ok ? val(existing.json.properties, "role") || "other" : "other") };
const body = { first_name: arg("first", existing.json.first_name || ""), last_name: arg("last", existing.json.last_name || ""), properties };
const r = existing.ok ? await api(`/contacts/${encodeURIComponent(email)}`, body, "PATCH") : await api("/contacts", { email, unsubscribed: false, ...body, ...(segment ? { segments: [{ id: segment }] } : {}) });
if (!r.ok) { console.error("Resend error", r.status, r.json?.message || r.json); process.exit(1); }

const k = createHash("sha256").update(`pass:${secret}`).digest();
const iv = createHash("sha256").update(`iv:${passId}:${email}`).digest().subarray(0, 12);
const c = createCipheriv("aes-256-gcm", k, iv);
const data = Buffer.concat([c.update(`${passId}|${email}`, "utf8"), c.final()]);
const token = Buffer.concat([iv, c.getAuthTag(), data]).toString("base64url");
console.log(`${have ? "Updated" : "Issued"} ${tier} pass ${passId} for ${body.first_name} ${body.last_name}`.trim());
console.log(`${SITE_URL.replace(/\/$/, "")}/pass/${token}`);
