/**
 * Whether the configured Stripe key takes real money. Billing rows record the
 * mode they were made in and are only read back in that mode.
 */
export function stripeIsLive() {
  return /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "");
}
