import { MAX_CONTEXT_CHARS } from "./contextMeter";
import type { CreditPeriod } from "./types";

export type CreditPolicy = {
  limit: number;
  period: CreditPeriod;
  contextWindow: number;
};

export const FREE: CreditPolicy = {
  limit: 20,
  period: "day",
  contextWindow: MAX_CONTEXT_CHARS,
};
export const PRO: CreditPolicy = {
  limit: 1200,
  period: "month",
  contextWindow: MAX_CONTEXT_CHARS,
};

export const SIGNUP_PREMIUM_CREDITS = 500;

const POLICIES: Record<string, CreditPolicy> = {
  free: FREE,
  pro: PRO,
  enterprise: PRO,
};

export function getCreditPolicy(tier: string): CreditPolicy {
  return POLICIES[tier] ?? FREE;
}

export function getContextWindow(tier: string): number {
  return getCreditPolicy(tier).contextWindow;
}

export function isPremiumTask(kind: string): boolean {
  return kind !== "chat";
}

export function canAccessPremiumFeatures(
  tier: string | null | undefined,
  giftRemaining: number,
): boolean {
  if (tier === "pro" || tier === "enterprise") {
    return true;
  }
  return giftRemaining > 0;
}

/** Calendar keys. Paid tiers use this only when no Stripe billing window is stored. */
export function getPeriodKey(tier: string, now: Date = new Date()): string {
  const iso = now.toISOString();
  return getCreditPolicy(tier).period === "day"
    ? iso.slice(0, 10)
    : iso.slice(0, 7);
}

export function getResetsAt(tier: string, now: Date = new Date()): Date {
  if (getCreditPolicy(tier).period === "day") {
    return new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1,
      ),
    );
  }

  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
  );
}
