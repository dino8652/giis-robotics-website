import { session } from "@/lib/auth";
import { getAccount, ensurePass } from "@/lib/newsletter";
import { passToken, cardDetails } from "@/lib/pass";

export async function GET() {
  const s = await session();
  if (!s) return Response.json({ signedIn: false });
  const account = await ensurePass(await getAccount(s.email));
  const pass = account?.passId ? passToken(account.email, account.passId) : null;
  return Response.json({ signedIn: true, email: s.email, account: account ? { ...account, pass, ...(account.passId ? cardDetails(account.passId) : {}) } : null }, { headers: { "Cache-Control": "no-store" } });
}
