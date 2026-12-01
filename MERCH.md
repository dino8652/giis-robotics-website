# Merch shop

Club hoodies and tees: the club logo on the left chest (always), and on the back the buyer's name, their own
drawing, an uploaded image, or a mix.
Every order is made on its own and sent to the printer (Jelly Print SG) as soon as it is paid. Orders
are never batched.

- Shop: `/merch`, laid out like a clothing store product page (flat garment shots, sticky buy panel)
- Design studio: opens from the shop. Draw on the back print area (vector strokes) or upload a PNG/JPG and place it
- Checkout: `/merch/checkout`, our own page with Stripe's card form (Payment Element) embedded
- Order page: `/merch/order/GRC-0001` (the buyer's own; a Pay button if it's unpaid)
- Buyer's orders: `/account#orders`, or `merch status GRC-0001` in the terminal
- Crew admin: `/merch/admin`

## Where things live

| What | File |
|---|---|
| Products, prices, colours, sizes, fonts, inks, print sizes, lead time, pickup, ticker flag | `lib/merch/config.ts` |
| Name rules, ink contrast, pricing, name sizing (shared by browser and server) | `lib/merch/rules.ts` |
| Input validation (zod) and the design check | `lib/merch/schema.ts` |
| Garment mockup and name outlines (shared by the preview and the print files) | `lib/merch/artwork.ts` |
| Print files (PNG at 300 DPI, SVG with outlines, mockups) | `lib/merch/print.ts`, `lib/merch/png.ts` |
| Orders in Redis | `lib/merch/store.ts` |
| Files (Vercel Blob, private, optional) | `lib/merch/files.ts` |
| Payment (Stripe Checkout, behind a swappable interface) | `lib/merch/payment.ts` |
| Stripe webhook | `app/api/merch/stripe/webhook/route.ts`, `lib/merch/stripe-events.ts` |
| Order flow, order sheet, buyer emails | `lib/merch/orders.ts` |
| Admin guard | `lib/merch/admin.ts` |
| Name fonts (also used by the browser preview) | `public/merch/fonts/` |
| Shop page, design studio, checkout drawer | `components/merch/shop.tsx`, `components/merch/studio.tsx` |
| Uploaded artwork (signed tokens, storage) and its upload API | `lib/merch/art-store.ts`, `app/api/merch/art/route.ts` |
| Tests | `tests/merch/` (`npm test`) |

## Environment variables

Set these in Vercel (Production, and Preview if you test there). Names are also in `.env.example`.

| Variable | What |
|---|---|
| `MERCH_ADMIN_EMAILS` | Club Pass emails allowed into `/merch/admin`, comma separated. Empty means nobody. |
| `STRIPE_SECRET_KEY` | Stripe secret key. Use `sk_test_…` until you have tested a full order, then `sk_live_…`. Without it, ordering is switched off. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret (`whsec_…`) of the webhook below. Belt and braces: orders are also confirmed when the buyer returns from paying. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | The publishable key (`pk_test_…` / `pk_live_…`) for the card form. Safe to expose. |
| `BLOB_READ_WRITE_TOKEN` | **Needed for image uploads in production.** A **private** Vercel Blob store for uploaded artwork and copies of print files. Without it, drawing still works but uploads are switched off. |

The shop also uses what the site already has: `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
(orders and rate limits, required in production), `RESEND_API_KEY` and `NEWSLETTER_FROM` (emails),
`AUTH_SECRET` (Club Pass sessions) and `SITE_URL` (links in emails).

## Stripe setup (once)

1. In the Stripe dashboard (club account, SGD), copy the secret key into `STRIPE_SECRET_KEY` in Vercel.
2. Developers → Webhooks → Add endpoint: `https://www.giisrobotics.com/api/merch/stripe/webhook`, events
   `payment_intent.succeeded` (and, for old links, `checkout.session.completed`). Copy its signing secret into
   `STRIPE_WEBHOOK_SECRET`.
3. Settings → Payment methods: turn on the ones you want (cards are on by default; switch on PayNow,
   Apple Pay and Google Pay if you like). Checkout shows whatever is on, with no code change.
4. Redeploy, place a test order with card `4242 4242 4242 4242`, and check it turns Paid in `/merch/admin`.

Refunds are done in the Stripe dashboard (the admin panel links each paid order to its Stripe payment).

## Changing prices, colours and products

Everything is in `lib/merch/config.ts`. Money is in **cents** (`4000` = S$40).

- **Price or printer cost**: edit `price` / `cost` on the product. The shop, the terminal `merch` command, REV and the admin margins all follow.
- **Hide a product**: set `enabled: false` (the cotton tee has the same flag).
- **Colours**: black, grey and white. Edit the `colours` list to change them. Each has a `hex` (used for the preview and the ink contrast check) and an `enabled` flag. The name inks a buyer can pick are worked out automatically from contrast (`minInkContrast`).
- **Name surcharge**: `name.surcharge` (cents per item). **Blocked words**: `name.blocked`.
- **Delivery**: `fulfilment.deliveryEnabled` and `deliveryFee`. Off by default; checkout then offers pickup only.
- **Lead time, GST note, pickup place**: `leadTime`, `gstNote`, `fulfilment.pickupLocation`.
- **Ticker line on /gui**: `tickerDrop`.
- **Print sizes**: `print.back` (name box, 28 × 8 cm max) and `print.front` (logo, 9 cm wide).
- **Logo**: `logoPath` / `logoUrl` point at `public/assets/img/mark.svg`. Replace that path with the final print-ready vector if it differs.
- **Fonts**: add a `.woff` (WOFF 1, not WOFF2) to `public/merch/fonts/` and list it in `fonts`.

Run `npm test` after changes: the tests check prices, name rules, ink contrast and print sizes.

## Order to printer

1. **Buyer** designs at `/merch`, signs in with their Club Pass and pays on `/merch/checkout` (our page, with
   Stripe's card form inside it). The order is created as `pending_payment` with a reference like `GRC-0007`
   (an atomic Redis counter) the moment they press Pay; if the card fails they can retry on the same order.
2. **Stripe** tells the site when the money is in (the webhook checks the amount matches), the order turns
   `paid` and the buyer gets a receipt email. Nobody has to check the bank. **Mark paid** is still in the
   admin panel for anything paid outside Stripe.
3. **Send to printer**: in the same panel, **Download files ZIP** (back name PNG + SVG, front logo PNG,
   both mockups, `order-sheet.txt`) and **Copy order sheet**. Email both to Jelly Print SG for this one
   order. The links in the copied sheet only open for signed-in crew, so always attach the ZIP for the printer.
   Then press **Mark sent to printer**.
4. When it arrives, **Mark ready for pickup**. The buyer is emailed to collect it.
5. At handover, **Mark collected**.

**Cancel order** is there for unpaid or problem orders. It doesn't email the buyer or refund them: refund in Stripe and tell them yourself.
The totals at the top count paid orders onwards (revenue, printer cost, margin); **CSV** exports every order.

## Artwork on the back

- The back print area is 28 × 35 cm (`print.area`). The name, if any, sits at its top; artwork goes anywhere inside.
- **Drawings** are saved as vector strokes in millimetres, so they print sharp at any size. Palette and brush
  sizes are in `art.palette` and `art.brushes`; `art.maxStrokes` / `art.maxPoints` cap the detail.
- **Uploads**: PNG or JPG, up to 8 MB, checked by file signature, stored privately. The order refers to the file
  by a signed token, so it can only use files the site stored. The studio warns when an image is too small
  for the size it's printed at (`art.goodWidthPx`).
- Artwork is full colour, so the printer needs DTF or DTG. **TODO:** confirm with Jelly Print SG, and set
  `art.surcharge` if a big print costs more.
- **Crew: look at every order with artwork before sending it** (the mockups in the admin panel show it). The
  buyer agrees at checkout that the art is theirs and that the club may decline it.

## Print files

Everything is exported at **300 DPI**, ready to send to the printer:
- `*-print.png` / `.svg`: the whole print area (back 28 × 35 cm, sleeves 9 × 30 cm on hoodies), for placement.
- `*-print-trimmed.png`: the same artwork **cropped to just what's printed**, still 300 DPI, to paste straight
  into the printer's layout tool. The order sheet gives its size and its offset from the top-left of the area.
- The order sheet also lists each uploaded image's real print resolution (pixels ÷ printed inches); under
  150 DPI is flagged. The studio shows the same number live while the buyer resizes an image.

- `back-print.png` / `back-print.svg`: **the file to print**: everything on the back placed in the full 28 × 35 cm
  area at 300 DPI (3307 × 4134 px), transparent. The SVG keeps drawings and the name as vectors.
- `back-art-original.png/.jpg`: the buyer's uploaded file, untouched.
- `back-name.png`: the name alone, transparent, 300 DPI. Scaled to fit 28 cm wide and at most 8 cm tall, so
  long names are 28 cm wide (3307 px) and short names are 8 cm tall (945 px).
- `back-name.svg`: the same, with the text converted to outlines, sized in cm.
- `front-logo.png`: the logo, transparent, 300 DPI, 9 cm wide (1063 px).
- `mockup-front.png`, `mockup-back.png`: 1200 px previews for checking.

The browser preview uses the same font files and the same outline code (`lib/merch/artwork.ts`), so the
name in the preview and on the shirt match.

## Security notes

- Ordering needs a Club Pass session. The email always comes from the session, never the request.
- Every price is recalculated on the server from the config; the browser's numbers are ignored.
- Buyers can only see their own orders; anyone else gets the same "not found" as a missing reference.
  REV is told never to discuss anyone's orders.
- Admin pages and every admin API check `MERCH_ADMIN_EMAILS` on the server, and answer 404 otherwise.
- Rate limits: 5 orders per buyer and 20 per network an hour; 15 payment starts per buyer an hour.
- Card details never touch the site: Stripe Checkout handles them. The webhook checks Stripe's signature and
  that the amount and currency match the order before marking it paid; duplicates are ignored.
- CSV export neutralises spreadsheet formulas in buyer-typed fields.

## Swapping payment provider

Write another `PaymentProvider` in `lib/merch/payment.ts` (`checkout()` returns a URL to send the buyer to),
point `payment` at it, and have its webhook call `markPaidByStripe`'s equivalent (`setStatus(ref, "paid", …)`).
