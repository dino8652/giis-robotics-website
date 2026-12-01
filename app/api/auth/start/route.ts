import { newCode, setPending } from "@/lib/auth";
import { sendCode } from "@/lib/newsletter";
import { hit, clientIp, isLoopback, RateLimitUnavailable } from "@/lib/limit";

// Step 1 of sign-in: email a 6-digit code.
// Limits are per PERSON first: 5 codes per email address per hour (stops inbox flooding). The per-network
// ceiling (60 per 10 min) is only a backstop, high enough for a whole class on one school Wi-Fi address.
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

export async function POST(request: Request) {
  try { return await start(request); } catch (e) {
    if (e instanceof RateLimitUnavailable) { console.error(e.message); return Response.json({ ok: false, error: "Sign-in is being set up. Please try again soon." }, { status: 503 }); }
    throw e;
  }
}

async function start(request: Request) {
  if (await hit(`start:ip:${clientIp(request)}`, 60, 600)) return Response.json({ ok: false, error: "Too many codes. Wait a few minutes." }, { status: 429 });

  let body: { email?: unknown; company?: unknown } = {};
  try { body = await request.json(); } catch {}
  if (body.company) return Response.json({ ok: true });
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
  if (!EMAIL.test(email)) return Response.json({ ok: false, error: "That email doesn’t look right." }, { status: 400 });
  if (await hit(`start:email:${email}`, 5, 3600)) return Response.json({ ok: false, error: "Too many codes for this email. Try again in an hour." }, { status: 429 });

  const code = newCode();
  const sent = await sendCode(email, code);
  // A failed send shows the code on screen ONLY in development AND only to a browser on this
  // machine (localhost). Anyone else, or any production server, just gets the error.
  const showCode = !sent.ok && process.env.NODE_ENV !== "production" && isLoopback(request);
  if (!sent.ok && !showCode) return Response.json({ ok: false, error: "We couldn’t send the code. Try again in a minute." }, { status: 503 });
  await setPending(email, code);
  return Response.json({ ok: true, ...(showCode ? { devCode: code } : {}) });
}
