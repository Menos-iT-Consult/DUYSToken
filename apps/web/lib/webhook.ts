import { createHmac, timingSafeEqual } from "node:crypto";
import { ApiError } from "./api";

export function verifyWebhookSignature(
  secret: string | undefined,
  payload: string,
  signature: string
): void {
  if (!secret) throw new ApiError(503, "Webhook authentication is not configured", "webhook_unavailable");
  const supplied = Buffer.from(signature.replace(/^sha256=/i, "").toLowerCase(), "hex");
  const expected = createHmac("sha256", secret).update(payload).digest();
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    throw new ApiError(401, "Webhook signature is invalid", "invalid_webhook_signature");
  }
}
