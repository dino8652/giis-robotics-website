"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Download, FileArchive, Loader2, Printer, RefreshCw, Check, X } from "lucide-react";
import { merch, sgd, productById, colourById, inkById, fontById } from "@/lib/merch/config";
import type { Order } from "@/lib/merch/store";
import type { Status } from "@/lib/merch/schema";

const STATUSES: Status[] = ["pending_payment", "paid", "sent_to_printer", "ready_for_pickup", "collected", "cancelled"];
const LABEL: Record<Status, string> = { pending_payment: "Pending payment", paid: "Paid", sent_to_printer: "Sent to printer", ready_for_pickup: "Ready for pickup", collected: "Collected", cancelled: "Cancelled" };
// The usual next step for each status.
const NEXT: Partial<Record<Status, Status>> = { pending_payment: "paid", paid: "sent_to_printer", sent_to_printer: "ready_for_pickup", ready_for_pickup: "collected" };
const NEXT_LABEL: Partial<Record<Status, string>> = { paid: "Mark paid", sent_to_printer: "Mark sent to printer", ready_for_pickup: "Mark ready for pickup", collected: "Mark collected" };

type Data = { orders: Order[]; counts: Record<Status, number>; totals: { orders: number; items: number; revenue: number; printerCost: number; margin: number; pending: number } };

export function MerchAdmin({ me }: { me: string }) {
  const [filter, setFilter] = useState<Status | "all">("pending_payment");
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    let live = true;
    fetch(`/api/merch/admin/orders${filter === "all" ? "" : `?status=${filter}`}`, { cache: "no-store" })
      .then(async (r) => { if (!live) return; if (!r.ok) { setErr("Couldn’t load orders."); return; } setErr(""); setData(await r.json()); })
      .catch(() => live && setErr("No connection."));
    return () => { live = false; };
  }, [filter, tick]);

  const t = data?.totals;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-sm text-uv">Merch admin · {me}</p>
          <h1 className="mt-2 font-display text-[clamp(2.4rem,5vw,4rem)] font-black leading-[0.9] tracking-[-0.04em]">Orders</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => load()} className="btn btn-line"><RefreshCw className="size-4" aria-hidden="true" />Refresh</button>
          <a href="/api/merch/admin/export" className="btn btn-line"><Download className="size-4" aria-hidden="true" />CSV</a>
          <Link href="/merch" className="btn btn-line">Shop</Link>
        </div>
      </div>

      {t && (
        <dl className="mt-8 grid grid-cols-2 border-l border-t border-ink sm:grid-cols-5">
          {[["Paid orders", String(t.orders)], ["Items", String(t.items)], ["Revenue", sgd(t.revenue)], ["Printer cost", sgd(t.printerCost)], ["Margin", sgd(t.margin)]].map(([k, v]) => (
            <div key={k} className="border-b border-r border-ink p-4"><dt className="text-xs text-ink-3">{k}</dt><dd className="mt-1 font-display text-2xl font-black">{v}</dd></div>
          ))}
        </dl>
      )}
      {t && t.pending > 0 && <p className="mt-2 text-sm text-ink-3">Plus {sgd(t.pending)} waiting for payment (not counted).</p>}

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className={`min-h-10 border px-3 text-sm ${filter === s ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`}>
            {s === "all" ? "All" : LABEL[s]}{data && s !== "all" ? ` (${data.counts[s]})` : ""}
          </button>
        ))}
      </div>

      {err && <p role="alert" className="mt-4 text-red-600">{err}</p>}
      {!data ? <p className="mt-8 text-ink-3"><Loader2 className="inline size-4 animate-spin" aria-hidden="true" /> Loading…</p> : data.orders.length === 0 ? (
        <p className="mt-8 text-ink-3">No orders here.</p>
      ) : (
        <div className="mt-6 overflow-x-auto border border-ink">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-sheet"><tr className="border-b border-ink">{["Ref", "Placed", "Buyer", "Item", "Name", "Total", "Status", ""].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.ref} className="border-b border-rule align-top">
                  <td className="px-3 py-2 font-mono font-bold">{o.ref}</td>
                  <td className="px-3 py-2 text-ink-3">{new Date(o.createdAt).toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short" })}</td>
                  <td className="px-3 py-2">{o.customer.fullName}<span className="block text-ink-3">{o.customer.grade} · {o.customer.phone}</span><span className="block text-ink-3">{o.email}</span></td>
                  <td className="px-3 py-2">{o.design.qty} × {productById(o.design.productId)?.short}, {colourById(o.design.colourId)?.name}, {o.design.size}</td>
                  <td className="px-3 py-2 font-mono">{o.design.name}</td>
                  <td className="px-3 py-2 font-semibold">{sgd(o.pricing.total)}{o.payment.paymentIntent && <span className="block text-xs font-normal text-uv">Stripe</span>}</td>
                  <td className="px-3 py-2">{LABEL[o.status]}</td>
                  <td className="px-3 py-2 text-right"><button type="button" onClick={() => setOpen(o.ref)} className="min-h-10 border border-ink px-3 font-medium hover:bg-ink hover:text-paper">Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <OrderPanel refId={open} onClose={() => setOpen(null)} onChange={load} />}
    </div>
  );
}

function OrderPanel({ refId, onClose, onChange }: { refId: string; onClose: () => void; onChange: () => void }) {
  const [d, setD] = useState<{ order: Order; sheet: string; files: { name: string; href: string }[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");

  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    let live = true;
    fetch(`/api/merch/admin/orders/${refId}`, { cache: "no-store" }).then(async (r) => { if (live && r.ok) setD(await r.json()); }).catch(() => {});
    return () => { live = false; };
  }, [refId, tick]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);

  async function move(status: Status) {
    if (status === "cancelled" && !confirm(`Cancel ${refId}? The buyer isn’t emailed, and a Stripe payment isn’t refunded automatically: refund it in the Stripe dashboard.`)) return;
    setBusy(true); setMsg("");
    const r = await fetch(`/api/merch/admin/orders/${refId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    setBusy(false);
    if (!r.ok) { setMsg("Couldn’t update. Try again."); return; }
    setMsg(status === "paid" || status === "ready_for_pickup" ? `Now ${LABEL[status].toLowerCase()}. The buyer has been emailed.` : `Now ${LABEL[status].toLowerCase()}.`);
    load(); onChange();
  }
  async function copy() {
    if (!d) return;
    try { await navigator.clipboard.writeText(d.sheet); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setMsg("Copy failed. Select the sheet text instead."); }
  }

  const o = d?.order;
  const next = o ? NEXT[o.status] : undefined;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label={`Order ${refId}`} className="h-full w-full max-w-2xl overflow-y-auto border-l border-ink bg-paper p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-4xl font-black tracking-tight">{refId}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center border border-ink"><X className="size-5" /></button>
        </div>
        {!o ? <p className="mt-6 text-ink-3">Loading…</p> : (
          <>
            <p className="mt-2 text-sm">{LABEL[o.status]} · {o.customer.fullName} · {o.customer.grade} · {o.customer.phone} · {o.email}</p>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-t border-ink pt-4 text-sm">
              <dt className="text-ink-3">Item</dt><dd>{o.design.qty} × {productById(o.design.productId)?.name}, {colourById(o.design.colourId)?.name}, {o.design.size}</dd>
              <dt className="text-ink-3">Back</dt><dd><span className="font-mono">{o.design.name}</span> · {fontById(o.design.fontId)?.name} · {inkById(o.design.inkId)?.name}{o.print ? ` · ${o.print.backWidthCm} × ${o.print.backHeightCm} cm` : ""}</dd>
              <dt className="text-ink-3">Money</dt><dd>{sgd(o.pricing.total)} paid by buyer · {sgd(o.pricing.printerCost)} to {merch.printer}</dd>
              <dt className="text-ink-3">Getting it</dt><dd>{o.fulfilment === "pickup" ? "Pickup" : `Delivery: ${o.address}`}</dd>
              {o.payment.paymentIntent && <><dt className="text-ink-3">Payment</dt><dd><a className="underline" href={`https://dashboard.stripe.com/payments/${o.payment.paymentIntent}`} target="_blank" rel="noopener">Stripe payment ↗</a></dd></>}
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              {next && <button type="button" disabled={busy} onClick={() => move(next)} className="btn">{busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}{NEXT_LABEL[next]}</button>}
              {o.status !== "cancelled" && o.status !== "collected" && <button type="button" disabled={busy} onClick={() => move("cancelled")} className="btn btn-line">Cancel order</button>}
            </div>
            <p role="status" className="mt-2 min-h-5 text-sm text-uv">{msg}</p>

            <section className="mt-6 border border-ink bg-sheet p-4" aria-labelledby="sheet-h">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id="sheet-h" className="flex items-center gap-2 font-semibold"><Printer className="size-4" aria-hidden="true" />Send to printer</h3>
                <div className="flex gap-2">
                  <button type="button" onClick={copy} className="btn btn-line min-h-10 text-sm">{copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copied ? "Copied" : "Copy order sheet"}</button>
                  <a href={`/api/merch/admin/orders/${o.ref}/zip`} className="btn min-h-10 text-sm"><FileArchive className="size-4" aria-hidden="true" />Download files ZIP</a>
                </div>
              </div>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap border border-rule bg-white p-3 font-mono text-xs">{d.sheet}</pre>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {d.files.filter((f) => f.name.startsWith("mockup")).map((f) => <img key={f.name} src={f.href} alt={`${o.ref} ${f.name.replace(/\..+$/, "").replace("-", " ")}`} className="w-full border border-rule bg-white" loading="lazy" />)}
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">{d.files.map((f) => <li key={f.name}><a className="underline" href={`${f.href}?download`}>{f.name}</a></li>)}</ul>
            </section>

            <h3 className="mt-6 font-semibold">History</h3>
            <ol className="mt-2 space-y-1 text-sm">{o.history.map((h, i) => <li key={i}><span className="font-mono text-ink-3">{new Date(h.at).toLocaleString("en-SG", { dateStyle: "medium", timeStyle: "short" })}</span> {LABEL[h.status]} <span className="text-ink-3">by {h.by}</span></li>)}</ol>
          </>
        )}
      </aside>
    </div>
  );
}
