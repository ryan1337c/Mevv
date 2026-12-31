"use client";

import { SIGNUP_PREMIUM_CREDITS } from "@/lib/credits/creditPolicy";
import type { UsageSnapshot } from "@/lib/credits/types";
import { formatCreditReset } from "@/lib/credits/usageClient";

type UsageCardProps = {
  isFreeTier: boolean;
  usage: UsageSnapshot | null;
  isUsageLoading: boolean;
  usageError: string;
};

function UsageMeter({
  label,
  used,
  limit,
  remaining,
  footer,
}: {
  label: string;
  used: number;
  limit: number;
  remaining: number;
  footer?: string;
}) {
  const percent =
    limit === 0 ? 0 : Math.min(100, (Math.min(used, limit) / limit) * 100);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {used} / {limit} credits
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {remaining} remaining
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
          aria-label={label}
        >
          <div
            className="h-full rounded-full bg-coral-600 dark:bg-btnDark"
            style={{ width: `${percent}%` }}
          />
        </div>
        {footer ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {footer}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function UsageCard({
  isFreeTier,
  usage,
  isUsageLoading,
  usageError,
}: UsageCardProps) {
  return (
    <section className="space-y-4">
      {isUsageLoading ? (
        <div className="h-16 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700" />
      ) : usageError ? (
        <p className="text-sm text-red-600 dark:text-red-400">{usageError}</p>
      ) : usage ? (
        <>
          <UsageMeter
            label={
              usage.period === "day" || isFreeTier
                ? "Chat credits today"
                : "Premium credits this month"
            }
            used={usage.used}
            limit={usage.limit}
            remaining={usage.remaining}
            footer={`Resets ${formatCreditReset(usage.resetsAt, usage.period)}`}
          />
          <UsageMeter
            label="Gifted premium credits"
            used={Math.max(0, SIGNUP_PREMIUM_CREDITS - usage.giftRemaining)}
            limit={Math.max(SIGNUP_PREMIUM_CREDITS, usage.giftRemaining)}
            remaining={usage.giftRemaining}
            footer="Used for images, premium features, and chat after daily credits are gone. On Pro, monthly premium credits are used before gifted credits. Gifted credits do not expire."
          />
        </>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Usage is unavailable.
        </p>
      )}
    </section>
  );
}
