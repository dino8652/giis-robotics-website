// The order flow on the server: create, generate print files, change status, email the buyer.
import "server-only";
import { merch, sgd, productById, colourById, inkById, fontById } from "@/lib/merch/config";
import { quote, designExtras } from "@/lib/merch/rules";
import { checkDesign, type OrderInput, type Status } from "@/lib/merch/schema";
import { nextRef, saveOrder, updateOrder, getOrder, type Order, type StoredFile } from "@/lib/merch/store";
import { printFiles } from "@/lib/merch/print";
import { saveFile } from "@/lib/merch/files";
import { artKey } from "@/lib/merch/art-store";
import { backLabel } from "@/lib/merch/labels";
export { backLabel };
import { payment } from "@/lib/merch/payment";
import { sendTransactional, emailParts as E } from "@/lib/newsletter";
import { siteUrl } from "@/lib/site-url";

export const STATUS_LABEL: Record<Status, string> = {
  pending_payment: "Waiting for payment",
  paid: "Paid",
  sent_to_printer: "At the printer",
  ready_for_pickup: "Ready for pickup",
  collected: "Collected",
  cancelled: "Cancelled",
};

export async function createOrder(email: string, input: OrderInput): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  const d = checkDesign(input.design);
  if (!d.ok) return d;
  const delivery = input.fulfilment === "delivery";
  if (delivery && !merch.fulfilment.deliveryEnabled) return { ok: false, error: "Delivery isn’t available. Choose pickup." };
  if (delivery && (!input.address || input.address.length < 8)) return { ok: false, error: "Add the delivery address." };
  for (const l of d.design.layers) if (l.t === "image" && !artKey(l.token)) return { ok: false, error: "An uploaded image has expired. Upload it again." };
  const pricing = quote(d.design.productId, d.design.qty, delivery, designExtras(d.design.layers));
  const ref = await nextRef();
  const now = new Date().toISOString();
  const order: Order = {
    ref, email, createdAt: now, status: "pending_payment",
    design: d.design,
    customer: { fullName: input.customer.fullName, phone: input.customer.phone, grade: input.customer.grade },
    fulfilment: input.fulfilment,
    ...(delivery ? { address: input.address } : {}),
    pricing,
    payment: { provider: merch.payments.provider, reference: ref },
    history: [{ status: "pending_payment", at: now, by: email }],
  };
  await saveOrder(order);
  return { ok: true, order };
}

/** Build and store the print files for an order (run after the response, so ordering stays fast). */
export async function attachPrintFiles(ref: string, design: Order["design"]) {
  const { files, back, placements, uploads } = await printFiles(design);
  const stored: StoredFile[] = [];
  for (const f of files) {
    const key = await saveFile(`merch/${ref}/${f.name}`, f.data, f.type);
    if (key) stored.push({ name: f.name, url: key });
  }
  await updateOrder(ref, (o) => ({ ...o, print: { backWidthCm: +back.widthCm.toFixed(1), backHeightCm: +back.heightCm.toFixed(1), files: stored, placements: placements.map((x) => ({ view: x.view, widthCm: x.widthCm, heightCm: x.heightCm, xCm: x.xCm, yCm: x.yCm })), uploads } }));
}

export async function setStatus(ref: string, status: Status, by: string, note?: string) {
  const at = new Date().toISOString();
  const o = await updateOrder(ref, (x) => (x.status === status ? null : { ...x, status, history: [...x.history, { status, at, by, ...(note ? { note } : {}) }] }));
  if (o && (status === "paid" || status === "ready_for_pickup")) await emailStatus(o).catch((e) => console.error("merch status email", e));
  return o;
}

// ---------- the order sheet the printer gets



export function orderSheet(o: Order, fileLinks: { name: string; href: string }[]) {
  const p = productById(o.design.productId)!, c = colourById(o.design.colourId)!, i = inkById(o.design.inkId)!, f = fontById(o.design.fontId)!;
  return [
    `${merch.printer} order: ${o.ref}`,
    `Product: ${p.name} (${p.blurb.replace(/\.$/, "")})`,
    `Colour: ${c.name} (${c.hex})`,
    `Size: ${o.design.size}`,
    `Quantity: ${o.design.qty}`,
    "",
    `FRONT: club logo, ${merch.print.front.widthCm} cm wide. ${merch.print.front.position}.`,
    `BACK (print area ${merch.print.area.widthCm} × ${merch.print.area.heightCm} cm, ${merch.print.area.position}): ${backLabel(o)}.`,
    o.design.name ? `  Name "${o.design.name}" in ${i.name} (${i.hex}), font ${f.name}, ${o.print?.backWidthCm ? `${o.print.backWidthCm} × ${o.print.backHeightCm} cm` : `up to ${merch.print.back.maxWidthCm} × ${merch.print.back.maxHeightCm} cm`}, top of the print area.` : "  No name.",
    ...(["left", "right"] as const).filter((v) => o.design.layers.some((l) => l.view === v)).map((v) => `${merch.views[v].label.toUpperCase()} (print area ${merch.views[v][productById(o.design.productId)!.kind].w / 10} × ${merch.views[v][productById(o.design.productId)!.kind].h / 10} cm): print ${v}-sleeve-print.png at 100%, top of the file towards the shoulder.`),
    o.design.layers.length ? "  Full-colour artwork (DTF/DTG): print each *-print.png (or .svg) at 100%, placed as positioned in the file. CREW: check the artwork before sending." : "",
    "",
    ...(o.print?.placements?.length ? ["", "READY TO PASTE (each *-print-trimmed.png is 300 DPI, cropped to the artwork; place it at this offset from the top-left of its print area):",
      ...o.print.placements.map((p) => `- ${p.view === "back" ? "Back" : p.view === "left" ? "Left sleeve" : "Right sleeve"}: ${p.widthCm} × ${p.heightCm} cm, ${p.xCm} cm from the left, ${p.yCm} cm from the top`)] : []),
    ...(o.print?.uploads?.length ? ["", "UPLOADED IMAGES (print resolution; under 150 DPI may look soft):", ...o.print.uploads.map((u) => `- ${u.name}: ${u.px} px wide printed at ${u.widthCm} cm = ${u.dpi} DPI${u.dpi < 150 ? "  ⚠ low" : ""}`)] : []),
    "",
    "Files (300 DPI, transparent PNG; SVG has the text in outlines):",
    ...fileLinks.map((l) => `- ${l.name}: ${l.href}`),
  ].join("\n");
}

// ---------- emails

const summary = (o: Order) => {
  const p = productById(o.design.productId)!, c = colourById(o.design.colourId)!;
  return `${o.design.qty} × ${p.name}, ${c.name}, size ${o.design.size}, ${backLabel(o)} on the back`;
};

/** Start (or resume) payment for an unpaid order; returns the client secret for the Payment Element. */
export async function startPayment(o: Order) {
  const { id, clientSecret } = await payment.intent(o);
  if (o.payment.intentId !== id) await updateOrder(o.ref, (x) => ({ ...x, payment: { ...x.payment, provider: payment.id, intentId: id } }));
  return clientSecret;
}

/** When the buyer comes back from paying: ask Stripe directly, so the order updates even before the webhook lands. */
export async function confirmFromReturn(o: Order, intentId: string) {
  if (o.status !== "pending_payment" || !/^pi_[A-Za-z0-9]+$/.test(intentId)) return o;
  const r = await payment.check(intentId);
  if (r.ref !== o.ref || !r.paid) return o;
  await markPaidByStripe(o.ref, { amount: r.amount, currency: r.currency, paymentIntent: intentId });
  return (await getOrder(o.ref)) ?? o;
}

/** Called by the Stripe webhook. Only marks paid when the amount and currency match the order. */
export async function markPaidByStripe(ref: string, info: { amount: number | null; currency: string | null; paymentIntent: string | null }) {
  const o = await getOrder(ref);
  if (!o) return { ok: false as const, reason: "no such order" };
  if (o.status !== "pending_payment") return { ok: true as const, reason: "already handled" };
  if (info.currency !== "sgd" || info.amount !== o.pricing.total) return { ok: false as const, reason: `amount mismatch: got ${info.amount} ${info.currency}, expected ${o.pricing.total} sgd` };
  await updateOrder(ref, (x) => ({ ...x, payment: { ...x.payment, paymentIntent: info.paymentIntent ?? undefined, paidAmount: info.amount ?? undefined } }));
  await setStatus(ref, "paid", "stripe");
  return { ok: true as const, reason: "paid" };
}

async function emailStatus(o: Order) {
  const link = `${siteUrl()}/merch/order/${o.ref}`;
  const paid = o.status === "paid";
  const title = paid ? "Paid. It’s going to print." : "Ready for pickup.";
  const body = paid
    ? `Thanks. We got ${sgd(o.pricing.total)} for order ${E.esc(o.ref)}: ${E.esc(summary(o))}. It goes to the printer next and takes ${merch.leadTime}. We’ll email you when it’s ready to pick up at ${E.esc(merch.fulfilment.pickupLocation)}. Made to order, so no refunds once it’s printing.`
    : `Your ${E.esc(summary(o))} is ready. Pick it up at ${E.esc(merch.fulfilment.pickupLocation)} and show the reference ${E.esc(o.ref)}.`;
  const inner = E.row(`<p style="margin:0 0 14px;${E.mono}font-size:12px;color:${E.C.uv};">ORDER ${E.esc(o.ref)}</p>${E.h1(title)}${E.p(body)}${E.btn("See your order", link)}`);
  return sendTransactional({ to: o.email, subject: `${o.ref}: ${paid ? `paid, ${sgd(o.pricing.total)}` : "ready for pickup"}`, pre: title, inner, text: `${title} ${body.replace(/<[^>]+>/g, "")} ${link}` });
}
