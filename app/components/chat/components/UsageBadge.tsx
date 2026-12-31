"use client";

import { Gauge } from "lucide-react";

import type { UsageSnapshot } from "@/lib/credits/types";

type UsageBadgeProps = {
  tier: string | null;
  usage: UsageSnapshot | null;
};

export function UsageBadge({ tier, usage }: UsageBadgeProps) {
  if (tier !== "free" || !usage) {
    return null;
  }

  const chatEmpty = usage.remaining === 0;
  const usingPremium = chatEmpty && usage.giftRemaining > 0;

  return (
    <span
      title="Free chat credits reset daily at 00:00 UTC. Premium credits pay for images, premium features, and chat after the daily credits are gone."
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium ${
        usage.remaining === 0 && usage.giftRemaining === 0
          ? "text-red-500 dark:text-red-400"
          : usage.remaining <= 5
            ? "text-amber-500 dark:text-amber-400"
            : "text-slate-400 dark:text-slate-500"
      }`}
    >
      <Gauge className="h-3.5 w-3.5" strokeWidth={2} />
      {usingPremium
        ? `${usage.giftRemaining} premium`
        : `${usage.remaining}/${usage.limit}`}
      {!usingPremium && <span className="hidden sm:inline">&nbsp;today</span>}
    </span>
  );
}
