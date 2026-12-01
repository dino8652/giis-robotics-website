import { checkCode, startSession } from "@/lib/auth";
import { getAccount } from "@/lib/newsletter";
import { clientIp, hit, RateLimitUnavailable } from "@/lib/limit";

// Step 2: check the code, start a 30-day session, and say whether this is a new account.
export async function POST(request: Request) {
  let body: { code?: unknown } = {};
  try { body = await request.json(); } catch {}
  let r;
  try {
    const ip = clientIp(request);
    if (await hit(`verify:ip:${ip}`, 200, 600)) return Response.json({ ok: false, error: "Too many tries. Wait a few minutes." }, { status: 429 });
    r = await checkCode(typeof body.code === "string" ? body.code.replace(/\D/g, "") : "", ip);
  } catch (e) {
    if (e instanceof RateLimitUnavailable) { console.error(e.message); return Response.json({ ok: false, error: "Sign-in is being set up. Please try again soon." }, { status: 503 }); }
    throw e;
  }
  if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: 400 });
  await startSession(r.email);
  const account = await getAccount(r.email);
  return Response.json({ ok: true, email: r.email, account, isNew: !account?.complete });
}
