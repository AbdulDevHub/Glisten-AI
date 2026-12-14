import { getStripe } from "@/lib/billing/stripe";
import { handleStripeEvent } from "@/lib/billing/webhook";

/** Receives Stripe's signed events. An error makes Stripe send it again. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !process.env.STRIPE_SECRET_KEY) {
    return new Response("Not configured", { status: 503 });
  }
  if (!signature) return new Response("No signature", { status: 400 });

  let event;
  try {
    event = await getStripe().webhooks.constructEventAsync(
      await request.text(),
      signature,
      secret,
    );
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error(`[billing] ${event.type} ${event.id} failed:`, error);
    return new Response("Failed", { status: 500 });
  }
  return Response.json({ received: true });
}
