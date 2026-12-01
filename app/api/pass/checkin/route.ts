import { session } from "@/lib/auth";
import { getAccount, saveAccount } from "@/lib/newsletter";
import { readPassToken } from "@/lib/pass";

// Crew check-in: a signed-in crew member scans a pass and checks its holder in to an event.
export const CHECKIN_EVENTS = ["rwcc", "pinnacle", "workshop"] as const;

export async function POST(request: Request) {
  const s = await session();
  const me = s ? await getAccount(s.email) : null;
  if (!me || me.tier !== "crew") return Response.json({ ok: false, error: "Only club crew can check people in." }, { status: 403 });
  let b: { token?: unknown; event?: unknown } = {};
  try { b = await request.json(); } catch {}
  const t = typeof b.token === "string" ? readPassToken(b.token) : null;
  const event = CHECKIN_EVENTS.find((e) => e === b.event);
  if (!t || !event) return Response.json({ ok: false, error: "That pass or event isn’t valid." }, { status: 400 });
  const holder = await getAccount(t.email);
  if (!holder || holder.passId !== t.passId) return Response.json({ ok: false, error: "This pass is no longer valid." }, { status: 404 });
  const stamp = `${event}@${new Date().toISOString().slice(0, 10)}`;
  if (holder.checkins.includes(stamp)) return Response.json({ ok: true, already: true, checkins: holder.checkins });
  const saved = await saveAccount(holder.email, { checkins: [...holder.checkins, stamp] }, false);
  return saved ? Response.json({ ok: true, checkins: saved.checkins }) : Response.json({ ok: false, error: "Couldn’t save the check-in. Try again." }, { status: 503 });
}
