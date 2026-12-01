import { askRev } from "@/lib/rev";
import { clientIp, hit, signText, textSigOk, RateLimitUnavailable } from "@/lib/limit";
import { session } from "@/lib/auth";

// REV, the club's AI agent. Limits are per PERSON where we know who it is: a signed-in member gets 25
// questions every 10 minutes of their own, so classmates on one school Wi-Fi address do not use each
// other's up. Visitors who are not signed in share a per-network allowance of 25 every 10 minutes.
// A higher per-network ceiling (300) still caps any single address. All counted in shared storage.
// If shared limits are unavailable, REV still answers from its built-in knowledge but makes no AI calls,
// so nobody can run up the model bill.
export async function POST(request: Request) {
  let offlineOnly = false;
  try {
    const ip = clientIp(request);
    const me = await session();
    const over = me ? (await hit(`rev:user:${me.email}`, 25, 600)) || (await hit(`rev:ipcap:${ip}`, 300, 600)) : await hit(`rev:ip:${ip}`, 25, 600);
    if (over) return Response.json({ answer: "Too many questions. Try again in a few minutes.", source: "limit" }, { status: 429, headers: { "Retry-After": "600" } });
  } catch (e) {
    if (!(e instanceof RateLimitUnavailable)) throw e;
    offlineOnly = true;
  }

  let body: { q?: unknown; history?: unknown } = {};
  try { body = await request.json(); } catch { /* empty or bad JSON */ }
  if (typeof body.q !== "string" || !body.q.trim()) return Response.json({ answer: "Ask me something.", source: "offline" }, { status: 400 });

  // Earlier turns come back from the browser. Replies REV gave must carry REV's own signature,
  // so nobody can plant words in REV's mouth; anything unsigned from "assistant" is dropped.
  const history = (Array.isArray(body.history) ? body.history : []).filter((m): m is { role: string; content: string; sig?: unknown } =>
    !!m && typeof m === "object" && typeof (m as { content?: unknown }).content === "string" &&
    ((m as { role?: unknown }).role === "user" || ((m as { role?: unknown }).role === "assistant" && textSigOk((m as { content: string }).content, (m as { sig?: unknown }).sig))));

  try {
    const out = await askRev(body.q, history, { offlineOnly });
    return Response.json({ ...out, sig: signText(out.answer) });
  } catch (err) {
    console.error("REV error:", err);
    return Response.json({ answer: "REV crashed. Rebuilding. Try again in a moment.", source: "error" }, { status: 500 });
  }
}
