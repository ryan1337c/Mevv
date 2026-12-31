import { describe, expect, it } from "vitest";

import {
  consumeCredits,
  getUsageSnapshot,
  refundCredits,
} from "./consumeCredits";
import { MemoryCreditLedger } from "./memoryCreditLedger";
import { InsufficientCreditsError } from "./types";

const USER = "user-1";
const NOW = new Date("2026-12-31T15:00:00.000Z");

function options(ledger: MemoryCreditLedger, tier: string) {
  return {
    now: NOW,
    ledger,
    tier,
    billingPeriod: null,
    skipGrant: true,
  };
}

describe("consumeCredits", () => {
  it("charges free chat against daily credits first", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.gifts.set(USER, 500);

    const reservation = await consumeCredits(
      USER,
      { kind: "chat", textParts: ["hello"] },
      options(ledger, "free"),
    );

    expect(reservation.periodCredits).toBe(1);
    expect(reservation.giftCredits).toBe(0);
    expect(await ledger.getUsage(USER, "2026-12-31")).toBe(1);
    expect(await ledger.getGiftRemaining(USER)).toBe(500);
  });

  it("splits a free chat charge across leftover daily credits and gift credits", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.usage.set(`${USER}:2026-12-31`, 19);
    ledger.gifts.set(USER, 500);

    const reservation = await consumeCredits(
      USER,
      { kind: "chat", textParts: ["x".repeat(13000)] },
      options(ledger, "free"),
    );

    expect(reservation.credits).toBe(2);
    expect(reservation.periodCredits).toBe(1);
    expect(reservation.giftCredits).toBe(1);
    expect(await ledger.getGiftRemaining(USER)).toBe(499);
  });

  it("charges free chat against gift credits after the daily 20 are gone", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.usage.set(`${USER}:2026-12-31`, 20);
    ledger.gifts.set(USER, 10);

    const reservation = await consumeCredits(
      USER,
      { kind: "chat", textParts: ["hello"] },
      options(ledger, "free"),
    );

    expect(reservation.periodCredits).toBe(0);
    expect(reservation.giftCredits).toBe(1);
    expect(await ledger.getGiftRemaining(USER)).toBe(9);
  });

  it("never charges daily credits for images or premium features", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.gifts.set(USER, 500);

    const image = await consumeCredits(
      USER,
      { kind: "image" },
      options(ledger, "free"),
    );
    const resume = await consumeCredits(
      USER,
      { kind: "resume", textParts: ["resume", "job"] },
      options(ledger, "free"),
    );

    expect(image.giftCredits).toBe(8);
    expect(resume.giftCredits).toBe(10);
    expect(await ledger.getUsage(USER, "2026-12-31")).toBe(0);
    expect(await ledger.getGiftRemaining(USER)).toBe(482);
  });

  it("rejects a free premium feature when gift credits are gone", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.gifts.set(USER, 0);

    await expect(
      consumeCredits(USER, { kind: "image" }, options(ledger, "free")),
    ).rejects.toBeInstanceOf(InsufficientCreditsError);
  });

  it("spends Pro monthly credits before leftover gift credits", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.usage.set(`${USER}:2026-12`, 1195);
    ledger.gifts.set(USER, 20);

    const reservation = await consumeCredits(
      USER,
      { kind: "image" },
      options(ledger, "pro"),
    );

    expect(reservation.periodCredits).toBe(5);
    expect(reservation.giftCredits).toBe(3);
    expect(await ledger.getGiftRemaining(USER)).toBe(17);
  });

  it("refunds each wallet the amount it paid", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.usage.set(`${USER}:2026-12-31`, 19);
    ledger.gifts.set(USER, 5);

    const reservation = await consumeCredits(
      USER,
      { kind: "chat", textParts: ["x".repeat(13000)] },
      options(ledger, "free"),
    );
    await refundCredits(reservation, options(ledger, "free"));

    expect(await ledger.getUsage(USER, "2026-12-31")).toBe(19);
    expect(await ledger.getGiftRemaining(USER)).toBe(5);
  });
});

describe("getUsageSnapshot", () => {
  it("returns daily chat remaining and gift remaining for free users", async () => {
    const ledger = new MemoryCreditLedger();
    ledger.usage.set(`${USER}:2026-12-31`, 4);
    ledger.gifts.set(USER, 120);

    const snapshot = await getUsageSnapshot(USER, options(ledger, "free"));

    expect(snapshot.remaining).toBe(16);
    expect(snapshot.giftRemaining).toBe(120);
    expect(snapshot.premiumRemaining).toBe(120);
  });
});
