// Input validation for every merch API (zod), plus the design check that ties the parts together.
import { z } from "zod";
import { SIZES, merch, productById, colourById, fontById, inkById } from "@/lib/merch/config";
import { validateName, inksFor } from "@/lib/merch/rules";

const id = z.string().trim().min(1).max(24).regex(/^[a-z0-9-]+$/);

// ---------- the buyer's own design: layers on the back and sleeves, in millimetres inside each print area

export const VIEWS = ["back", "left", "right"] as const;
export type View = (typeof VIEWS)[number];
const BIG = 400; // generous bound for any coordinate, in mm
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/).refine((c) => merch.art.palette.includes(c.toUpperCase()), "Pick a colour from the palette.");
const coord = z.number().min(-BIG).max(BIG);
const rot = z.number().min(-360).max(360).default(0);
const base = { id: z.string().regex(/^[a-z0-9]{1,12}$/), view: z.enum(VIEWS) };

export const strokeSchema = z.object({
  c: hex,
  w: z.number().min(0.5).max(40),
  // flat [x0, y0, x1, y1, …] in mm
  p: z.array(coord).min(2).max(4000).refine((a) => a.length % 2 === 0),
});
// Letters people can put in a text layer: the name rules' set plus a little punctuation.
export const TEXT_RE = /^[A-Za-z0-9 '!?.,&#@+:\-]+$/;
export const layerSchema = z.discriminatedUnion("t", [
  z.object({ ...base, t: z.literal("draw"), strokes: z.array(strokeSchema).min(1).max(merch.art.maxStrokes) }),
  z.object({
    ...base, t: z.literal("image"),
    token: z.string().min(10).max(300), // signed by /api/merch/art, so only files we stored can be used
    aspect: z.number().min(0.05).max(20), // width / height
    x: coord, y: coord, w: z.number().min(5).max(BIG), r: rot,
  }),
  z.object({
    ...base, t: z.literal("text"),
    text: z.string().trim().min(1).max(merch.art.text.maxChars).regex(TEXT_RE, "Text can use letters, numbers, spaces and simple punctuation."),
    fontId: id, c: hex, size: z.number().min(merch.art.text.minSize).max(merch.art.text.maxSize),
    x: coord, y: coord, r: rot,
    ls: z.number().min(-10).max(60).default(0), // letter spacing, % of size
    arc: z.number().min(-300).max(300).default(0), // degrees the text bends through (0 = straight)
    oc: hex.nullable().default(null), ow: z.number().min(0).max(4).default(0), // outline
  }),
  z.object({ ...base, t: z.literal("shape"), shape: id, c: hex, x: coord, y: coord, w: z.number().min(5).max(BIG), r: rot }),
]);
export type Layer = z.infer<typeof layerSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export const layersSchema = z.array(layerSchema).max(merch.art.maxLayers * VIEWS.length);

export const designSchema = z.object({
  productId: id,
  colourId: id,
  size: z.enum(SIZES),
  name: z.string().max(40),
  nameCase: z.enum(["upper", "as-typed"]),
  fontId: id,
  inkId: id,
  qty: z.number().int().min(merch.qty.min).max(merch.qty.max),
  layers: layersSchema.default([]),
});
export type Design = z.infer<typeof designSchema>;

// Singapore numbers: 8 digits starting 3, 6, 8 or 9, with an optional +65.
export const SG_PHONE = /^(?:\+?65[\s-]?)?[3689]\d{3}[\s-]?\d{4}$/;

export const orderSchema = z.object({
  design: designSchema,
  customer: z.object({
    fullName: z.string().trim().min(2, "Add your full name.").max(80),
    phone: z.string().trim().regex(SG_PHONE, "Use a Singapore number, like 9123 4567."),
    grade: z.string().trim().min(1, "Add your class or grade.").max(30),
  }),
  fulfilment: z.enum(["pickup", "delivery"]),
  address: z.string().trim().max(200).optional(),
  terms: z.literal(true, { message: "Tick the box to agree to the terms." }),
});
export type OrderInput = z.infer<typeof orderSchema>;

export const REF_RE = new RegExp(`^${merch.refPrefix}-\\d{4,}$`);
export const refSchema = z.string().trim().toUpperCase().regex(REF_RE);

export const STATUSES = ["pending_payment", "paid", "sent_to_printer", "ready_for_pickup", "collected", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];
export const statusSchema = z.object({ status: z.enum(STATUSES), note: z.string().trim().max(200).optional() });

/** Check that a design is buildable: enabled product and colour, a real font, a readable ink, a clean name. */
export function checkDesign(d: Design): { ok: true; design: Design & { name: string } } | { ok: false; error: string } {
  const p = productById(d.productId), c = colourById(d.colourId);
  if (!p?.enabled) return { ok: false, error: "That product isn’t available." };
  if (!c?.enabled) return { ok: false, error: "That colour isn’t available." };
  if (!fontById(d.fontId)) return { ok: false, error: "Pick a font." };
  if (!inkById(d.inkId) || !inksFor(c.hex).some((i) => i.id === d.inkId)) return { ok: false, error: "That name colour won’t show on this garment." };
  const hasArt = d.layers.length > 0;
  for (const v of VIEWS) if (d.layers.filter((l) => l.view === v).length > merch.art.maxLayers) return { ok: false, error: "That’s a lot of layers. Merge or remove a few." };
  const pts = d.layers.reduce((n, l) => n + (l.t === "draw" ? l.strokes.reduce((m, s) => m + s.p.length / 2, 0) : 0), 0);
  if (pts > merch.art.maxPoints) return { ok: false, error: "That drawing is too detailed. Simplify it a little." };
  for (const l of d.layers) {
    if (l.t === "text") {
      if (!fontById(l.fontId)) return { ok: false, error: "Pick a font for your text." };
      if (!validateName(l.text.replace(/[!?.,&#@+:]/g, " ").trim() || "A", "as-typed", { lengthCheck: false }).ok) return { ok: false, error: "Some of your text can’t be printed. Try different words." };
    }
    if (l.t === "shape" && !merch.shapes.some((s) => s.id === l.shape)) return { ok: false, error: "Pick a shape from the list." };
  }
  // The name is optional once there is artwork; with no artwork the back needs a name.
  if (hasArt && !d.name.trim()) return { ok: true, design: { ...d, name: "" } };
  const n = validateName(d.name, d.nameCase);
  if (!n.ok) return n;
  return { ok: true, design: { ...d, name: n.name } };
}

/** First zod issue as one readable sentence. */
export const firstIssue = (e: z.ZodError) => e.issues[0]?.message && !e.issues[0].message.startsWith("Invalid") ? e.issues[0].message : "Some details don’t look right. Check the form and try again.";
