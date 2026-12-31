const YEARLY_PERIOD_MS = 35 * 24 * 60 * 60 * 1000;
const MAX_MONTH_STEPS = 240;

export type StoredBillingPeriod = {
  periodStart: Date;
  periodEnd: Date;
};

export type CreditWindow = {
  periodKey: string;
  resetsAt: Date;
};

function lastUtcDayOfMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Stripe-style monthly anniversary: keep the original day and clock time,
 * clamping to the last day of shorter months. January 31 → February 28 → March 31.
 */
export function monthAnniversary(anchor: Date, monthsAhead: number): Date {
  const year = anchor.getUTCFullYear();
  const monthIndex = anchor.getUTCMonth() + monthsAhead;
  const shifted = new Date(
    Date.UTC(
      year,
      monthIndex,
      1,
      anchor.getUTCHours(),
      anchor.getUTCMinutes(),
      anchor.getUTCSeconds(),
      anchor.getUTCMilliseconds(),
    ),
  );
  const day = Math.min(
    anchor.getUTCDate(),
    lastUtcDayOfMonth(shifted.getUTCFullYear(), shifted.getUTCMonth()),
  );
  shifted.setUTCDate(day);
  return shifted;
}

export function monthlyWindowContaining(
  anchor: Date,
  now: Date,
): { start: Date; end: Date } {
  if (now.getTime() < anchor.getTime()) {
    return { start: anchor, end: monthAnniversary(anchor, 1) };
  }

  let index = 0;
  let start = anchor;
  let end = monthAnniversary(anchor, 1);

  while (now.getTime() >= end.getTime() && index < MAX_MONTH_STEPS) {
    index += 1;
    start = monthAnniversary(anchor, index);
    end = monthAnniversary(anchor, index + 1);
  }

  return { start, end };
}

function isYearlyPeriod(period: StoredBillingPeriod): boolean {
  return period.periodEnd.getTime() - period.periodStart.getTime() > YEARLY_PERIOD_MS;
}

/**
 * Monthly Pro credits follow the Stripe billing anniversary.
 * Yearly subscriptions still refill every month from that same anniversary.
 */
export function creditWindowForBilling(
  period: StoredBillingPeriod,
  now: Date,
): CreditWindow {
  const insideStoredPeriod =
    now.getTime() >= period.periodStart.getTime() &&
    now.getTime() < period.periodEnd.getTime();

  if (!isYearlyPeriod(period) && insideStoredPeriod) {
    return {
      periodKey: period.periodStart.toISOString(),
      resetsAt: period.periodEnd,
    };
  }

  const window = monthlyWindowContaining(period.periodStart, now);
  return {
    periodKey: window.start.toISOString(),
    resetsAt: window.end,
  };
}
