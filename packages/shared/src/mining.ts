const HOUR_IN_MS = 60 * 60 * 1000;

export const MINING_RESTART_AFTER_HOURS = 12;

export function isMiningRestartEligible(
  sessionStartedAt: Date | null,
  now: Date = new Date()
): boolean {
  if (!sessionStartedAt) return false;

  const startedAtMs = sessionStartedAt.getTime();
  const nowMs = now.getTime();
  return Number.isFinite(startedAtMs) &&
    Number.isFinite(nowMs) &&
    nowMs - startedAtMs >= MINING_RESTART_AFTER_HOURS * HOUR_IN_MS;
}

export function formatMiningRate(rate: string | number): string {
  const value = typeof rate === "number" ? rate.toFixed(8) : rate.trim();
  if (!/^\d+(?:\.\d+)?$/.test(value)) {
    throw new RangeError("Mining rate must be a finite non-negative decimal");
  }

  const [integer, fraction = ""] = value.split(".");
  const normalizedInteger = integer.replace(/^0+(?=\d)/, "");
  const normalizedFraction = fraction.replace(/0+$/, "");
  return normalizedFraction
    ? `${normalizedInteger}.${normalizedFraction}`
    : normalizedInteger;
}
