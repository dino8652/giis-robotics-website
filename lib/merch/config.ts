// Everything about the merch shop lives here: products, prices, colours, fonts and print sizes.
// Components and API routes read this file; nothing is hardcoded elsewhere. Money is in SGD cents
// (4000 = S$40.00) and prices are final. See MERCH.md for how to change things.

export type Product = {
  id: string; name: string; short: string; blurb: string; kind: "hoodie" | "tee";
  price: number; cost: number; enabled: boolean;
};
export type Colour = { id: string; name: string; hex: string; enabled: boolean };
export type Ink = { id: string; name: string; hex: string };
export type NameFont = { id: string; name: string; file: string };
export type NameCase = "upper" | "as-typed";

const products: Product[] = [
  { id: "hoodie", name: "Club hoodie", short: "Hoodie", kind: "hoodie", blurb: "Pullover, no zip, 250gsm fleece.", price: 4000, cost: 3100, enabled: true },
  { id: "drifit", name: "Drifit tee", short: "Drifit", kind: "tee", blurb: "Light and quick-dry. Built for build days.", price: 2700, cost: 1700, enabled: true },
  { id: "cotton", name: "Cotton tee", short: "Cotton", kind: "tee", blurb: "Heavy 200gsm cotton, everyday fit.", price: 3000, cost: 2000, enabled: true },
];

// The three garment colours buyers can choose. TODO(printer): match the hex values to Jelly Print SG's blanks.
const colours: Colour[] = [
  { id: "black", name: "Black", hex: "#111114", enabled: true },
  { id: "grey", name: "Grey", hex: "#8E9196", enabled: true },
  { id: "white", name: "White", hex: "#F4F4F2", enabled: true },
];

const fonts: NameFont[] = [
  { id: "block", name: "Block", file: "archivo-black.woff" },
  { id: "condensed", name: "Condensed", file: "bebas-neue.woff" },
  { id: "mono", name: "Mono", file: "jetbrains-mono-800.woff" },
];

const inks: Ink[] = [
  { id: "white", name: "White", hex: "#FFFFFF" },
  { id: "black", name: "Black", hex: "#111114" },
  { id: "gold", name: "Gold", hex: "#C9A227" },
];

export const SIZES = ["XS", "S", "M", "L", "XL", "2XL"] as const;
export type Size = (typeof SIZES)[number];

export const merch = {
  currency: "SGD",
  products,
  colours,
  sizes: SIZES,
  // Garment measurements in cm, laid flat: [chest pit to pit, body length].
  // TODO(printer): replace with the printer's blank specs.
  sizeChart: {
    hoodie: { XS: [50, 64], S: [53, 67], M: [56, 70], L: [59, 73], XL: [62, 76], "2XL": [65, 79] },
    tee: { XS: [46, 66], S: [49, 69], M: [52, 72], L: [55, 74], XL: [58, 76], "2XL": [61, 78] },
  } as Record<"hoodie" | "tee", Record<Size, [number, number]>>,

  // The name on the back.
  name: {
    min: 1,
    max: 12,
    pattern: /^[A-Za-z0-9 '-]+$/,
    allowed: "letters, numbers, spaces, hyphens and apostrophes",
    defaultCase: "upper" as NameCase,
    surcharge: 0,
    // Small and editable. Checked as whole words, and inside the name with spaces and hyphens removed.
    blocked: ["fuck", "shit", "bitch", "cunt", "dick", "pussy", "slut", "whore", "nigger", "nigga", "fag", "retard", "porn", "sex", "nazi", "hitler", "bastard", "asshole"],
  },
  fonts,
  inks,
  minInkContrast: 3, // WCAG contrast ratio between the name ink and the garment

  qty: { min: 1, max: 5 },

  // What the printer gets. 300 DPI throughout.
  print: {
    dpi: 300,
    back: { maxWidthCm: 28, maxHeightCm: 8, position: "Upper back, centred, top of the name 8 cm below the collar seam" },
    front: { widthCm: 9, position: "Left chest (wearer's left), about 9 cm below the shoulder seam" },
    // The whole back print area: the name sits at its top, the buyer's own artwork anywhere inside it.
    // Full colour, so it suits DTF or DTG printing. TODO(printer): confirm the method and the max size.
    area: { widthCm: 28, heightCm: 35, position: "Back, centred, top edge 8 cm below the collar seam" },
  },

  // The buyer's own artwork on the back: drawn on the site or uploaded.
  art: {
    surcharge: 0, // cents per item when there is artwork. TODO(printer): set if large prints cost more.
    uploadMaxBytes: 8 * 1024 * 1024,
    uploadTypes: ["image/png", "image/jpeg"],
    // Below this width the preview warns that the print may look soft (28 cm at 300 DPI is 3307 px).
    goodWidthPx: 1600,
    maxStrokes: 400,
    maxPoints: 20000,
    palette: ["#FFFFFF", "#111114", "#C9A227", "#E11D2E", "#F97316", "#FACC15", "#16A34A", "#0EA5E9", "#1D4ED8", "#5B21F0", "#EC4899", "#9CA3AF"],
    brushes: [1.5, 4, 9, 18], // mm
    maxLayers: 24, // per view
    text: { maxChars: 30, minSize: 6, maxSize: 160 }, // size = letter height in mm
    // Extra print areas on the sleeves. Price per piece for each sleeve with something on it.
    // TODO(printer): set if sleeve prints cost extra.
    sleeveSurcharge: 0,
  },

  // Where people can print. Sizes in mm. The front is the club logo's; buyers design the back and sleeves.
  views: {
    back: { label: "Back", tee: { w: 280, h: 350 }, hoodie: { w: 280, h: 350 } },
    left: { label: "Left sleeve", tee: { w: 90, h: 90 }, hoodie: { w: 90, h: 300 } },
    right: { label: "Right sleeve", tee: { w: 90, h: 90 }, hoodie: { w: 90, h: 300 } },
  },

  // Clipart, drawn for the club. Paths in a 0–100 box, filled with the chosen colour.
  shapes: [
    { id: "gear", name: "Gear", d: "M43 4h14l2 11 8 4 9-6 10 10-6 9 4 8 11 2v14l-11 2-4 8 6 9-10 10-9-6-8 4-2 11H43l-2-11-8-4-9 6-10-10 6-9-4-8-11-2V43l11-2 4-8-6-9 10-10 9 6 8-4zM50 32a18 18 0 1 0 0 36 18 18 0 1 0 0-36z" },
    { id: "bolt", name: "Bolt", d: "M58 2 16 58h28l-6 40 46-58H54z" },
    { id: "star", name: "Star", d: "M50 3l14 30 33 4-24 23 6 33-29-16-29 16 6-33L3 37l33-4z" },
    { id: "heart", name: "Heart", d: "M50 92C20 70 3 52 3 31 3 15 15 5 29 5c9 0 16 5 21 12C55 10 62 5 71 5c14 0 26 10 26 26 0 21-17 39-47 61z" },
    { id: "robot", name: "Robot", d: "M46 2h8v10h-8zM20 14h60a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10V24a10 10 0 0 1 10-10zm14 18a8 8 0 1 0 0 16 8 8 0 1 0 0-16zm32 0a8 8 0 1 0 0 16 8 8 0 1 0 0-16zM28 76h44l8 22H20z" },
    { id: "chip", name: "Chip", d: "M24 24h52v52H24zM34 34v32h32V34zM30 6h6v14h-6zm17 0h6v14h-6zm17 0h6v14h-6zM30 80h6v14h-6zm17 0h6v14h-6zm17 0h6v14h-6zM6 30h14v6H6zm0 17h14v6H6zm0 17h14v6H6zm74-34h14v6H80zm0 17h14v6H80zm0 17h14v6H80z" },
    { id: "rocket", name: "Rocket", d: "M50 2c18 14 24 34 20 56l12 16-4 16-14-10H36L22 90l-4-16 12-16C26 36 32 16 50 2zm0 26a8 8 0 1 0 0 16 8 8 0 1 0 0-16z" },
    { id: "circle", name: "Circle", d: "M50 2a48 48 0 1 0 0 96 48 48 0 1 0 0-96z" },
    { id: "square", name: "Square", d: "M6 6h88v88H6z" },
    { id: "triangle", name: "Triangle", d: "M50 4l46 88H4z" },
    { id: "orbit", name: "Orbit", d: "M50 30a20 20 0 1 0 0 40 20 20 0 1 0 0-40zM50 40c26-8 46-8 48 0s-16 22-44 30-48 10-50 2 20-24 46-32zm-2 6C30 52 12 62 13 66s22 0 40-6 33-16 32-20-19-0-37 6z" },
    { id: "paw", name: "Spark", d: "M50 2l7 30 30-7-22 22 22 22-30-7-7 30-7-30-30 7 22-22-22-22 30 7z" },
  ],
  // TODO(logo): swap in the final print-ready vector logo if it differs ([LOGO PATH]).
  logoPath: "public/assets/img/mark.svg",
  logoUrl: "/assets/img/mark.svg",

  fulfilment: {
    pickupLocation: "GIIS SMART Campus, 27 Punggol Field Walk, Singapore 828649",
    deliveryEnabled: false,
    deliveryFee: 0,
  },
  leadTime: "7 to 10 working days",
  gstNote: "Prices are final. No GST is added.",
  printer: "Jelly Print SG",
  refPrefix: "GRC",

  // Show a "Merch drop" line in the /gui announcement ticker.
  tickerDrop: true,
  // How buyers pay. "hcb": the club's Hack Club (HCB) page, embedded in our checkout; HCB charges in
  // US dollars, so prices are converted at `usdPerSgd` and rounded up to a whole dollar. A crew member
  // marks each order paid in /merch/admin once it shows on HCB. "stripe": the Stripe Payment Element.
  // TODO(prices): set usdPerSgd to the rate you want to charge at before launch.
  payments: {
    provider: "hcb" as "hcb" | "stripe",
    hcb: { slug: "giis-robotics-club", usdPerSgd: 0.78 },
  },
};

export const productById = (id: string) => merch.products.find((p) => p.id === id);
export const colourById = (id: string) => merch.colours.find((c) => c.id === id);
export const inkById = (id: string) => merch.inks.find((c) => c.id === id);
export const fontById = (id: string) => merch.fonts.find((f) => f.id === id);
export const enabledProducts = () => merch.products.filter((p) => p.enabled);
export const enabledColours = () => merch.colours.filter((c) => c.enabled);
/** The US-dollar amount (cents, whole dollars) charged on HCB for an SGD price. */
export const usdFor = (sgdCents: number) => Math.ceil((sgdCents / 100) * merch.payments.hcb.usdPerSgd) * 100;
export const usd = (cents: number) => `US$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
/** The club's HCB payment page, filled in for one order (amount, buyer, order reference). */
export function hcbPayUrl(o: { ref: string; total: number; name?: string; email?: string }) {
  const q = new URLSearchParams({ amount: String(usdFor(o.total)), message: `Merch order ${o.ref}`, goods: "true" });
  if (o.name) q.set("name", o.name);
  if (o.email) q.set("email", o.email);
  return `https://hcb.hackclub.com/donations/start/${merch.payments.hcb.slug}?${q}`;
}
export const sgd = (cents: number) => `S$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
export const cmToPx = (cm: number, dpi: number = merch.print.dpi) => Math.round((cm / 2.54) * dpi);
