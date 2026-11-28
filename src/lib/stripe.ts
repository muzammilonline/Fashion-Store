import "server-only";

import Stripe from "stripe";

// One server-side client, on the API version the installed SDK is built for.
// The secret key and webhook secret never reach the browser.

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Add it to .env.local.`);
  return value;
}

let client: Stripe | undefined;

export function stripe() {
  client ??= new Stripe(requireEnv("STRIPE_SECRET_KEY"));
  return client;
}

export function webhookSecret() {
  return requireEnv("STRIPE_WEBHOOK_SECRET");
}

/** Absolute origin for Stripe redirects. Never derived from request headers. */
export function siteUrl() {
  return requireEnv("SITE_URL").replace(/\/+$/, "");
}
