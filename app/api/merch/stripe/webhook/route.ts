import type Stripe from "stripe";
import { stripe } from "@/lib/merch/payment";
import { handleStripeEvent } from "@/lib/merch/stripe-events";

// Stripe → us. The signature is checked with STRIPE_WEBHOOK_SECRET before anything is trusted.
// In the Stripe dashboard, send these events to https://www.giisrobotics.com/api/merch/stripe/webhook:
//   checkout.session.completed, checkout.session.async_payment_succeeded
// (the second one covers PayNow and other methods that confirm a little later).
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return new Response("Payments not configured", { status: 503 });
  const sig = request.headers.get("stripe-signature");
  const body = await request.text();
  let event: Stripe.Event;
  try { event = stripe().webhooks.constructEvent(body, sig || "", secret); } catch {
    return new Response("Bad signature", { status: 400 });
  }
  return handleStripeEvent(event);
}
