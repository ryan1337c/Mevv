export type ContextBand = "standard" | "extended" | "long";

export type CreditPeriod = "day" | "month";

export type CreditWallet = "daily" | "premium" | "monthly";

export type CreditConsumeMode = "daily_then_gift" | "gift" | "monthly_then_gift";

export type CreditTask =
  | { kind: "chat"; textParts: string[] }
  | { kind: "quiz"; textParts: string[] }
  | { kind: "flashcards"; textParts: string[] }
  | { kind: "image" }
  | { kind: "resume"; textParts: string[] };

export type PriceResult = {
  credits: number;
  band: ContextBand | null;
  characters: number;
};

export type CreditChargeSplit = {
  periodCredits: number;
  giftCredits: number;
  periodKey: string | null;
};

export type UsageSnapshot = {
  used: number;
  limit: number;
  remaining: number;
  periodKey: string;
  resetsAt: string;
  period: CreditPeriod;
  giftRemaining: number;
  premiumRemaining: number;
};

export type CreditReservation = {
  userId: string;
  periodKey: string;
  credits: number;
  periodCredits: number;
  giftCredits: number;
  /** Set when the charge is tracked so a timed-out generation can be refunded. */
  chargeId?: string;
};

export class InsufficientCreditsError extends Error {
  readonly name = "InsufficientCreditsError";
  readonly code = "INSUFFICIENT_CREDITS" as const;
  readonly status = 402 as const;
  readonly remaining: number;
  readonly limit: number;
  readonly resetsAt: string;
  readonly wallet: CreditWallet;

  constructor(
    remaining: number,
    limit: number,
    resetsAt: string,
    wallet: CreditWallet = "daily",
  ) {
    super("Insufficient credits");
    this.remaining = remaining;
    this.limit = limit;
    this.resetsAt = resetsAt;
    this.wallet = wallet;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  toResponseBody() {
    return {
      error: this.message,
      code: this.code,
      remaining: this.remaining,
      limit: this.limit,
      resetsAt: this.resetsAt,
      wallet: this.wallet,
    };
  }
}

export class ContextTooLongError extends Error {
  readonly name = "ContextTooLongError";
  readonly status = 400 as const;
  readonly characters: number;
  readonly max: number;

  constructor(characters: number, max: number) {
    super(`Context exceeds the ${max} character limit`);
    this.characters = characters;
    this.max = max;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  toResponseBody() {
    return {
      error: this.message,
      characters: this.characters,
      max: this.max,
    };
  }
}
