/**
 * Creates Glisten's products, prices and billing portal settings in Stripe's
 * test mode. Safe to run again: it only changes what differs.
 *
 * npm run stripe:setup
 */
import Stripe from "stripe";

import { PRO, TEAM, TOP_UP } from "../src/lib/billing/costs.ts";

const key = process.env.STRIPE_SECRET_KEY ?? "";
if (!/^(sk|rk)_test_/.test(key)) {
  console.error(
    key
      ? "This script only runs with a test key (sk_test_…)."
      : "Add STRIPE_SECRET_KEY (a test key, sk_test_…) to .env.local first.",
  );
  process.exit(1);
}
const stripe = new Stripe(key);

const items = [
  {
    id: "glisten_pro",
    name: "Glisten Pro",
    description: `${PRO.monthlyCredits} credits every month`,
    item: PRO,
    recurring: { interval: "month" },
  },
  {
    id: "glisten_team",
    name: "Glisten Team",
    description: `${TEAM.monthlyCredits} shared credits per seat every month`,
    item: TEAM,
    recurring: { interval: "month" },
    // Checkout then says "5 seats" instead of "Qty 5".
    unit_label: "seat",
  },
  {
    id: "glisten_topup",
    name: "Glisten Credits",
    description: `${TOP_UP.credits} credits that don't expire`,
    item: TOP_UP,
  },
];

for (const { id, name, description, item, recurring, unit_label } of items) {
  const exists = await stripe.products.retrieve(id).catch((error) => {
    if (error.code === "resource_missing") return null;
    throw error;
  });
  if (exists) {
    await stripe.products.update(id, {
      name,
      description,
      unit_label,
      active: true,
    });
  } else {
    await stripe.products.create({ id, name, description, unit_label });
  }

  const { data } = await stripe.prices.list({
    lookup_keys: [item.lookupKey],
    active: true,
  });
  if (data[0]?.unit_amount === item.priceCents) {
    console.log(`${name}: price is up to date`);
    continue;
  }
  // Stripe prices can't be edited; the lookup key moves to the new one.
  await stripe.prices.create({
    product: id,
    currency: "usd",
    unit_amount: item.priceCents,
    recurring,
    lookup_key: item.lookupKey,
    transfer_lookup_key: true,
  });
  console.log(`${name}: price created`);
}

const portal = {
  metadata: { app: "glisten" },
  features: {
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: "at_period_end" },
  },
};
const { data: portals } = await stripe.billingPortal.configurations.list({
  active: true,
  limit: 100,
});
const current = portals.find(({ metadata }) => metadata?.app === "glisten");
if (current) {
  await stripe.billingPortal.configurations.update(current.id, portal);
} else {
  await stripe.billingPortal.configurations.create(portal);
}
console.log("Billing portal: ready");
