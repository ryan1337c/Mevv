import { createHash } from "node:crypto";

/** Same inbox rules as `public.normalize_premium_email` in sql/premium_credits.sql. */
export function normalizePremiumEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.indexOf("@");
  if (at <= 0 || at === trimmed.length - 1) {
    return trimmed;
  }

  let local = trimmed.slice(0, at);
  let domain = trimmed.slice(at + 1);

  if (domain === "gmail.com" || domain === "googlemail.com") {
    local = local.split("+")[0]?.replaceAll(".", "") ?? "";
    domain = "gmail.com";
  }

  return `${local}@${domain}`;
}

export function premiumEmailHash(email: string): string {
  return createHash("sha256")
    .update(normalizePremiumEmail(email), "utf8")
    .digest("hex");
}
