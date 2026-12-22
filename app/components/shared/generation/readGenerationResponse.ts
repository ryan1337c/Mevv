// Responses differ per endpoint, so callers read fields the way they did from result.json().
type GenerationResponseData = any;

/**
 * Reads a generation response. When the platform stops the request at its time
 * limit it returns plain text instead of JSON, so show a clear message then.
 */
export async function readGenerationResponse(
  result: Response,
  timeoutMessage: string,
): Promise<GenerationResponseData> {
  const text = await result.text();
  try {
    return JSON.parse(text) as GenerationResponseData;
  } catch {
    return {
      error:
        result.status === 504
          ? timeoutMessage
          : "Something went wrong. Please try again.",
    };
  }
}

/** Asks the server to refund quiz or deck charges left pending by a timed-out generation. */
export async function requestStaleCreditRefund(accessToken: string): Promise<void> {
  try {
    await fetch("/api/refundStaleCredits", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    // The usage endpoint also refunds stale charges the next time it loads.
  }
}
