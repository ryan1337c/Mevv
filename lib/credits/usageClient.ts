import type { CreditPeriod, CreditWallet, UsageSnapshot } from "./types";

export const BILLING_SETTINGS_HREF = "/pages/home?settings=billing";

export type InsufficientCreditsBody = {
  error: string;
  code: "INSUFFICIENT_CREDITS";
  remaining: number;
  limit: number;
  resetsAt: string;
  wallet: CreditWallet;
};

export function formatCreditReset(
  resetsAt: string,
  period: CreditPeriod,
): string {
  const date = new Date(resetsAt);
  if (Number.isNaN(date.getTime())) {
    return period === "day" ? "today 00:00 UTC" : "your next billing date";
  }

  if (period === "day") {
    return "today 00:00 UTC";
  }

  return `${date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  })} UTC`;
}

export function creditPeriodForTier(
  tier: string | null | undefined,
): CreditPeriod {
  return tier === "pro" || tier === "enterprise" ? "month" : "day";
}

export function shouldOfferCreditUpgrade(
  tier: string | null | undefined,
): boolean {
  return tier === "free";
}

export function getInsufficientCreditsInfo(
  status: number,
  body: unknown,
): InsufficientCreditsBody | null {
  if (status !== 402 || !body || typeof body !== "object") {
    return null;
  }

  const record = body as Record<string, unknown>;
  if (record.code !== "INSUFFICIENT_CREDITS") {
    return null;
  }

  const wallet =
    record.wallet === "premium" || record.wallet === "monthly" || record.wallet === "daily"
      ? record.wallet
      : "daily";

  return {
    error:
      typeof record.error === "string" ? record.error : "Insufficient credits",
    code: "INSUFFICIENT_CREDITS",
    remaining: typeof record.remaining === "number" ? record.remaining : 0,
    limit: typeof record.limit === "number" ? record.limit : 0,
    resetsAt: typeof record.resetsAt === "string" ? record.resetsAt : "",
    wallet,
  };
}

export function formatInsufficientCreditsMessage(
  info: InsufficientCreditsBody,
  tier: string | null | undefined,
): string {
  const period = creditPeriodForTier(tier);
  const reset = formatCreditReset(info.resetsAt, period);

  if (info.wallet === "premium") {
    if (period === "day") {
      return "You've used all premium credits. Upgrade to Pro for 1,200 premium credits a month.";
    }
    return `You've used all premium credits. Monthly credits reset ${reset}.`;
  }

  if (period === "day") {
    return `You've used all ${info.limit} free chat credits for today. Upgrade to Pro for a higher monthly limit. Resets ${reset}.`;
  }

  return `Monthly cap reached, resets ${reset}.`;
}

export type ContextTooLongBody = {
  error: string;
  characters: number;
  max: number;
};

export function getContextTooLongInfo(
  status: number,
  body: unknown,
): ContextTooLongBody | null {
  if (status !== 400 || !body || typeof body !== "object") {
    return null;
  }

  const record = body as Record<string, unknown>;
  if (typeof record.max !== "number" || typeof record.characters !== "number") {
    return null;
  }

  return {
    error:
      typeof record.error === "string"
        ? record.error
        : `Context exceeds the ${record.max} character limit`,
    characters: record.characters,
    max: record.max,
  };
}

export function formatContextTooLongMessage(
  info: ContextTooLongBody,
): string {
  const max = info.max.toLocaleString("en-US");
  return `This message is too long (max ${max} characters).`;
}

export async function fetchUsageSnapshot(
  accessToken: string,
): Promise<UsageSnapshot> {
  const response = await fetch("/api/usage", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      typeof (data as { error?: unknown }).error === "string"
        ? (data as { error: string }).error
        : "Unable to load usage";
    throw new Error(message);
  }

  return data as UsageSnapshot;
}
