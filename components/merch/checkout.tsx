"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { ArrowLeft, Loader2, Lock, MapPin, Mail, ExternalLink, CheckCircle2 } from "lucide-react";
import { merch, productById, colourById, inkById, sgd, usd, usdFor } from "@/lib/merch/config";
import { quote, designExtras, inksFor } from "@/lib/merch/rules";
import { SG_PHONE } from "@/lib/merch/schema";
import { GarmentPreview, useOutline, useTextShapes, preloadFonts } from "@/components/merch/preview";
import { load, clearDraft, type Draft, type Me } from "@/components/merch/draft";
import type { UploadPreview } from "@/components/merch/studio";

// Our own checkout page: details and pickup on the left, Stripe's Payment Element (card, Apple Pay,
// Google Pay, PayNow) embedded in the form, and the order summary on the right. Card details go
// straight from the browser to Stripe; the server sets the amount.

let stripePromise: Promise<Stripe | null> | null = null;
const getStripe = () => (stripePromise ??= process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) : Promise.resolve(null));

type Existing = { ref: string; total: number; product?: string; colour?: string; size: string; qty: number; name: string };

export function Checkout() {
  const [me, setMe] = useState<Me | null>(null);
  const [draft, setDraft] = useState<{ d: Draft; up: Record<string, UploadPreview> } | null>(null);
  const [existing, setExisting] = useState<Existing | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    preloadFonts();
    const raw = new URLSearchParams(location.search).get("ref");
    const existingRef = raw && /^[A-Z]+-\d{4,}$/i.test(raw) ? raw.toUpperCase() : null;
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then(async (j) => {
      const next = existingRef ? `/merch/checkout?ref=${existingRef}` : "/merch/checkout";
      if (!j.signedIn) { location.replace(`/join?next=${encodeURIComponent(next)}`); return; }
      const a = j.account;
      setMe({ signedIn: true, email: j.email, first: a?.firstName, last: a?.lastName, grade: a?.grade });
      if (existingRef) {
        const r = await fetch(`/api/merch/orders/${encodeURIComponent(existingRef)}`, { cache: "no-store" });
        const o = await r.json().catch(() => ({}));
        if (!r.ok || !o.ok) { setProblem(o.error || "We couldn’t find that order."); return; }
        if (o.order.status !== "pending_payment") { location.replace(`/merch/order/${existingRef}`); return; }
        setExisting({ ref: o.order.ref, total: o.order.total, product: o.order.product, colour: o.order.colour, size: o.order.size, qty: o.order.qty, name: o.order.name });
      } else {
        const saved = load();
        if (!saved) { setProblem("Your bag is empty. Design something first."); return; }
        setDraft({ d: saved.d, up: saved.up });
      }
    }).catch(() => setProblem("No connection. Check your internet and reload."));
  }, []);

  const total = existing?.total ?? (draft ? quote(draft.d.productId, draft.d.qty, false, designExtras(draft.d.layers)).total : 0);
  const options = useMemo(() => ({
    mode: "payment" as const, amount: Math.max(50, total), currency: "sgd",
    appearance: {
      theme: "stripe" as const,
      variables: { colorPrimary: "#111114", colorText: "#111114", colorDanger: "#dc2626", borderRadius: "6px", fontSizeBase: "16px", spacingUnit: "4px" },
      rules: { ".Input": { boxShadow: "none", border: "1px solid #d4d4d4" }, ".Input:focus": { border: "1px solid #111114", boxShadow: "none" }, ".Tab": { boxShadow: "none" } },
    },
  }), [total]);

  return (
    <div className="min-h-svh bg-white text-black">
      <header className="border-b border-neutral-200">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-4 md:px-8">
          <Link href="/merch" className="inline-flex items-center gap-2 text-sm hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />Back to the shop</Link>
          <p className="text-base font-semibold">GIIS Robotics · Checkout</p>
          <p className="inline-flex items-center gap-1.5 text-xs text-neutral-500"><Lock className="size-3.5" aria-hidden="true" /><span className="hidden sm:inline">Secure checkout</span></p>
        </div>
      </header>

      {problem ? (
        <div className="mx-auto max-w-md px-4 py-24 text-center"><p className="text-lg font-medium">{problem}</p><Link href="/merch" className="mt-6 inline-flex h-12 items-center rounded-full bg-black px-6 text-sm font-medium text-white">Go to the shop</Link></div>
      ) : !me || (!draft && !existing) ? (
        <div className="grid place-items-center py-32 text-sm text-neutral-500"><span className="inline-flex items-center gap-2"><Loader2 className="size-4 animate-spin" aria-hidden="true" />Getting your order ready…</span></div>
      ) : merch.payments.provider === "hcb" ? (
        <HcbForm me={me} draft={draft} existing={existing} total={total} />
      ) : !process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ? (
        <p className="mx-auto max-w-md px-4 py-24 text-center">Online payment isn’t switched on yet. Your design is saved; come back soon.</p>
      ) : (
        <Elements stripe={getStripe()} options={options}>
          <Form me={me} draft={draft} existing={existing} total={total} />
        </Elements>
      )}
    </div>
  );
}

function Form({ me, draft, existing, total }: { me: Me; draft: { d: Draft; up: Record<string, UploadPreview> } | null; existing: Existing | null; total: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const [fullName, setFullName] = useState([me.first, me.last].filter(Boolean).join(" "));
  const [phone, setPhone] = useState("");
  const [grade, setGrade] = useState(me.grade ? `Grade ${me.grade}` : "");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ref, setRef] = useState<string | null>(existing?.ref ?? null);
  const phoneOk = SG_PHONE.test(phone.trim());

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setErr("");
    if (!existing) {
      if (fullName.trim().length < 2) return setErr("Add your full name.");
      if (!phoneOk) return setErr("Use a Singapore mobile number, like 9123 4567.");
      if (!grade.trim()) return setErr("Add your class or grade.");
    }
    if (!terms) return setErr("Tick the box to agree to the terms.");
    setBusy(true);
    try {
      const sub = await elements.submit();
      if (sub.error) { setErr(sub.error.message || "Check your payment details."); return; }
      // Create the order once; if a payment attempt fails, retries reuse the same order and intent.
      let secret: string | null = null, orderRef = ref;
      if (!orderRef && draft) {
        const d = draft.d;
        const ink = inksFor(colourById(d.colourId)!.hex).find((i) => i.id === d.inkId) ?? inksFor(colourById(d.colourId)!.hex)[0];
        const design = { ...d, inkId: ink?.id ?? d.inkId, layers: d.layers.filter((l) => l.t !== "text" || l.text.trim()) };
        const r = await fetch("/api/merch/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ design, customer: { fullName, phone, grade }, fulfilment: "pickup", terms }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) { setErr(j.error || "Something went wrong. Try again."); return; }
        orderRef = j.ref; setRef(j.ref); secret = j.clientSecret;
        clearDraft();
      }
      if (!secret && orderRef) {
        const r = await fetch(`/api/merch/orders/${orderRef}/pay`, { method: "POST" });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) { setErr(j.error || "Couldn’t start the payment. Try again."); return; }
        secret = j.clientSecret;
      }
      if (!secret || !orderRef) { setErr("Couldn’t start the payment. Try again."); return; }
      const back = `${location.origin}/merch/order/${orderRef}`;
      const res = await stripe.confirmPayment({ elements, clientSecret: secret, confirmParams: { return_url: back, receipt_email: me.email }, redirect: "if_required" });
      if (res.error) { setErr(res.error.message || "The payment didn’t go through. Try again or use another card."); return; }
      location.assign(`${back}?payment_intent=${res.paymentIntent.id}`);
    } catch { setErr("No connection. Check your internet and try again."); } finally { setBusy(false); }
  }

  const field = "mt-1.5 h-12 w-full rounded-md border border-neutral-300 px-3 text-base font-normal outline-none focus:border-black";
  return (
    <form onSubmit={pay} noValidate className="mx-auto grid max-w-[1120px] gap-10 px-4 py-8 md:px-8 lg:grid-cols-[1fr_400px] lg:gap-14">
      <div className="flex flex-col gap-8">
        <section aria-labelledby="c1">
          <h2 id="c1" className="text-lg font-semibold">Contact</h2>
          <p className="mt-2 flex items-center gap-2 text-sm"><Mail className="size-4 text-neutral-500" aria-hidden="true" />{me.email}</p>
          <p className="mt-1 text-xs text-neutral-500">Your receipt and order updates go here.</p>
        </section>

        {!existing && (
          <section aria-labelledby="c2">
            <h2 id="c2" className="text-lg font-semibold">Your details</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">Full name<input className={field} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" /></label>
              <label className="text-sm font-medium">Mobile number<input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="9123 4567" aria-invalid={!!phone && !phoneOk} /></label>
              <label className="text-sm font-medium">Class or grade<input className={field} value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Grade 9" /></label>
            </div>
          </section>
        )}

        <section aria-labelledby="c3">
          <h2 id="c3" className="text-lg font-semibold">Pickup</h2>
          <div className="mt-3 flex gap-3 rounded-lg border-2 border-black p-4 text-sm"><MapPin className="size-5 shrink-0" aria-hidden="true" /><div><p className="font-medium">Collect at school · free</p><p className="text-neutral-600">{merch.fulfilment.pickupLocation}</p><p className="mt-1 text-neutral-600">Ready in {merch.leadTime} after payment. We email you when it is.</p></div></div>
        </section>

        <section aria-labelledby="c4">
          <h2 id="c4" className="text-lg font-semibold">Payment</h2>
          <p className="mt-1 text-xs text-neutral-500">Card, Apple Pay, Google Pay or PayNow. Payments are handled by Stripe; we never see your card.</p>
          <div className="mt-3"><PaymentElement options={{ layout: "tabs" }} /></div>
        </section>

        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-black" />
          <span>It’s made to order, so there are <b>no refunds once it goes to the printer</b>, and it takes {merch.leadTime}. Any artwork is mine or I have the right to use it, and the crew may decline a design that can’t be printed.</span>
        </label>

        <div>
          <p role="alert" className="min-h-5 text-sm text-red-600">{err}</p>
          <button type="submit" disabled={busy || !stripe} className="mt-2 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-black text-base font-medium text-white hover:bg-neutral-800 disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}Pay {sgd(total)}
          </button>
          <p className="mt-3 text-center text-xs text-neutral-500">{merch.gstNote}</p>
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start" aria-label="Order summary">
        <div className="rounded-xl bg-neutral-50 p-5">
          <h2 className="text-lg font-semibold">Order summary</h2>
          {draft ? <DraftSummary d={draft.d} up={draft.up} total={total} /> : existing && (
            <div className="mt-4 text-sm"><p className="font-medium">{existing.qty} × {existing.product}</p><p className="text-neutral-600">{existing.colour} · {existing.size}{existing.name ? ` · “${existing.name}”` : ""}</p><p className="mt-1 text-xs text-neutral-500">Order {existing.ref}</p>
              <div className="mt-4 flex justify-between border-t border-neutral-200 pt-4 text-base font-semibold"><span>Total</span><span>{sgd(existing.total)}</span></div></div>
          )}
        </div>
      </aside>
    </form>
  );
}

// HCB (Hack Club) checkout: our own details form places the order, then the club's HCB payment page,
// already filled in with the amount, the buyer and the order reference, opens inside the same page.
// HCB does not tell us when a payment lands, so the crew marks the order paid in /merch/admin.
function HcbForm({ me, draft, existing, total }: { me: Me; draft: { d: Draft; up: Record<string, UploadPreview> } | null; existing: Existing | null; total: number }) {
  const [fullName, setFullName] = useState([me.first, me.last].filter(Boolean).join(" "));
  const [phone, setPhone] = useState("");
  const [grade, setGrade] = useState(me.grade ? `Grade ${me.grade}` : "");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ref, setRef] = useState<string | null>(existing?.ref ?? null);
  const [payUrl, setPayUrl] = useState<string | null>(null);
  const phoneOk = SG_PHONE.test(phone.trim());
  const ready = !!existing || (fullName.trim().length >= 2 && phoneOk && !!grade.trim());
  const locked = !!payUrl;

  // One page: once the details are filled in and the terms ticked, the order is saved and the HCB
  // payment form (already filled in for this order) appears in the Payment section below.
  async function showPayment() {
    if (busy || locked) return;
    setErr("");
    if (!existing) {
      if (fullName.trim().length < 2) return setErr("Add your full name.");
      if (!phoneOk) return setErr("Use a Singapore mobile number, like 9123 4567.");
      if (!grade.trim()) return setErr("Add your class or grade.");
    }
    if (!terms) return setErr("Tick the box to agree to the terms.");
    setBusy(true);
    try {
      let url: string | null = null, orderRef = ref;
      if (!orderRef && draft) {
        const d = draft.d;
        const ink = inksFor(colourById(d.colourId)!.hex).find((i) => i.id === d.inkId) ?? inksFor(colourById(d.colourId)!.hex)[0];
        const design = { ...d, inkId: ink?.id ?? d.inkId, layers: d.layers.filter((l) => l.t !== "text" || l.text.trim()) };
        const r = await fetch("/api/merch/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ design, customer: { fullName, phone, grade }, fulfilment: "pickup", terms }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) { setErr(j.error || "Something went wrong. Try again."); return; }
        orderRef = j.ref; setRef(j.ref); url = j.payUrl;
        clearDraft();
      }
      if (!url && orderRef) {
        const r = await fetch(`/api/merch/orders/${orderRef}/pay`, { method: "POST" });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) { setErr(j.error || "Couldn’t open the payment form. Try again."); return; }
        url = j.payUrl;
      }
      if (!url) { setErr("Couldn’t open the payment form. Try again."); return; }
      setPayUrl(url);
    } catch { setErr("No connection. Check your internet and try again."); } finally { setBusy(false); }
  }

  const field = "mt-1.5 h-12 w-full rounded-md border border-neutral-300 px-3 text-base font-normal outline-none focus:border-black disabled:bg-neutral-50 disabled:text-neutral-500";
  const usdTotal = usdFor(total);

  return (
    <div className="mx-auto grid max-w-[1120px] gap-10 px-4 py-8 md:px-8 lg:grid-cols-[1fr_400px] lg:gap-14">
      <div className="flex flex-col gap-8">
        <section aria-labelledby="c1">
          <h2 id="c1" className="text-lg font-semibold">Contact</h2>
          <p className="mt-2 flex items-center gap-2 text-sm"><Mail className="size-4 text-neutral-500" aria-hidden="true" />{me.email}</p>
          <p className="mt-1 text-xs text-neutral-500">Order updates go here.</p>
        </section>

        {!existing && (
          <section aria-labelledby="c2">
            <h2 id="c2" className="text-lg font-semibold">Your details</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">Full name<input className={field} value={fullName} disabled={locked} onChange={(e) => setFullName(e.target.value)} autoComplete="name" /></label>
              <label className="text-sm font-medium">Mobile number<input className={field} value={phone} disabled={locked} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="9123 4567" aria-invalid={!!phone && !phoneOk} /></label>
              <label className="text-sm font-medium">Class or grade<input className={field} value={grade} disabled={locked} onChange={(e) => setGrade(e.target.value)} placeholder="Grade 9" /></label>
            </div>
          </section>
        )}

        <section aria-labelledby="c3">
          <h2 id="c3" className="text-lg font-semibold">Pickup</h2>
          <div className="mt-3 flex gap-3 rounded-lg border-2 border-black p-4 text-sm"><MapPin className="size-5 shrink-0" aria-hidden="true" /><div><p className="font-medium">Collect at school · free</p><p className="text-neutral-600">{merch.fulfilment.pickupLocation}</p><p className="mt-1 text-neutral-600">Ready in {merch.leadTime} after payment. We email you when it is.</p></div></div>
        </section>

        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={terms} disabled={locked} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-black" />
          <span>It’s made to order, so there are <b>no refunds once it goes to the printer</b>, and it takes {merch.leadTime}. Any artwork is mine or I have the right to use it, and the crew may decline a design that can’t be printed.</span>
        </label>

        <section aria-labelledby="c4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="c4" className="text-lg font-semibold">Payment</h2>
            {ref && <p className="flex items-center gap-1.5 text-xs font-medium text-green-700"><CheckCircle2 className="size-3.5" aria-hidden="true" />Order {ref} saved</p>}
          </div>
          <p className="mt-1 text-sm text-neutral-600">Pay {usd(usdTotal)} by card through Hack Club (HCB), which holds the club’s money. HCB charges in US dollars ({sgd(total)} converted); your bank does the rest.</p>

          {payUrl ? (
            <>
              <div className="mt-3 overflow-hidden rounded-xl border border-neutral-300 bg-white">
                <iframe src={payUrl} title={`Pay for order ${ref} on HCB`} className="h-[1050px] w-full" allow="payment" />
              </div>
              <p className="mt-3 text-xs text-neutral-500">Keep “Merch order {ref}” in the message and “I’m receiving goods” ticked. Form not showing? <a href={payUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-black underline underline-offset-4">Open it in a new tab<ExternalLink className="size-3" aria-hidden="true" /></a></p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-50 p-4 text-sm">
                <p className="text-neutral-600">Paid? The crew confirms it within a day and emails you.</p>
                <Link href={`/merch/order/${ref}`} className="inline-flex h-11 items-center rounded-full bg-black px-5 text-sm font-medium text-white hover:bg-uv">Done, see my order</Link>
              </div>
            </>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-neutral-300 p-5">
              <p role="alert" className="min-h-5 text-sm text-red-600">{err}</p>
              <button type="button" onClick={showPayment} disabled={busy} className={`flex h-14 w-full items-center justify-center gap-2 rounded-full text-base font-medium text-white disabled:opacity-60 ${ready && terms ? "bg-black hover:bg-uv" : "bg-neutral-400"}`}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}Pay {usd(usdTotal)}
              </button>
              <p className="mt-2 text-center text-xs text-neutral-500">The card form opens right here. {merch.gstNote}</p>
            </div>
          )}
        </section>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start" aria-label="Order summary">
        <div className="rounded-xl bg-neutral-50 p-5">
          <h2 className="text-lg font-semibold">Order summary</h2>
          {draft ? <DraftSummary d={draft.d} up={draft.up} total={total} /> : existing && (
            <div className="mt-4 text-sm"><p className="font-medium">{existing.qty} × {existing.product}</p><p className="text-neutral-600">{existing.colour} · {existing.size}{existing.name ? ` · “${existing.name}”` : ""}</p>
              <div className="mt-4 flex justify-between border-t border-neutral-200 pt-4 text-base font-semibold"><span>Total</span><span>{sgd(total)}</span></div></div>
          )}
          <p className="mt-3 flex justify-between text-sm text-neutral-600"><span>Charged on HCB</span><span className="font-medium text-black">{usd(usdTotal)}</span></p>
        </div>
      </aside>
    </div>
  );
}

function DraftSummary({ d, up, total }: { d: Draft; up: Record<string, UploadPreview>; total: number }) {
  const p = productById(d.productId)!, c = colourById(d.colourId)!;
  const ink = inksFor(c.hex).find((i) => i.id === d.inkId) ?? inksFor(c.hex)[0] ?? inkById(d.inkId)!;
  const outline = useOutline(d.fontId, d.name ? (d.nameCase === "upper" ? d.name.trim().toUpperCase() : d.name.trim()) : "");
  const texts = useTextShapes(d.layers);
  const assets = useMemo(() => ({ hrefs: Object.fromEntries(Object.entries(up).map(([k, v]) => [k, v.href])), texts }), [up, texts]);
  const q = quote(d.productId, d.qty, false, designExtras(d.layers));
  const ex = designExtras(d.layers);
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-2">
        {(["front", "back"] as const).map((side) => (
          <div key={side} className="rounded-md bg-white"><GarmentPreview kind={p.kind} side={side} garment={c.hex} ink={ink.hex} name={outline} layers={d.layers} assets={assets} label={`${p.name}, ${side}`} /></div>
        ))}
      </div>
      <div className="mt-4 text-sm">
        <p className="font-medium">{d.qty} × {p.name}</p>
        <p className="text-neutral-600">{c.name} · Size {d.size}</p>
        <p className="text-neutral-600">Club logo on the front{d.name ? ` · “${d.name.trim()}” on the back` : ""}{d.layers.length ? ` · your design${ex.sleeves ? ` (back + ${ex.sleeves} sleeve${ex.sleeves > 1 ? "s" : ""})` : ""}` : ""}</p>
      </div>
      <dl className="mt-4 flex flex-col gap-1.5 border-t border-neutral-200 pt-4 text-sm">
        <div className="flex justify-between"><dt>{d.qty} × {sgd(q.unit)}</dt><dd>{sgd(q.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Pickup</dt><dd>Free</dd></div>
        <div className="mt-2 flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold"><dt>Total</dt><dd>{sgd(total)}</dd></div>
      </dl>
    </div>
  );
}
