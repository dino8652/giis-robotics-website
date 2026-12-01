import { sendWeekly } from "@/lib/newsletter";
import { sameSecret } from "@/lib/limit";

// Weekly send. Called by the scheduler (vercel.json cron, or any cron hitting this URL)
// with "Authorization: Bearer $CRON_SECRET". Add ?dry=1 to build the issue without sending.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameSecret(request.headers.get("authorization"), `Bearer ${secret}`)) return new Response("Unauthorized", { status: 401 });
  const dryRun = new URL(request.url).searchParams.get("dry") === "1";
  try {
    const r = await sendWeekly({ dryRun });
    return Response.json({ sent: r.sent, week: r.week, subject: r.subject, ...("id" in r ? { id: r.id } : {}) });
  } catch (err) {
    console.error("Weekly newsletter failed:", err);
    return Response.json({ sent: false, error: String(err) }, { status: 500 });
  }
}
