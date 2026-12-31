import { supabaseServerClient } from "@/lib/supaBaseServer";

import { creditLedger } from "./creditLedger";

import type { CreditReservation } from "./types";

export type TrackedChargeKind = "quiz" | "flashcards";

// Seconds after a charge was made when a still-pending charge counts as timed out.
// Each is the endpoint's maxDuration plus a buffer for the platform to stop it.
const STALE_AFTER_SECONDS: Record<TrackedChargeKind, number> = {
  quiz: 330,
  flashcards: 330,
};

/**
 * Records a pending charge for a quiz or deck generation. Returns its id, or
 * undefined if it couldn't be recorded, in which case generation continues untracked.
 */
export async function trackCreditCharge(
  reservation: CreditReservation,
  kind: TrackedChargeKind,
): Promise<string | undefined> {
  try {
    const { data, error } = await supabaseServerClient
      .from("credit_charges")
      .insert({
        user_id: reservation.userId,
        period_key: reservation.periodKey,
        credits: reservation.credits,
        period_credits: reservation.periodCredits,
        gift_credits: reservation.giftCredits,
        kind,
      })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  } catch (error) {
    console.error("Failed to track credit charge:", error);
    return undefined;
  }
}

/** Marks a charge as finished, whether it succeeded or kept its credits on purpose. */
export async function settleCreditCharge(
  reservation: CreditReservation | undefined,
): Promise<void> {
  if (!reservation?.chargeId) return;
  try {
    const { error } = await supabaseServerClient
      .from("credit_charges")
      .update({ status: "settled" })
      .eq("id", reservation.chargeId)
      .eq("status", "pending");
    if (error) throw error;
  } catch (error) {
    console.error("Failed to settle credit charge:", error);
  }
}

/**
 * Refunds pending quiz and deck charges that are older than their endpoint's
 * time limit, which means Vercel stopped the generation before it could refund.
 * Returns the total credits refunded.
 */
export async function refundStaleCreditCharges(userId: string): Promise<number> {
  let refunded = 0;
  for (const kind of Object.keys(STALE_AFTER_SECONDS) as TrackedChargeKind[]) {
    const cutoff = new Date(
      Date.now() - STALE_AFTER_SECONDS[kind] * 1000,
    ).toISOString();
    try {
      // Claiming the rows first means a charge is refunded at most once.
      const { data, error } = await supabaseServerClient
        .from("credit_charges")
        .update({ status: "refunded" })
        .eq("user_id", userId)
        .eq("kind", kind)
        .eq("status", "pending")
        .lt("created_at", cutoff)
        .select("period_key, credits, period_credits, gift_credits");
      if (error) throw error;

      for (const charge of data ?? []) {
        const periodCredits =
          typeof charge.period_credits === "number"
            ? charge.period_credits
            : (charge.credits as number);
        const giftCredits =
          typeof charge.gift_credits === "number" ? charge.gift_credits : 0;
        await creditLedger.refundSplit(userId, {
          periodKey: charge.period_key as string,
          periodCredits,
          giftCredits,
        });
        refunded += periodCredits + giftCredits;
      }
    } catch (error) {
      console.error("Failed to refund stale credit charges:", error);
    }
  }
  return refunded;
}
