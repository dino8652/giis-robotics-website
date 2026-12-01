import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { site, navEvents } from "@/lib/content";
import { getAccount } from "@/lib/newsletter";
import { readPassToken, cardDetails } from "@/lib/pass";
import { session } from "@/lib/auth";
import Link from "next/link";
import { SiteNav } from "@/components/site/nav";
import { ClubPass } from "@/components/site/auth";
import { CheckIn } from "@/components/site/check-in";

export const metadata: Metadata = { title: "Club Pass", robots: { index: false } };

const ROLE_LABEL: Record<string, string> = { student: "Student", parent: "Parent", teacher: "Teacher", alumni: "Alumni", other: "Club" };
const EVENT_NAMES: Record<string, string> = { rwcc: "RWCC Circuit Cruisers", pinnacle: "The Pinnacle Event", workshop: "Workshop" };

// What a scanner sees: whether the pass is real, who holds it, and (for crew) a check-in panel.
export default function PassPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main id="main" className="grid min-h-[60vh] place-items-center text-ink-3">Checking pass…</main>}>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <PassBody params={params} />
    </Suspense>
  );
}

// Anyone who scans a pass sees only that it is valid, a first name and initial, and the tier.
// Full details (card number, AUTH code, grade, check-in history) are for signed-in crew and the holder.
async function PassBody({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const t = readPassToken(token);
  const a = t ? await getAccount(t.email) : null;
  const valid = !!a && !!t && a.passId === t.passId;
  const s = await session();
  const viewer = s ? await getAccount(s.email) : null;
  const full = valid && !!a && (viewer?.tier === "crew" || viewer?.email === a.email);
  const since = a?.passIssued ? new Date(a.passIssued).toLocaleDateString("en-SG", { month: "short", year: "numeric" }).toUpperCase() : undefined;
  const card = full && a ? cardDetails(a.passId) : null;
  const role = a?.tier === "crew" ? "Club crew" : a?.role ? ROLE_LABEL[a.role] : undefined;
  const shown = a ? (full ? `${a.firstName} ${a.lastName}`.trim() : `${a.firstName}${a.lastName ? ` ${a.lastName[0]}.` : ""}`) : "";

  return (
    <main id="main" className="mx-auto grid max-w-[1100px] items-start gap-10 px-[clamp(16px,3vw,40px)] pb-24 pt-12 lg:grid-cols-[1.1fr_1fr]">
      {valid && a ? (
        <>
          <ClubPass name={shown} role={full ? a.role : null} grade={full ? a.grade : null} memberId={a.passId} finish={a.finish} emblem={a.emblem} since={since} token={token} tier={a.tier} cardNo={card?.cardNo} auth={card?.auth} validThru={card?.validThru} />
          <div>
            <p className="inline-flex items-center gap-2 border border-[#0f8a4c] bg-[#e7f7ee] px-3 py-1.5 font-semibold text-[#0b6b3b]"><BadgeCheck className="size-5" aria-hidden="true" /> Valid Club Pass</p>
            <h1 className="mt-5 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-black leading-[0.9] tracking-[-0.04em]">{shown}</h1>
            <dl className="mt-6 grid grid-cols-2 gap-px border border-ink/15 bg-ink/15">
              {(full
                ? [["Card number", card?.cardNo || ""], ["Auth code", card?.auth || ""], ["Pass", a.passId], ["Valid thru", card?.validThru || ""], ["Tier", a.tier === "crew" ? "Crew" : "Member"], ["Reading as", `${role || "—"}${a.role === "student" && a.grade ? ` · G${a.grade}` : ""}`]]
                : [["Pass", a.passId], ["Tier", a.tier === "crew" ? "Crew" : "Member"]]
              ).map(([k, v]) => (
                <div key={k} className="bg-paper p-4"><dt className="text-sm text-ink-3">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>
              ))}
            </dl>
            {full ? (
              <>
                <h2 className="mt-8 font-display text-2xl font-black tracking-[-0.02em]">Check-ins</h2>
                {a.checkins.length ? (
                  <ul className="mt-3 grid gap-2">{a.checkins.map((c) => { const [e, d] = c.split("@"); return <li key={c} className="flex justify-between border-b border-ink/10 pb-2"><span className="font-semibold">{EVENT_NAMES[e] || e}</span><span className="text-ink-3">{d}</span></li>; })}</ul>
                ) : <p className="mt-2 text-ink-2">No events yet.</p>}
                <CheckIn token={token} initial={a.checkins} />
              </>
            ) : (
              <p className="mt-6 text-ink-2">Club crew: <Link href="/join" className="link">sign in</Link> to see full details and check this person in.</p>
            )}
          </div>
        </>
      ) : (
        <div className="lg:col-span-2">
          <p className="inline-flex items-center gap-2 border border-[#c0262d] bg-[#fdecec] px-3 py-1.5 font-semibold text-[#9c1c22]"><ShieldAlert className="size-5" aria-hidden="true" /> Not a valid pass</p>
          <h1 className="mt-5 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-black leading-[0.9] tracking-[-0.04em]">This pass doesn’t check out.</h1>
          <p className="mt-4 max-w-xl text-lg text-ink-2">The code may be damaged, or the pass was replaced. Ask the holder to open their pass from their account page.</p>
        </div>
      )}
    </main>
  );
}
