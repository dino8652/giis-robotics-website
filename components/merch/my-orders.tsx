"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { sgd } from "@/lib/merch/config";

type Row = { ref: string; createdAt: string; status: string; statusLabel: string; product?: string; colour?: string; size: string; qty: number; name: string; total: number };

// "My orders" on the account page: each merch order and where it's at.
export function MyOrders() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { fetch("/api/merch/orders", { cache: "no-store" }).then((r) => r.json()).then((j) => setRows(j.orders || [])).catch(() => setRows([])); }, []);

  return (
    <section id="orders" className="scroll-mt-24 border border-ink bg-paper p-6" aria-labelledby="orders-h">
      <div className="flex items-center justify-between gap-4">
        <h2 id="orders-h" className="font-display text-2xl font-black tracking-tight">My orders</h2>
        <Link href="/merch" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline underline-offset-4 hover:text-uv"><ShoppingBag className="size-4" aria-hidden="true" />Merch</Link>
      </div>
      {rows === null ? <p className="mt-4 text-sm text-ink-3">Loading…</p> : rows.length === 0 ? (
        <p className="mt-4 text-sm text-ink-3">No orders yet. A hoodie with your name on the back is a good start.</p>
      ) : (
        <ul className="mt-4 divide-y divide-rule border-y border-rule">
          {rows.map((o) => (
            <li key={o.ref}>
              <Link href={`/merch/order/${o.ref}`} className="flex flex-wrap items-baseline justify-between gap-2 py-3 hover:text-uv">
                <span><span className="font-mono font-bold">{o.ref}</span> <span className="text-sm">{o.qty} × {o.product}, {o.colour}, {o.size} · “{o.name}”</span></span>
                <span className="text-sm"><span className={o.status === "pending_payment" ? "font-semibold text-uv" : ""}>{o.statusLabel}</span> · {sgd(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
