import { session } from "@/lib/auth";
import { getAccount } from "@/lib/newsletter";

// "Download my data": everything the club holds about the signed-in person, as a JSON file.
export async function GET() {
  const s = await session();
  const a = s ? await getAccount(s.email) : null;
  if (!a) return new Response("Sign in first.", { status: 401 });
  const data = {
    exportedAt: new Date().toISOString(), email: a.email, firstName: a.firstName, lastName: a.lastName, role: a.role, grade: a.grade,
    interests: a.interests, takePart: a.involvement, experience: a.experience, hoursPerWeek: a.hours, notifyMeAbout: a.events,
    emailPreference: a.emailPref, card: { passId: a.passId, tier: a.tier, finish: a.finish, emblem: a.emblem, issued: a.passIssued }, checkIns: a.checkins, joined: a.joinedAt,
  };
  return new Response(JSON.stringify(data, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="giis-robotics-my-data.json"', "cache-control": "no-store" } });
}
