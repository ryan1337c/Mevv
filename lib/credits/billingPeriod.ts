import { supabaseServerClient } from "@/lib/supaBaseServer";

import type { StoredBillingPeriod } from "./billingAnniversary";

function parseDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Loads the Stripe billing window already synced by the webhook. */
export async function loadBillingPeriod(
  userId: string,
): Promise<StoredBillingPeriod | null> {
  const { data: entitlement, error: entitlementError } = await supabaseServerClient
    .from("user_entitlements")
    .select("source_subscription_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (entitlementError) {
    throw entitlementError;
  }

  if (!entitlement?.source_subscription_id) {
    return null;
  }

  const { data: subscription, error: subscriptionError } = await supabaseServerClient
    .from("subscriptions")
    .select("current_period_start, current_period_end")
    .eq("id", entitlement.source_subscription_id)
    .maybeSingle();

  if (subscriptionError) {
    throw subscriptionError;
  }

  const periodStart = parseDate(subscription?.current_period_start ?? null);
  const periodEnd = parseDate(subscription?.current_period_end ?? null);
  if (!periodStart || !periodEnd || periodEnd.getTime() <= periodStart.getTime()) {
    return null;
  }

  return { periodStart, periodEnd };
}
