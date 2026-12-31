import {
  creditWindowForBilling,
  type CreditWindow,
  type StoredBillingPeriod,
} from "./billingAnniversary";
import {
  getCreditPolicy,
  getPeriodKey,
  getResetsAt,
} from "./creditPolicy";
import type { ICreditLedger } from "./creditLedger";
import { price } from "./creditPricer";
import {
  InsufficientCreditsError,
  type CreditConsumeMode,
  type CreditReservation,
  type CreditTask,
  type CreditWallet,
  type UsageSnapshot,
} from "./types";

export type CreditRuntimeOptions = {
  now?: Date;
  ledger?: ICreditLedger;
  /** Pass a billing window in tests. `null` skips the subscription lookup. */
  billingPeriod?: StoredBillingPeriod | null;
  /** Pass a tier in tests to skip the entitlement lookup. */
  tier?: string;
  /** Skip the signup grant RPC. Tests with a memory ledger should set this. */
  skipGrant?: boolean;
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
    billingPeriod === undefined
      ? await (await import("./billingPeriod")).loadBillingPeriod(userId)
      : billingPeriod;
  if (!period) {
    return {
      periodKey: getPeriodKey(tier, now),
      resetsAt: getResetsAt(tier, now),
    };
  }

  return creditWindowForBilling(period, now);
}

function consumeModeFor(tier: string, task: CreditTask): CreditConsumeMode {
  if (tier === "pro" || tier === "enterprise") {
    return "monthly_then_gift";
  }
  return task.kind === "chat" ? "daily_then_gift" : "gift";
}

async function maybeGrantSignupCredits(
  userId: string,
  options: CreditRuntimeOptions,
): Promise<void> {
  if (options.skipGrant || options.ledger) {
    return;
  }
  try {
    const { grantSignupPremiumCredits } = await import("./grantSignupCredits");
    await grantSignupPremiumCredits(userId);
  } catch (error) {
    console.error("Failed to grant signup premium credits:", error);
  }
}

async function resolveLedger(
  ledger: ICreditLedger | undefined,
): Promise<ICreditLedger> {
  if (ledger) {
    return ledger;
  }
  const { creditLedger } = await import("./creditLedger");
  return creditLedger;
}

async function resolveTier(
  userId: string,
  now: Date,
  tier: string | undefined,
): Promise<string> {
  if (tier) {
    return tier;
  }
  const { getEffectiveTier } = await import("@/lib/requireUser");
  return getEffectiveTier(userId, now.getTime());
}

export async function consumeCredits(
  userId: string,
  task: CreditTask,
  options: CreditRuntimeOptions = {},
): Promise<CreditReservation> {
  const now = options.now ?? new Date();
  const ledger = await resolveLedger(options.ledger);

  await maybeGrantSignupCredits(userId, options);

  const tier = await resolveTier(userId, now, options.tier);
  const policy = getCreditPolicy(tier);
  const window = await resolveCreditWindow(
    userId,
    tier,
    now,
    options.billingPeriod,
  );
  const { credits } = price(task);
  const mode = consumeModeFor(tier, task);

  const split = await ledger.consumeSplit(
    userId,
    credits,
    mode,
    window.periodKey,
    policy.limit,
  );
  if (split === null) {
    const used = await ledger.getUsage(userId, window.periodKey);
    const giftRemaining = await ledger.getGiftRemaining(userId);
    const periodRemaining = Math.max(0, policy.limit - used);
    const wallet: CreditWallet =
      mode === "gift" || (mode === "daily_then_gift" && periodRemaining === 0)
        ? "premium"
        : policy.period === "month"
          ? "monthly"
          : "daily";
    const remaining =
      mode === "gift"
        ? giftRemaining
        : periodRemaining + giftRemaining;
    throw new InsufficientCreditsError(
      remaining,
      mode === "gift" ? giftRemaining + credits : policy.limit,
      window.resetsAt.toISOString(),
      wallet,
    );
  }

  return {
    userId,
    periodKey: window.periodKey,
    credits,
    periodCredits: split.periodCredits,
    giftCredits: split.giftCredits,
  };
}

export async function refundCredits(
  reservation: CreditReservation,
  options: CreditRuntimeOptions = {},
): Promise<number> {
  const ledger = await resolveLedger(options.ledger);
  const periodCredits = reservation.periodCredits ?? reservation.credits;
  const giftCredits = reservation.giftCredits ?? 0;

  await ledger.refundSplit(reservation.userId, {
    periodCredits,
    giftCredits,
    periodKey: reservation.periodKey,
  });

  return periodCredits + giftCredits;
}

/**
 * Marks a tracked charge refunded if it is still pending. Returns false when it
 * was already refunded or settled, so a charge is never refunded twice.
 */
async function claimChargeForRefund(chargeId: string): Promise<boolean> {
  const { supabaseServerClient } = await import("@/lib/supaBaseServer");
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
  const ledger = await resolveLedger(options.ledger);

  await maybeGrantSignupCredits(userId, options);

  const tier = await resolveTier(userId, now, options.tier);
  const policy = getCreditPolicy(tier);
  const window = await resolveCreditWindow(
    userId,
    tier,
    now,
    options.billingPeriod,
  );
  const used = await ledger.getUsage(userId, window.periodKey);
  const giftRemaining = await ledger.getGiftRemaining(userId);
  const periodRemaining = Math.max(0, policy.limit - used);

  return {
    used,
    limit: policy.limit,
    remaining: periodRemaining,
    periodKey: window.periodKey,
    resetsAt: window.resetsAt.toISOString(),
    period: policy.period,
    giftRemaining,
    premiumRemaining:
      policy.period === "month" ? periodRemaining + giftRemaining : giftRemaining,
  };
}

