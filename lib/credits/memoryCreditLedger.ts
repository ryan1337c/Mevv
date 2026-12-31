import type { CreditChargeSplit, CreditConsumeMode } from "./types";
import type { ICreditLedger } from "./creditLedger";

export class MemoryCreditLedger implements ICreditLedger {
  usage = new Map<string, number>();
  gifts = new Map<string, number>();

  private usageKey(userId: string, periodKey: string) {
    return `${userId}:${periodKey}`;
  }

  async consume(
    userId: string,
    periodKey: string,
    amount: number,
    limit: number,
  ): Promise<number | null> {
    const key = this.usageKey(userId, periodKey);
    const used = this.usage.get(key) ?? 0;
    if (used + amount > limit) {
      return null;
    }
    this.usage.set(key, used + amount);
    return used + amount;
  }

  async refund(
    userId: string,
    periodKey: string,
    amount: number,
  ): Promise<number> {
    const key = this.usageKey(userId, periodKey);
    const used = Math.max(0, (this.usage.get(key) ?? 0) - amount);
    this.usage.set(key, used);
    return used;
  }

  async getUsage(userId: string, periodKey: string): Promise<number> {
    return this.usage.get(this.usageKey(userId, periodKey)) ?? 0;
  }

  async getGiftRemaining(userId: string): Promise<number> {
    return this.gifts.get(userId) ?? 0;
  }

  async consumeSplit(
    userId: string,
    amount: number,
    mode: CreditConsumeMode,
    periodKey: string | null,
    limit: number,
  ): Promise<CreditChargeSplit | null> {
    const giftRemaining = await this.getGiftRemaining(userId);
    let periodTake = 0;
    let giftTake = amount;

    if (mode !== "gift") {
      if (!periodKey) {
        return null;
      }
      const used = await this.getUsage(userId, periodKey);
      const periodRemaining = Math.max(0, limit - used);
      periodTake = Math.min(amount, periodRemaining);
      giftTake = amount - periodTake;
    }

    if (giftTake > giftRemaining) {
      return null;
    }

    if (periodTake > 0 && periodKey) {
      const applied = await this.consume(userId, periodKey, periodTake, limit);
      if (applied === null) {
        return null;
      }
    }

    if (giftTake > 0) {
      this.gifts.set(userId, giftRemaining - giftTake);
    }

    return {
      periodCredits: periodTake,
      giftCredits: giftTake,
      periodKey,
    };
  }

  async refundSplit(userId: string, split: CreditChargeSplit): Promise<void> {
    if (split.periodCredits > 0 && split.periodKey) {
      await this.refund(userId, split.periodKey, split.periodCredits);
    }
    if (split.giftCredits > 0) {
      this.gifts.set(
        userId,
        (await this.getGiftRemaining(userId)) + split.giftCredits,
      );
    }
  }
}
