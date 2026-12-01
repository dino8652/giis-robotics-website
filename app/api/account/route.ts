import { session } from "@/lib/auth";
import { endSession } from "@/lib/auth";
import { getAccount, saveAccount, sendWelcome, deleteAccount, ROLES, INTERESTS, EVENT_KEYS, FINISHES, EMBLEMS, INVOLVEMENT, EMAIL_PREFS, type AccountPatch } from "@/lib/newsletter";
import { newPassId, passToken, cardDetails } from "@/lib/pass";

// Update the signed-in account. The first save (profile completion) needs consent and sends the welcome kit.
const clean = (s: unknown, n: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n) : undefined);
const num = (v: unknown, lo: number, hi: number) => (v === undefined || v === null || v === "" ? undefined : Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : undefined);

export async function PATCH(request: Request) {
  const s = await session();
  if (!s) return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  let b: Record<string, unknown> = {};
  try { b = await request.json(); } catch {}

  const before = await getAccount(s.email);
  const isNew = !before?.complete;
  const patch: AccountPatch = {};
  if (b.firstName !== undefined) patch.firstName = clean(b.firstName, 40);
  if (b.lastName !== undefined) patch.lastName = clean(b.lastName, 40);
  if (b.role !== undefined) patch.role = ROLES.includes(b.role as never) ? (b.role as AccountPatch["role"]) : "other";
  if (b.grade !== undefined) patch.grade = num(b.grade, 1, 13) ?? null;
  if (Array.isArray(b.interests)) patch.interests = b.interests.filter((x): x is string => INTERESTS.includes(x as never));
  if (b.experience !== undefined) patch.experience = num(b.experience, 0, 3);
  if (b.hours !== undefined) patch.hours = num(b.hours, 1, 6);
  if (FINISHES.includes(b.finish as never)) patch.finish = b.finish as string;
  if (EMBLEMS.includes(b.emblem as never)) patch.emblem = b.emblem as string;
  if (Array.isArray(b.involvement)) patch.involvement = b.involvement.filter((x): x is string => INVOLVEMENT.includes(x as never));
  if (EMAIL_PREFS.includes(b.emailPref as never)) patch.emailPref = b.emailPref as AccountPatch["emailPref"];
  if (b.firstEvent !== undefined) patch.firstEvent = clean(b.firstEvent, 60);
  if (Array.isArray(b.events)) patch.events = b.events.filter((x): x is string => EVENT_KEYS.includes(x as never));
  if (typeof b.newsletter === "boolean") patch.newsletter = b.newsletter;

  if (isNew) {
    // A new account needs a recent sign-in, so an old leftover session can’t quietly recreate a deleted one.
    if (Date.now() - s.iat > 60 * 60e3) return Response.json({ ok: false, reauth: true, error: "Your sign-in timed out. Please sign in again." }, { status: 401 });
    if (!patch.firstName) return Response.json({ ok: false, error: "Add your first name." }, { status: 400 });
    if (b.consent !== true) return Response.json({ ok: false, error: "Tick the box to say it’s OK for us to email you." }, { status: 400 });
    if (patch.role === "student" && patch.grade && patch.grade <= 7 && b.guardian !== true) return Response.json({ ok: false, error: "Under 13? Ask a parent first, then tick the parent box." }, { status: 400 });
    if (!patch.emailPref && patch.newsletter === undefined) patch.emailPref = "weekly";
    if (!patch.finish) patch.finish = "titanium";
    if (!patch.emblem) patch.emblem = "bot";
    if (!before?.passId) { patch.passId = newPassId(); patch.tier = "member"; }
  }
  // Moving a student's grade down to 7 or below later needs the same parent tick as signing up.
  if (!isNew && patch.grade && patch.grade <= 7 && (before?.role === "student" || patch.role === "student") && !(before?.grade && before.grade <= 7) && b.guardian !== true) return Response.json({ ok: false, error: "Under 13? Ask a parent first, then tick the parent box." }, { status: 400 });
  const account = await saveAccount(s.email, patch, isNew);
  if (!account) return Response.json({ ok: false, error: "We couldn’t save that. Try again." }, { status: 503 });
  let emailed = false;
  if (isNew) emailed = (await sendWelcome({ email: s.email, firstName: account.firstName, role: account.role || "other", grade: account.grade, interests: account.interests, firstEvent: account.firstEvent })).ok;
  const pass = account.passId ? passToken(account.email, account.passId) : null;
  return Response.json({ ok: true, account: { ...account, pass, ...(account.passId ? cardDetails(account.passId) : {}) }, emailed });
}

// Delete the signed-in account for good: contact, pass and preferences. Needs {"confirm":"DELETE"}.
export async function DELETE(request: Request) {
  const s = await session();
  if (!s) return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  let b: { confirm?: unknown } = {};
  try { b = await request.json(); } catch {}
  if (b.confirm !== "DELETE") return Response.json({ ok: false, error: "Type DELETE to confirm." }, { status: 400 });
  if (!(await deleteAccount(s.email))) return Response.json({ ok: false, error: "We couldn’t delete it just now. Try again, or email us." }, { status: 503 });
  await endSession();
  return Response.json({ ok: true });
}
