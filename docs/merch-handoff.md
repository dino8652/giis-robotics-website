# Merch: overnight work, handoff note

Branch: `feature/merch-customizer` (nothing committed, nothing deployed). Run `npm test` and
`NEXT_DIST_DIR=.next-check npx next build` after each step.

Stripe **test** keys are in `.env.local` as `STRIPE_SECRET_KEY` and
`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (sandbox). Never print or commit them.

## Done
- Payments switched from Stripe-hosted Checkout to PaymentIntents (`lib/merch/payment.ts`):
  `intent()` reuses an open intent (no double charges), `check()` asks Stripe directly.
- `lib/merch/orders.ts`: `startPayment(o)` → client secret; `confirmFromReturn(o, pi)` marks paid
  when the buyer comes back, even before the webhook.
- Webhook handles `payment_intent.succeeded` (`lib/merch/stripe-events.ts`).
- `POST /api/merch/orders` now returns `{ ref, clientSecret }`; `POST /api/merch/orders/[ref]/pay`
  returns a client secret for an unpaid order.
- Saved-design helpers moved to `components/merch/draft.ts` (shop + checkout share them).

- DONE: custom checkout page `/merch/checkout` (`components/merch/checkout.tsx`, Payment Element,
  deferred intent, order created once then retried via the pay route), order page confirms on return
  (`?payment_intent=`), shop Buy now → checkout, drawer + pay-button removed, CSP + robots updated.
  Tested end to end in the sandbox: test card → order GRC-0003 marked Paid.

## To do, in order
~~1. **Custom checkout page** `/merch/checkout` (`app/merch/checkout/page.tsx` +    `components/merch/checkout.tsx`): focused layout (no site nav), left = contact (signed-in email),    details (full name, SG phone, class), pickup, Stripe **Payment Element** (deferred mode:    `mode: "payment", amount, currency: "sgd"`), terms, Pay button; right = order summary with    front/back previews. On submit: `elements.submit()` → create order once (keep `ref` for retries,    then use the pay route) → `stripe.confirmPayment({ elements, clientSecret, confirmParams: { return_url:    /merch/order/REF }, redirect: "if_required" })`. `?ref=GRC-0001` = pay an existing unpaid order.    Not signed in → `/join?next=/merch/checkout`.~~ (done)
~~2. Order page: on `?payment_intent=pi_…` call `confirmFromReturn`; replace the old PayButton with a    link to `/merch/checkout?ref=…`; delete `components/merch/pay-button.tsx`.~~ (done)
~~3. Shop: "Buy now" → save draft → `/merch/checkout`; remove the `CheckoutDrawer`.~~ (done)
~~4. CSP in `next.config.ts`: add `https://js.stripe.com` (script, frame), `https://hooks.stripe.com`    (frame), `https://api.stripe.com` (connect). Robots: disallow `/merch/checkout`.~~ (done)
5. **Gallery as a horizontal scroller**: 3D viewer, 2D front/back and all photos in ONE
   scroll-snap row with arrows + thumbnails/dots (desktop and phone), instead of stacked.
   The 3D slide must not steal swipes (drag-to-turn only inside the canvas; arrows to move on).
6. **300 DPI**: print files already 300 DPI. Add trimmed copies of each print area
   (`*-print-trimmed.png`, cropped to the artwork with resvg `cropByBBox`) for copy-paste into the
   manufacturer's tool, with their size in cm in the order sheet; show each upload's effective DPI
   in the studio warning and the admin sheet.
7. Test end to end in the browser with Stripe test card 4242 4242 4242 4242 (local dev server
   started with the Upstash/Resend/Blob vars blanked so nothing touches production data).
8. Update `MERCH.md` (checkout, env vars incl. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`), tests, build.

## Waiting on the user
- **3D hoodie model**: the CGTrader "hoodie" was a crew-neck sweatshirt (parked in the scratchpad,
  `HOODIE_MODEL.enabled = false` in `lib/merch/projection.ts`). The pipeline (convert → GLB,
  projection mapping in `components/merch/model-3d.tsx`) is ready for a real hoodie model; the
  user picks one (shortlist in the final report) and downloads it.

## Overnight report (all steps done; the 3 AM scheduled run was switched off because this session finished the work)
- **Checkout**: `/merch/checkout`, our own page with Stripe's Payment Element (Card + PayNow tabs showed
  in the sandbox). Tested end to end with the test card: order GRC-0003 created, paid, and marked Paid on
  return (server asks Stripe directly), no webhook needed locally. Paid orders sent to checkout redirect
  to their order page.
- **Gallery**: one horizontal carousel (3D, live front/back, photos) with arrows, a counter, a thumbnail
  strip and the Him/Her switch; sticky beside the buy panel on desktop.
- **300 DPI**: every print area also exports `*-print-trimmed.png` (cropped to the artwork, exactly
  300 DPI); the order sheet lists each trimmed file's size and offset in cm, and each upload's print DPI
  (flagged under 150). The studio shows "Print quality: N DPI" live while resizing an image.
- Tests: 38 passing (new: trimmed 300 DPI size/offset, upload DPI). Production build passes.
- **Still to do by the user**: pick the 3D hoodie model. Shortlist: Sketchfab "Hoodie" by Pieter Ferreira
  (CC Attribution, made in Marvelous Designer, has a real hood) — recommended; the Sketchfab
  "Clothing & Character Kit" (labelled CC0 but listed CC-BY, low detail). Download while signed in and
  share the file; the pipeline (`components/merch/model-3d.tsx`, `lib/merch/projection.ts`) is ready.
- For production: set `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` and
  `STRIPE_WEBHOOK_SECRET` (endpoint event `payment_intent.succeeded`) in Vercel.
