// Who can run the shop: Club Pass accounts whose email is in MERCH_ADMIN_EMAILS (comma separated).
// Checked on the server for every admin page and API call.
import "server-only";
import { session } from "@/lib/auth";

export function adminEmails(raw = process.env.MERCH_ADMIN_EMAILS || "") {
  return new Set(raw.split(",").map((e) => e.trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)));
}
export const isAdminEmail = (email: string | null | undefined, raw?: string) => !!email && adminEmails(raw).has(email.trim().toLowerCase());

/** The signed-in admin's email, or null. */
export async function adminSession(): Promise<string | null> {
  const s = await session();
  return s && isAdminEmail(s.email) ? s.email : null;
}

/** For API routes: a 404 (not 403, so the admin area isn't advertised) when the caller isn't an admin. */
export async function requireAdmin(): Promise<{ email: string } | Response> {
  const email = await adminSession();
  return email ? { email } : Response.json({ error: "Not found" }, { status: 404 });
}
