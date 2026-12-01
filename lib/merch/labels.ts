import type { Design } from "@/lib/merch/schema";

/** "“ANA” and their own design on the back and left sleeve", … */
export function backLabel(o: { design: Pick<Design, "name" | "layers"> }) {
  const views = (["back", "left", "right"] as const).filter((v) => o.design.layers.some((l) => l.view === v));
  const where = views.map((v) => (v === "back" ? "back" : `${v} sleeve`));
  const art = views.length ? `their own design${views.length > 1 || views[0] !== "back" ? ` (${where.join(", ")})` : ""}` : "";
  const name = o.design.name ? `“${o.design.name}”` : "";
  return [name, art].filter(Boolean).join(" and ") || "nothing";
}
