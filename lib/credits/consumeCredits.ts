import { getEffectiveTier } from "@/lib/requireUser";
import { supabaseServerClient } from "@/lib/supaBaseServer";
import {
  creditWindowForBilling,
  type CreditWindow,
  type StoredBillingPeriod,
} from "./billingAnniversary";
import { loadBillingPeriod } from "./billingPeriod";
import { getCreditPolicy, getPeriodKey, getResetsAt } from "./creditPolicy";
import { creditLedger, type ICreditLedger } from "./creditLedger";
import { price } from "./creditPricer";
import {
  InsufficientCreditsError,
  type CreditReservation,
  type CreditTask,
  type UsageSnapshot,
} from "./types";

export type CreditRuntimeOptions = {
  now?: Date;
  ledger?: ICreditLedger;
  /** Pass a billing window in tests. `null` skips the subscription lookup. */
  billingPeriod?: StoredBillingPeriod | null;
};

async function resolveCreditWindow(
  userId: string,
  tier: string,
  now: Date,
  billingPeriod: StoredBillingPeriod | null | undefined,
): Promise<CreditWindow> {
  const policy = getCreditPolicy(tier);
  if (policy.period === "day") {
    return {
      periodKey: getPeriodKey(tier, now),
      resetsAt: getResetsAt(tier, now),
    };
  }

  const period =
    billingPeriod === undefined ? await loadBillingPeriod(userId) : billingPeriod;
  if (!period) {
    return {
      periodKey: getPeriodKey(tier, now),
      resetsAt: getResetsAt(tier, now),
    };
  }

  return creditWindowForBilling(period, now);
}

export async function consumeCredits(
  userId: string,
  task: CreditTask,
  options: CreditRuntimeOptions = {},
): Promise<CreditReservation> {
  const now = options.now ?? new Date();
  const ledger = options.ledger ?? creditLedger;

  const tier = await getEffectiveTier(userId, now.getTime());
  const policy = getCreditPolicy(tier);
  const window = await resolveCreditWindow(
    userId,
    tier,
    now,
    options.billingPeriod,
  );
  const { credits } = price(task);

  const applied = await ledger.consume(
    userId,
    window.periodKey,
    credits,
    policy.limit,
  );
  if (applied === null) {
    const used = await ledger.getUsage(userId, window.periodKey);
    throw new InsufficientCreditsError(
      Math.max(0, policy.limit - used),
      policy.limit,
      window.resetsAt.toISOString(),
    );
  }

  return { userId, periodKey: window.periodKey, credits };
}

export async function refundCredits(
  reservation: CreditReservation,
  options: CreditRuntimeOptions = {},
): Promise<number> {
  const ledger = options.ledger ?? creditLedger;
  return ledger.refund(
    reservation.userId,
    reservation.periodKey,
    reservation.credits,
  );
}

/**
 * Marks a tracked charge refunded if it is still pending. Returns false when it
 * was already refunded or settled, so a charge is never refunded twice.
 */
async function claimChargeForRefund(chargeId: string): Promise<boolean> {
  const { data, error } = await supabaseServerClient
    .from("credit_charges")
    .update({ status: "refunded" })
    .eq("id", chargeId)
    .eq("status", "pending")
    .select("id");
  if (error) {
    // If tracking is unavailable, still refund as before.
    console.error("Failed to update credit charge:", error);
    return true;
  }
  return (data ?? []).length > 0;
}

export async function refundCreditsQuietly(
  reservation: CreditReservation | undefined,
  options: CreditRuntimeOptions = {},
): Promise<void> {
  if (!reservation) {
    return;
  }
  try {
    if (reservation.chargeId && !(await claimChargeForRefund(reservation.chargeId))) {
      return;
    }
    await refundCredits(reservation, options);
  } catch (error) {
    console.error("Failed to refund credits:", error);
  }
}

export async function getUsageSnapshot(
  userId: string,
  options: CreditRuntimeOptions = {},
): Promise<UsageSnapshot> {
  const now = options.now ?? new Date();
  const ledger = options.ledger ?? creditLedger;

  const tier = await getEffectiveTier(userId, now.getTime());
  const policy = getCreditPolicy(tier);
  const window = await resolveCreditWindow(
    userId,
    tier,
    now,
    options.billingPeriod,
  );
  const used = await ledger.getUsage(userId, window.periodKey);

  return {
    used,
    limit: policy.limit,
    remaining: Math.max(0, policy.limit - used),
    periodKey: window.periodKey,
    resetsAt: window.resetsAt.toISOString(),
    period: policy.period,
  };
}
