import { supabaseServerClient } from "@/lib/supaBaseServer";

import type { CreditChargeSplit, CreditConsumeMode } from "./types";

export interface ICreditLedger {
  consume(
    userId: string,
    periodKey: string,
    amount: number,
    limit: number,
  ): Promise<number | null>;
  refund(userId: string, periodKey: string, amount: number): Promise<number>;
  getUsage(userId: string, periodKey: string): Promise<number>;
  getGiftRemaining(userId: string): Promise<number>;
  consumeSplit(
    userId: string,
    amount: number,
    mode: CreditConsumeMode,
    periodKey: string | null,
    limit: number,
  ): Promise<CreditChargeSplit | null>;
  refundSplit(userId: string, split: CreditChargeSplit): Promise<void>;
}

function parseSplit(data: unknown): CreditChargeSplit | null {
  if (!data || typeof data !== "object") {
    return null;
  }
  const record = data as Record<string, unknown>;
  if (
    typeof record.periodCredits !== "number" ||
    typeof record.giftCredits !== "number"
  ) {
    return null;
  }
  return {
    periodCredits: record.periodCredits,
    giftCredits: record.giftCredits,
    periodKey: typeof record.periodKey === "string" ? record.periodKey : null,
  };
}

export class SupabaseCreditLedger implements ICreditLedger {
  constructor(private readonly client = supabaseServerClient) {}

  async consume(
    userId: string,
    periodKey: string,
    amount: number,
    limit: number,
  ): Promise<number | null> {
    const { data, error } = await this.client.rpc("consume_credits", {
      p_user_id: userId,
      p_period_key: periodKey,
      p_amount: amount,
      p_limit: limit,
    });

    if (error) {
      throw error;
    }

    return data as number | null;
  }

  async refund(
    userId: string,
    periodKey: string,
    amount: number,
  ): Promise<number> {
    const { data, error } = await this.client.rpc("refund_credits", {
      p_user_id: userId,
      p_period_key: periodKey,
      p_amount: amount,
    });

    if (error) {
      throw error;
    }

    return (data as number | null) ?? 0;
  }

  async getUsage(userId: string, periodKey: string): Promise<number> {
    const { data, error } = await this.client
      .from("credit_usage")
      .select("credits_used")
      .eq("user_id", userId)
      .eq("period_key", periodKey)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data?.credits_used ?? 0;
  }

  async getGiftRemaining(userId: string): Promise<number> {
    const { data, error } = await this.client
      .from("premium_credit_balances")
      .select("remaining")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data?.remaining ?? 0;
  }

  async consumeSplit(
    userId: string,
    amount: number,
    mode: CreditConsumeMode,
    periodKey: string | null,
    limit: number,
  ): Promise<CreditChargeSplit | null> {
    const { data, error } = await this.client.rpc("consume_task_credits", {
      p_user_id: userId,
      p_amount: amount,
      p_mode: mode,
      p_period_key: periodKey,
      p_limit: limit,
    });

    if (error) {
      throw error;
    }

    return parseSplit(data);
  }

  async refundSplit(userId: string, split: CreditChargeSplit): Promise<void> {
    const { error } = await this.client.rpc("refund_task_credits", {
      p_user_id: userId,
      p_period_key: split.periodKey,
      p_period_credits: split.periodCredits,
      p_gift_credits: split.giftCredits,
    });

    if (error) {
      throw error;
    }
  }
}

export const creditLedger: ICreditLedger = new SupabaseCreditLedger();
