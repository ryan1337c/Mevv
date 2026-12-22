import type { NextApiRequest, NextApiResponse } from "next";

import { refundStaleCreditCharges } from "@/lib/credits/creditCharges";
import { requireUser } from "@/lib/requireUser";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ refunded: number } | { error: string }>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const auth = await requireUser(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }

  const refunded = await refundStaleCreditCharges(auth.user.id);
  return res.status(200).json({ refunded });
}
