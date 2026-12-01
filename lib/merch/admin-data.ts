// Admin helpers: totals, CSV, file links and the files themselves.
import "server-only";
import { productById, colourById, inkById, fontById } from "@/lib/merch/config";
import type { Order } from "@/lib/merch/store";
import type { Status } from "@/lib/merch/schema";
import { printFiles } from "@/lib/merch/print";
import { siteUrl } from "@/lib/site-url";

/** Money that is real: paid orders and everything after, never pending or cancelled. */
export const COUNTED: Status[] = ["paid", "sent_to_printer", "ready_for_pickup", "collected"];

export function totals(orders: Order[]) {
  const counted = orders.filter((o) => COUNTED.includes(o.status));
  const revenue = counted.reduce((n, o) => n + o.pricing.total, 0);
  const printerCost = counted.reduce((n, o) => n + o.pricing.printerCost, 0);
  const pending = orders.filter((o) => o.status === "pending_payment").reduce((n, o) => n + o.pricing.total, 0);
  return { orders: counted.length, items: counted.reduce((n, o) => n + o.design.qty, 0), revenue, printerCost, margin: revenue - printerCost, pending };
}

/** The print files an order has (they depend on whether it has a name and uploaded art). */
export function printFileNames(o: Pick<Order, "design">) {
  const ups = [...new Set(o.design.layers.filter((l) => l.t === "image").map((l) => (l as { token: string }).token))];
  const sleeves = (["left", "right"] as const).filter((v) => o.design.layers.some((l) => l.view === v)).flatMap((v) => [`${v}-sleeve-print.png`, `${v}-sleeve-print.svg`, `${v}-sleeve-print-trimmed.png`]);
  const backTrim = o.design.name || o.design.layers.some((l) => l.view === "back") ? ["back-print-trimmed.png"] : [];
  return ["back-print.png", "back-print.svg", ...backTrim, ...sleeves, ...(o.design.name ? ["back-name.png", "back-name.svg"] : []), ...ups.map((t, i) => `upload-${i + 1}.${/\.jpg\|/.test(t) ? "jpg" : "png"}`), "front-logo.png", "mockup-front.png", "mockup-back.png"];
}
export const fileHref = (ref: string, name: string) => `/api/merch/admin/orders/${ref}/files/${name}`;
export const fileLinks = (o: Order, absolute = false) => printFileNames(o).map((name) => ({ name, href: `${absolute ? siteUrl() : ""}${fileHref(o.ref, name)}` }));

/** A print file, rebuilt from the order so it always exists. */
export async function orderFile(o: Order, name: string): Promise<{ data: Buffer; type: string } | null> {
  if (printFileNames(o).includes(name)) {
    const f = (await printFiles(o.design)).files.find((x) => x.name === name);
    return f ? { data: f.data, type: f.type } : null;
  }
  return null;
}

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // no spreadsheet formulas from user input
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv(orders: Order[]) {
  const head = ["ref", "created", "status", "email", "full_name", "phone", "grade", "product", "colour", "size", "qty", "name", "font", "ink", "fulfilment", "total_sgd", "printer_cost_sgd", "margin_sgd", "stripe_payment"];
  const rows = orders.map((o) => [o.ref, o.createdAt, o.status, o.email, o.customer.fullName, o.customer.phone, o.customer.grade,
    productById(o.design.productId)?.name, colourById(o.design.colourId)?.name, o.design.size, o.design.qty, o.design.name,
    fontById(o.design.fontId)?.name, inkById(o.design.inkId)?.name, o.fulfilment,
    (o.pricing.total / 100).toFixed(2), (o.pricing.printerCost / 100).toFixed(2), ((o.pricing.subtotal - o.pricing.printerCost) / 100).toFixed(2), o.payment.paymentIntent || ""]);
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
