import { weeklyIssue, welcomeHtml } from "@/lib/newsletter";
import { sameSecret } from "@/lib/limit";

// Preview the emails in a browser. Open in development; in production it needs
// "Authorization: Bearer $CRON_SECRET" (a header, so the secret never lands in URLs or logs).
// /api/newsletter/preview            this week's issue
// /api/newsletter/preview?welcome=1  the welcome email
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (process.env.NODE_ENV === "production" && !sameSecret(request.headers.get("authorization"), `Bearer ${process.env.CRON_SECRET}`)) return new Response("Not found", { status: 404 });
  const html = url.searchParams.get("welcome")
    ? welcomeHtml({ email: "you@example.com", firstName: "Aarav", role: "student", grade: 8, interests: ["builds", "code"], firstEvent: "RWCC Circuit Cruisers" })
    : (await weeklyIssue()).html.replace(/\{\{\{contact\.first_name\|([^}]*)\}\}\}/g, "$1").replace("{{{RESEND_UNSUBSCRIBE_URL}}}", "#");
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
