import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { session } from "@/lib/auth";
import { isAdminEmail } from "@/lib/merch/admin";
import { MerchAdmin } from "@/components/merch/admin";

export const metadata: Metadata = { title: "Merch admin", robots: { index: false, follow: false } };

// Crew only: Club Pass accounts in MERCH_ADMIN_EMAILS. Every API behind this page checks again.
async function Gate() {
  await connection(); // per-request: depends on who is signed in
  const s = await session();
  if (!s) redirect(`/join?next=${encodeURIComponent("/merch/admin")}`);
  if (!isAdminEmail(s.email)) notFound();
  return <MerchAdmin me={s.email} />;
}

export default function AdminPage() {
  return (
    <main id="main" className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] py-10">
      <Suspense fallback={<p className="text-ink-3">Checking access…</p>}><Gate /></Suspense>
    </main>
  );
}
