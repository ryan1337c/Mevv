import { supabaseServerClient } from "@/lib/supaBaseServer";

import { SIGNUP_PREMIUM_CREDITS } from "./creditPolicy";

/**
 * Grants the one-time signup gift when this verified inbox has never received it.
 * Safe to call on every usage or spend: the SQL function is idempotent.
 */
export async function grantSignupPremiumCredits(
  userId: string,
): Promise<number> {
  const { data, error } = await supabaseServerClient.rpc(
    "grant_signup_premium_credits",
    {
      p_user_id: userId,
      p_amount: SIGNUP_PREMIUM_CREDITS,
    },
  );

  if (error) {
    throw error;
  }

  return (data as number | null) ?? 0;
}
